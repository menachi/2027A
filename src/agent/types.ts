import type { Types } from "mongoose";

export const STRATEGIES = ["workflow", "react", "plan"] as const;
export type Strategy = (typeof STRATEGIES)[number];

export const TOOL_NAMES = ["search_movies", "filter_movies", "summarize_reviews", "get_watch_history"] as const;
export type ToolName = (typeof TOOL_NAMES)[number];

/** A catalog movie as the agent handles it. */
export interface AgentMovie {
  _id: Types.ObjectId;
  title: string;
  year?: number;
  director?: string;
  genre?: string;
  // Length in minutes. Used by the movie night (lecture 8) only.
  runtime?: number;
  description?: string;
  averageRating: number | null;
}

export type StopReason = "completed" | "step_limit" | "repetition" | "token_limit" | "time_limit";

/** How a strategy ended. The candidates it collected are in the run's state. */
export interface StrategyResult {
  stopReason: StopReason;
  // What the model itself asked the user (only the ReAct agent can do that).
  question: string | null;
}

/** One line of the trajectory: a model call, a tool call, or a check made by code. */
export interface TrajectoryStep {
  index: number;
  kind: "llm" | "tool" | "guard";
  name: string;
  // Who decided that this step runs: the code (workflow, limits), the model just now (ReAct), or
  // the plan the model wrote earlier (Plan-and-Execute), or the user (movie night: the OK to send).
  decidedBy: "code" | "model" | "plan" | "user";
  reason?: string;
  args?: Record<string, unknown>;
  // One line for people.
  summary: string;
  output?: unknown;
  error?: string;
  ms: number;
  tokens?: { input: number; output: number };
}

export interface Pick {
  _id: string;
  title: string;
  year?: number;
  genre?: string;
  averageRating: number | null;
  reason: string;
  // The model's 1-5 judgement: what was asked for tonight, and the usual taste.
  requestFit: number;
  tasteFit: number;
}

export interface TonightResult {
  id?: string;
  strategy: Strategy;
  request: string;
  // recommendations: at least one pick (maybe with a question too). question: no pick, the agent
  // asks the user. none: nothing to recommend.
  outcome: "recommendations" | "question" | "none";
  message: string;
  picks: Pick[];
  question: string | null;
  steps: TrajectoryStep[];
  stopReason: StopReason;
  usage: {
    llmCalls: number;
    toolCalls: number;
    toolCounts: Record<ToolName, number>;
    inputTokens: number;
    outputTokens: number;
    ms: number;
  };
  model: string;
  createdAt?: Date;
  traceId?: string;
  traceUrl?: string;
}
