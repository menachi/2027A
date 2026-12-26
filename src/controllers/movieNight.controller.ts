import type { Request, Response } from "express";
import mongoose from "mongoose";
import config from "../config";
import Invite from "../models/invite.model";
import NightRun from "../models/nightRun.model";
import User from "../models/user.model";
import { AGENT_INFO, APPROACH_INFO } from "../movieNight/info";
import { APPROACHES, MAX_PEOPLE, type Approach, type Person } from "../movieNight/types";
import { answerNight, startNight } from "../services/movieNight.service";

const MAX_REQUEST_CHARS = 500;
const MAX_LISTED = 20;
const MAX_FOUND_PEOPLE = 10;

// One run at a time per user: a run keeps the local model busy for a while.
const running = new Set<string>();

// GET /movie-night: the approaches, the agents and the limits, for the demo page
export const describeMovieNight = (_req: Request, res: Response) => {
  res.json({
    model: config.agentModel,
    limits: {
      maxPeople: MAX_PEOPLE,
      maxRounds: config.nightMaxRounds,
      singleAgentSteps: config.agentMaxSteps,
      candidateSteps: config.nightCandidateSteps,
      maxTokens: config.nightMaxTokens,
      timeLimitMs: config.nightTimeLimitMs,
    },
    approaches: APPROACHES.map((id) => ({ id, ...APPROACH_INFO[id] })),
    agents: AGENT_INFO,
  });
};

// GET /movie-night/people?q=: whom I can invite. Public names only, never an email.
export const findPeople = async (req: Request, res: Response) => {
  const q = typeof req.query.q === "string" ? req.query.q.trim() : "";
  if (!q) return res.json([]);
  const pattern = q.slice(0, 50).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  const users = await User.find({ displayName: { $regex: pattern, $options: "i" }, _id: { $ne: req.user!.id } })
    .sort({ displayName: 1 })
    .limit(MAX_FOUND_PEOPLE)
    .select("displayName")
    .lean();
  res.json(users.map(({ _id, displayName }) => ({ id: String(_id), name: displayName })));
};

// POST /movie-night { approach, friendIds, request?, maxMinutes? }
export const planMovieNight = async (req: Request, res: Response) => {
  const { approach, friendIds, request = "", maxMinutes = null } = (req.body ?? {}) as Record<string, unknown>;
  const badRequest = (error: string) => res.status(400).json({ error });

  if (!APPROACHES.includes(approach as Approach)) return badRequest(`approach must be one of: ${APPROACHES.join(", ")}`);
  if (typeof request !== "string" || request.length > MAX_REQUEST_CHARS) {
    return badRequest(`request must be a text of up to ${MAX_REQUEST_CHARS} characters`);
  }
  if (maxMinutes !== null && !(Number.isInteger(maxMinutes) && Number(maxMinutes) >= 30 && Number(maxMinutes) <= 600)) {
    return badRequest("maxMinutes must be a whole number from 30 to 600, or null");
  }

  const userId = req.user!.id;
  const people = await findGroup(userId, friendIds);
  if (!people) return badRequest(`friendIds must be the ids of 1-${MAX_PEOPLE - 1} other users`);

  if (running.has(userId)) return res.status(429).json({ error: "A movie night is already being planned for you" });
  running.add(userId);
  try {
    const night = { approach: approach as Approach, request: request.trim(), organizer: people[0], people };
    res.json(await startNight({ ...night, maxMinutes: maxMinutes as number | null }));
  } finally {
    running.delete(userId);
  }
};

/** The group, the organizer first. null when the ids aren't 1-3 existing users other than the organizer. */
const findGroup = async (organizerId: string, friendIds: unknown): Promise<Person[] | null> => {
  if (!Array.isArray(friendIds) || !friendIds.every((id) => typeof id === "string" && mongoose.isValidObjectId(id))) return null;
  const ids = [...new Set([organizerId, ...friendIds])];
  if (ids.length < 2 || ids.length > MAX_PEOPLE) return null;

  const users = await User.find({ _id: { $in: ids } }).select("displayName").lean();
  if (users.length !== ids.length) return null;

  const people: Person[] = [];
  for (const id of ids) {
    const displayName = users.find((user) => String(user._id) === id)?.displayName ?? "Guest";
    // Names go into prompts and tell the agents who is who: one line each, and no two the same.
    const name = displayName.replace(/[\s<>]+/g, " ").trim() || "Guest";
    const sameName = people.filter((person) => person.name.replace(/ \(\d\)$/, "") === name).length;
    people.push({ id, name: sameName > 0 ? `${name} (${sameName + 1})` : name });
  }
  return people;
};

// POST /movie-night/runs/:id/answer { answer: "yes" | "no" }: the user's OK, or not, to send the invite
export const answerInvite = async (req: Request<{ id: string }>, res: Response) => {
  const { answer } = (req.body ?? {}) as Record<string, unknown>;
  if (answer !== "yes" && answer !== "no") return res.status(400).json({ error: 'answer must be "yes" or "no"' });

  const owned = { _id: req.params.id, user: req.user!.id };
  const exists = mongoose.isValidObjectId(req.params.id) && (await NightRun.exists(owned));
  if (!exists) return res.status(404).json({ error: "Run not found" });

  const result = await answerNight(req.params.id, req.user!.id, answer);
  if (!result) return res.status(409).json({ error: "This invite was already answered" });
  res.json(result);
};

// GET /movie-night/runs: my latest runs, without the steps
export const listNights = async (req: Request, res: Response) => {
  const runs = await NightRun.find({ user: req.user!.id }).sort({ createdAt: -1 }).limit(MAX_LISTED).select("-steps -user -__v").lean();
  res.json(runs.map(({ _id, ...run }) => ({ id: String(_id), ...run })));
};

// GET /movie-night/runs/:id: one run with its whole trajectory
export const getNight = async (req: Request<{ id: string }>, res: Response) => {
  const run = mongoose.isValidObjectId(req.params.id)
    ? await NightRun.findOne({ _id: req.params.id, user: req.user!.id }).select("-user -__v").lean()
    : null;
  if (!run) return res.status(404).json({ error: "Run not found" });
  const { _id, ...rest } = run;
  res.json({ id: String(_id), ...rest });
};

// GET /movie-night/invites: the invites I sent and the ones sent to me
export const listInvites = async (req: Request, res: Response) => {
  const me = req.user!.id;
  const invites = await Invite.find({ $or: [{ from: me }, { to: me }] })
    .sort({ createdAt: -1 })
    .limit(MAX_LISTED)
    .populate<{ from: { _id: unknown; displayName?: string } | null }>("from", "displayName")
    .populate<{ to: { displayName?: string }[] }>("to", "displayName")
    .populate<{ movie: { _id: unknown; title: string } | null }>("movie", "title")
    .lean();
  res.json(
    invites.map(({ _id, from, to, movie, message, createdAt }) => ({
      id: String(_id),
      sentByMe: String(from?._id) === me,
      from: from?.displayName ?? "Guest",
      to: to.map((user) => user.displayName ?? "Guest"),
      movie: movie && { id: String(movie._id), title: movie.title },
      message,
      createdAt,
    }))
  );
};
