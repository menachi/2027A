/** The budget of the whole team, checked by code between agents. */
import config from "../config";
import type { NightState } from "./state";
import type { NightStep, NightStopReason } from "./types";

export const limitHit = (s: NightState): Exclude<NightStopReason, "completed"> | null => {
  if (s.rounds >= config.nightMaxRounds) return "round_limit";
  if (tokensOf(s.steps) >= config.nightMaxTokens) return "token_limit";
  if (Date.now() - s.startedAt >= config.nightTimeLimitMs) return "time_limit";
  return null;
};

export const tokensOf = (steps: NightStep[]): number =>
  steps.reduce((sum, { tokens }) => sum + (tokens ? tokens.input + tokens.output : 0), 0);
