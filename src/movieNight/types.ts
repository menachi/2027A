import type { StopReason, TrajectoryStep } from "../agent/types";

/** The implementations of the same task, from one agent to a team of agents. */
export const APPROACHES = ["single", "sequential", "supervisor-code", "supervisor-llm"] as const;
export type Approach = (typeof APPROACHES)[number];

export const MAX_PEOPLE = 4;

export interface Person {
  id: string;
  // Unique in the group: the agents tell people apart by name.
  name: string;
}

/** All that leaves a taste agent: what one person likes and avoids. Never what they have seen. */
export interface TasteBrief {
  name: string;
  likes: string;
  avoids: string;
}

/** A movie the group may watch. */
export interface NightMovie {
  id: string;
  title: string;
  year?: number;
  director?: string;
  genre?: string;
  runtime?: number;
  description?: string;
  averageRating: number | null;
}

/** The movie for the group, with a reason for each person. */
export interface Choice {
  movie: NightMovie;
  // fit: the evaluator's 1-5 judgement. null when nobody judged it (the single agent).
  reasons: { name: string; reason: string; fit: number | null }[];
}

/** One line of the trajectory, and the agent it belongs to. */
export interface NightStep extends TrajectoryStep {
  agent: string;
}

// waiting_for_ok: the invite is written and the graph is paused. no_match: no movie, no invite.
export type NightStatus = "waiting_for_ok" | "sent" | "declined" | "no_match";
export type NightStopReason = StopReason | "round_limit";

/** What one agent cost. */
export interface AgentUsage {
  agent: string;
  llmCalls: number;
  toolCalls: string[];
  tokens: number;
  ms: number;
}

export interface NightResult {
  approach: Approach;
  request: string;
  people: string[];
  maxMinutes: number | null;
  status: NightStatus;
  message: string;
  briefs: TasteBrief[];
  choice: Choice | null;
  // The text of the invite, sent only after the user's OK.
  invite: string | null;
  stopReason: NightStopReason;
  steps: NightStep[];
  usage: { agents: AgentUsage[]; llmCalls: number; toolCalls: number; tokens: number; ms: number };
  model: string;
  traceId?: string;
  traceUrl?: string;
}
