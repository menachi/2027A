/**
 * Approach 3 (option A): a supervisor in code. An if/else we wrote decides who works next: no
 * model call, and the same path every time. It can go back to the candidates agent after a fail,
 * which the sequential chain can't.
 */
import type { BaseCheckpointSaver } from "@langchain/langgraph";
import type { NightState } from "../state";
import { supervisorGraph, type Decide, type NextAgent } from "./supervisorGraph";

export const supervisorCodeGraph = (checkpointer: BaseCheckpointSaver) => supervisorGraph(decideByCode, checkpointer);

const decideByCode: Decide = async (s, run) => {
  const { next, reason } = nextStep(s);
  await run.guard("route", `${next}: ${reason}`);
  return next;
};

export const nextStep = (s: Pick<NightState, "picks" | "verdict" | "feedback">): { next: NextAgent; reason: string } => {
  if (s.picks.length === 0) return { next: "candidates", reason: "there are no picks yet" };
  if (s.verdict === "none") return { next: "evaluator", reason: "the picks were not judged yet" };
  if (s.verdict === "fail") return { next: "candidates", reason: `the picks failed, try again. ${s.feedback}` };
  return { next: "invite", reason: "a movie passed" };
};
