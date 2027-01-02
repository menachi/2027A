/**
 * Runs one agent in a clean context of its own: a new TonightRun (lecture 7), which holds the
 * agent's private memory and dies with it. Only what `work` returns goes to the shared state,
 * together with the agent's steps.
 */
import config from "../config";
import type { TonightRun as Run } from "../agent/run";
import { TonightRun } from "../agent/run";
import type { Tool } from "../agent/tools";
import type { TrajectoryStep } from "../agent/types";
import { traced } from "../services/searchTrace";
import type { NightStep } from "./types";

interface AgentSettings {
  agent: string;
  request: string;
  // Whose data the tools may read.
  userId: string;
  // The only tools this agent can run.
  tools: Record<string, Tool>;
}

export const runAgent = <Update extends object>(
  { agent, request, userId, tools }: AgentSettings,
  work: (run: Run) => Promise<Update>
): Promise<Update & { steps: NightStep[] }> =>
  traced(agent, "agent", async (span) => {
    // The whole budget of the night, so that one agent alone may use as much as a team.
    const budget = { maxTokens: config.nightMaxTokens, timeLimitMs: config.nightTimeLimitMs };
    const run = new TonightRun(request, userId, tools, budget);
    const update = await work(run);
    span.update({ output: update });
    return { ...update, steps: run.steps.map((step) => publicStep(agent, step)) };
  });

/** The steps are shown to the organizer, so other people's histories are taken out of them. */
const publicStep = (agent: string, step: TrajectoryStep): NightStep => {
  if (step.name !== "get_watch_history" || step.error) return { ...step, agent };
  return { ...step, agent, summary: "Read. The history stays inside the agent", output: undefined };
};
