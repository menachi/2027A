/**
 * Approach 1: one agent does everything (the baseline). One prompt speaks for every taste, one
 * context holds every history, and one agent has every tool, the write included.
 *
 * send_invite checks the rules in code and never sends: it only prepares the invite, and the
 * graph waits for the user's OK like in the other approaches.
 */
import { END, START, StateGraph, type BaseCheckpointSaver } from "@langchain/langgraph";
import { ToolInputError, TOOLS, listGenres, type Tool } from "../../agent/tools";
import type { TonightRun } from "../../agent/run";
import { TonightState } from "../../agent/state";
import config from "../../config";
import type { ToolSpec } from "../../llm/ollama.client";
import { MAX_INVITE_CHARS } from "../../models/invite.model";
import { askAndSend } from "../agents/invite";
import { buildSinglePrompt, singlePrompt } from "../prompts";
import { reactLoop } from "../reactLoop";
import { runAgent } from "../runAgent";
import { Night, type NightState } from "../state";
import { CANDIDATE_TOOLS, candidateToolSpecs, filterUnseen, isShortEnough, toNightMovie } from "../tools";
import type { Choice, Person } from "../types";

export const singleGraph = (checkpointer: BaseCheckpointSaver) =>
  new StateGraph(Night)
    .addNode("agent", singleAgent)
    .addNode("send", askAndSend)
    .addEdge(START, "agent")
    .addConditionalEdges("agent", (s) => (s.draft ? "send" : END), ["send", END])
    .addEdge("send", END)
    .compile({ checkpointer });

const singleAgent = (s: NightState) => {
  // Filled by send_invite, when the model gets there.
  let prepared: { choice: Choice; draft: string } | null = null;

  const tools: Record<string, Tool> = {
    ...CANDIDATE_TOOLS,
    get_watch_history: historyTool(s.people),
    send_invite: async (args, { state }) => {
      prepared = await prepareInvite(args, state, s);
      return { output: { waiting: "The user has to confirm" }, summary: `${prepared.choice.movie.title}: waiting for the user's OK` };
    },
  };

  return runAgent({ agent: "single agent", request: s.request, userId: s.organizer.id, tools }, async (run: TonightRun) => {
    await reactLoop(run, {
      system: singlePrompt(s.people, s.maxMinutes),
      user: buildSinglePrompt(s.request, s.maxMinutes),
      tools: [historySpec(s.people), ...candidateToolSpecs(await listGenres()), inviteSpec(s.people)],
      maxSteps: config.agentMaxSteps, // 8, as in lecture 7
      isDone: () => prepared !== null,
    });
    return prepared ?? {};
  });
};

// ---------- get_watch_history, for any person in the group ----------

const historyTool =
  (people: Person[]): Tool =>
  (args, context) => {
    const person = people.find((p) => p.name === args.person);
    if (!person) throw new ToolInputError(`person must be one of: ${people.map((p) => p.name).join(", ")}.`);
    // A state of its own: each history would otherwise replace the one before it.
    return TOOLS.get_watch_history({}, { ...context, userId: person.id, state: new TonightState() });
  };

const historySpec = (people: Person[]): ToolSpec => ({
  type: "function",
  function: {
    name: "get_watch_history",
    description: "Get the movies ONE person in the group has already seen, and their taste.",
    parameters: {
      type: "object",
      properties: { person: { type: "string", enum: people.map((person) => person.name) } },
      required: ["person"],
    },
  },
});

// ---------- send_invite ----------

const inviteSpec = (people: Person[]): ToolSpec => ({
  type: "function",
  function: {
    name: "send_invite",
    description: "Choose the movie and invite the group. The user confirms before anything is sent. Always the last step.",
    parameters: {
      type: "object",
      properties: {
        movie: { type: "string", description: "Title of one movie that the other tools returned" },
        reasons: {
          type: "object",
          description: "For each person, one sentence: why this movie suits them",
          properties: Object.fromEntries(people.map((person) => [person.name, { type: "string" }])),
        },
        message: { type: "string", description: "The invite: 2-3 friendly sentences" },
      },
      required: ["movie", "reasons", "message"],
    },
  },
});

/** The rules live in the write tool, so a wrong choice comes back to the model as an error. */
const prepareInvite = async (args: Record<string, unknown>, state: TonightState, s: NightState) => {
  const title = String(args.movie ?? "").replace(/\s*\(\d{4}\)\s*$/, "").trim().toLowerCase();
  const movie = [...state.found.values()].find((m) => m.title.toLowerCase() === title);
  if (!movie) throw new ToolInputError(`"${args.movie}" is not one of the movies you found. Search first, then use an exact title.`);
  if (!isShortEnough(movie, s.maxMinutes)) {
    throw new ToolInputError(`${movie.title} is ${movie.runtime ?? "of unknown length,"} minutes: over the limit of ${s.maxMinutes}. Choose another.`);
  }
  const [unseen] = await filterUnseen([movie], s.people);
  if (!unseen) throw new ToolInputError(`Somebody in the group has seen ${movie.title}. Choose another.`);
  if (typeof args.message !== "string" || !args.message.trim()) throw new ToolInputError("message must be the text of the invite.");

  const given = (args.reasons ?? {}) as Record<string, unknown>;
  const reasons = s.people.map(({ name }) => ({ name, reason: String(given[name] ?? "The agent gave no reason."), fit: null }));
  return { choice: { movie: toNightMovie(movie), reasons }, draft: args.message.trim().slice(0, MAX_INVITE_CHARS) };
};
