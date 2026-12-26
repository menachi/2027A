import type { Request, Response } from "express";
import mongoose from "mongoose";
import { TOOL_INFO, listGenres, toolParameters } from "../agent/tools";
import { STRATEGIES, TOOL_NAMES, type Strategy } from "../agent/types";
import config from "../config";
import AgentRun from "../models/agentRun.model";
import { recommendTonight } from "../services/tonight.service";

export const MIN_REQUEST_CHARS = 2;
export const MAX_REQUEST_CHARS = 500;
const DEFAULT_RUNS = 20;

// What the demo page shows about each strategy.
const STRATEGY_INFO: Record<Strategy, { name: string; whoDecides: string; description: string }> = {
  workflow: {
    name: "Workflow",
    whoDecides: "The code",
    description: "Fixed steps in a fixed order. The model only fills in the search settings and writes the answer.",
  },
  react: {
    name: "ReAct agent",
    whoDecides: "The model, before every step",
    description: "Reason, act, observe, repeat: the model reads each result and picks the next tool, or finishes.",
  },
  plan: {
    name: "Plan-and-Execute agent",
    whoDecides: "The model, once, in advance",
    description: "The model writes the whole plan, the code runs it, and the model replans only on a surprise.",
  },
};

// One run at a time per user: a run keeps the local model busy for a while.
const running = new Set<string>();

// POST /agent/tonight { request?, strategy }. No request, or an empty one: by the user's taste alone.
export const tonight = async (req: Request, res: Response) => {
  const { request = "", strategy = "react" } = (req.body ?? {}) as Record<string, unknown>;
  const isShort = typeof request === "string" && request.trim().length > 0 && request.trim().length < MIN_REQUEST_CHARS;
  if (typeof request !== "string" || isShort || request.length > MAX_REQUEST_CHARS) {
    return res.status(400).json({ error: `request must be empty or a text of ${MIN_REQUEST_CHARS}-${MAX_REQUEST_CHARS} characters` });
  }
  if (!STRATEGIES.includes(strategy as Strategy)) {
    return res.status(400).json({ error: `strategy must be one of: ${STRATEGIES.join(", ")}` });
  }
  const userId = req.user!.id;
  if (running.has(userId)) return res.status(429).json({ error: "A recommendation is already running for you" });
  running.add(userId);
  try {
    res.json(await recommendTonight({ request: request.trim(), strategy: strategy as Strategy, userId }));
  } finally {
    running.delete(userId);
  }
};

// GET /agent/tools: the toolbox, the strategies and the limits
export const listTools = async (_req: Request, res: Response) => {
  const parameters = toolParameters(await listGenres());
  res.json({
    model: config.agentModel,
    limits: { maxSteps: config.agentMaxSteps, maxTokens: config.agentMaxTokens, timeLimitMs: config.agentTimeLimitMs },
    tools: TOOL_NAMES.map((name) => ({ name, access: "read", ...TOOL_INFO[name], parameters: parameters[name] })),
    strategies: STRATEGIES.map((id) => ({ id, ...STRATEGY_INFO[id] })),
  });
};

// GET /agent/runs: the user's latest runs, without the steps
export const listRuns = async (req: Request, res: Response) => {
  const runs = await AgentRun.find({ user: req.user!.id }).sort({ createdAt: -1 }).limit(DEFAULT_RUNS).select("-steps -user -__v").lean();
  res.json(runs.map(({ _id, ...run }) => ({ id: String(_id), ...run })));
};

// GET /agent/runs/:id: one run with its whole trajectory
export const getRun = async (req: Request<{ id: string }>, res: Response) => {
  const run = mongoose.isValidObjectId(req.params.id)
    ? await AgentRun.findOne({ _id: req.params.id, user: req.user!.id }).select("-user -__v").lean()
    : null;
  if (!run) return res.status(404).json({ error: "Run not found" });
  const { _id, ...rest } = run;
  res.json({ id: String(_id), ...rest });
};
