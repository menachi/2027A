/** Turns the final (or paused) state of the graph into what the API returns and saves. */
import config from "../config";
import { limitHit, tokensOf } from "./limits";
import type { NightState } from "./state";
import type { AgentUsage, Approach, NightResult, NightStatus, NightStep, NightStopReason } from "./types";

export const toResult = (approach: Approach, s: NightState, ms: number): NightResult => {
  const status = statusOf(s);
  const steps = s.steps.map((step, i) => ({ ...step, index: i + 1 }));
  const agents = usageByAgent(steps);
  return {
    approach,
    request: s.request,
    people: s.people.map((person) => person.name),
    maxMinutes: s.maxMinutes,
    status,
    message: messageFor(status, approach, s),
    briefs: s.briefs,
    choice: s.choice,
    invite: s.draft,
    stopReason: stopReasonOf(s),
    steps,
    usage: {
      agents,
      llmCalls: agents.reduce((sum, agent) => sum + agent.llmCalls, 0),
      toolCalls: agents.reduce((sum, agent) => sum + agent.toolCalls.length, 0),
      tokens: tokensOf(steps),
      ms,
    },
    model: config.agentModel,
  };
};

const statusOf = (s: NightState): NightStatus => {
  if (s.answer === "yes") return "sent";
  if (s.answer === "no") return "declined";
  return s.draft ? "waiting_for_ok" : "no_match";
};

const messageFor = (status: NightStatus, approach: Approach, s: NightState): string => {
  const title = s.choice?.movie.title;
  if (status === "sent") return `The invite to ${title} was sent.`;
  if (status === "declined") return "Nothing was sent.";
  if (status === "waiting_for_ok") return `${title} it is. The invite is ready and waits for your OK.`;
  if (approach === "single") return "The agent stopped before it chose a movie and wrote an invite.";
  return "I found no movie that suits everybody.";
};

const AGENT_LIMITS = ["step_limit", "token_limit", "time_limit"] as const;

/** A limit that ended the run, if one did. The agents' own limits are in their steps. */
const stopReasonOf = (s: NightState): NightStopReason => {
  if (s.draft) return "completed";
  const lastStep = s.steps.at(-1);
  const singleAgentLimit = lastStep?.agent === "single agent" && AGENT_LIMITS.find((limit) => limit === lastStep.name);
  if (singleAgentLimit) return singleAgentLimit;
  return limitHit(s) ?? "completed";
};

/** Model calls, tools, tokens and time of each agent, in order of appearance. */
const usageByAgent = (steps: NightStep[]): AgentUsage[] => {
  const byAgent = new Map<string, AgentUsage>();
  for (const step of steps) {
    const usage = byAgent.get(step.agent) ?? { agent: step.agent, llmCalls: 0, toolCalls: [], tokens: 0, ms: 0 };
    // A tool that has tokens called the model itself (summarize_reviews).
    if (step.tokens) usage.llmCalls++;
    if (step.kind === "tool") usage.toolCalls.push(step.name);
    usage.tokens += tokensOf([step]);
    usage.ms += step.ms;
    byAgent.set(step.agent, usage);
  }
  return [...byAgent.values()];
};
