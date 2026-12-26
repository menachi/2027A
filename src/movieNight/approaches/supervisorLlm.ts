/**
 * Approach 4 (option B): a supervisor with a model. The model chooses the next agent and says why.
 * The code keeps it inside the allowed moves: they are the enum of the JSON schema.
 */
import type { BaseCheckpointSaver } from "@langchain/langgraph";
import config from "../../config";
import { LlmBadResponseError } from "../../llm/errors";
import { SUPERVISOR_PROMPT, buildSupervisorPrompt, supervisorSchema } from "../prompts";
import type { NightState } from "../state";
import { supervisorGraph, type Decide, type NextAgent } from "./supervisorGraph";

export const supervisorLlmGraph = (checkpointer: BaseCheckpointSaver) => supervisorGraph(decideByModel, checkpointer);

/** What makes sense now. An invite is possible only after the evaluator passed a movie. */
export const allowedMoves = (s: Pick<NightState, "picks" | "verdict">): NextAgent[] => {
  if (s.picks.length === 0 || s.verdict === "fail") return ["candidates"];
  if (s.verdict === "none") return ["evaluator", "candidates"];
  return ["invite", "candidates"];
};

const decideByModel: Decide = async (s, run) => {
  const allowed = allowedMoves(s);
  const { next } = await run.askJson({
    name: "route",
    reason: `Allowed: ${allowed.join(", ")}`,
    system: SUPERVISOR_PROMPT,
    user: buildSupervisorPrompt(s, allowed, config.nightMaxRounds),
    schema: supervisorSchema(allowed),
    validate: (value) => validateRoute(value, allowed),
    describe: ({ next, reason }) => ({ summary: `${next}: ${reason}`, output: { next, reason } }),
  });
  return next;
};

const validateRoute = (value: unknown, allowed: NextAgent[]): { next: NextAgent; reason: string } => {
  const { next, reason } = (value ?? {}) as Record<string, unknown>;
  if (!allowed.includes(next as NextAgent)) throw new LlmBadResponseError("LLM chose a step that isn't allowed");
  return { next: next as NextAgent, reason: typeof reason === "string" ? reason.trim() : "" };
};
