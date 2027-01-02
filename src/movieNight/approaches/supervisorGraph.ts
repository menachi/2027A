/**
 * The team with a supervisor. Every agent returns to it, and it decides who works next. Options A
 * and B are this same graph: only the function that decides is different.
 */
import { Command, END, START, StateGraph, type BaseCheckpointSaver } from "@langchain/langgraph";
import { NOTHING_LEFT, candidatesAgent } from "../agents/candidates";
import { evaluatorAgent } from "../agents/evaluator";
import { askAndSend, inviteAgent } from "../agents/invite";
import { tasteAgent } from "../agents/taste";
import { callFilter, filterTool } from "../filterSeen";
import { limitHit } from "../limits";
import { runAgent } from "../runAgent";
import { Night, type NightState } from "../state";
import type { NightMovie } from "../types";
import type { TonightRun } from "../../agent/run";
import { oneTasteAgentPerPerson } from "./fanOut";

export type NextAgent = "candidates" | "evaluator" | "invite";

/** Chooses the next agent, and records why in the run. */
export type Decide = (s: NightState, run: TonightRun) => Promise<NextAgent>;

export const supervisorGraph = (decide: Decide, checkpointer: BaseCheckpointSaver) =>
  new StateGraph(Night)
    .addNode("taste", tasteAgent)
    .addNode("supervisor", supervisorNode(decide), { ends: ["candidates", "evaluator", "invite", END] })
    .addNode("candidates", candidatesAgent)
    .addNode("evaluator", evaluatorAgent)
    .addNode("invite", inviteAgent)
    .addNode("send", askAndSend)
    .addConditionalEdges(START, oneTasteAgentPerPerson, ["taste"])
    .addEdge("taste", "supervisor")
    .addEdge("candidates", "supervisor")
    .addEdge("evaluator", "supervisor")
    .addEdge("invite", "send")
    .addEdge("send", END)
    .compile({ checkpointer });

/**
 * Asks `decide` who works next, and drops the seen movies before the evaluator gets the picks.
 * The limit comes first: a supervisor must not be able to loop forever.
 */
const supervisorNode = (decide: Decide) => async (s: NightState) => {
  const settings = { agent: "supervisor", request: s.request, userId: s.organizer.id, tools: filterTool(s) };
  const { goto, steps, ...update } = await runAgent(settings, async (run): Promise<Decision> => {
    const limit = limitHit(s);
    if (limit) {
      // Out of budget. A movie that already passed is still worth an invite.
      await run.guard(limit, `Limit reached: ${s.choice ? "inviting with the movie that passed" : "stopping without a movie"}`);
      return { goto: s.choice ? "invite" : END };
    }

    const next = await decide(s, run);
    if (next !== "evaluator") return { goto: next };

    const picks = await callFilter(run);
    // Everything was seen: there is nothing to judge.
    if (picks.length === 0) return { goto: "candidates", picks, feedback: NOTHING_LEFT };
    return { goto: "evaluator", picks };
  });
  return new Command({ goto, update: { ...update, steps, rounds: s.rounds + 1 } });
};

/** Where to go, and what changes in the state on the way. */
interface Decision {
  goto: NextAgent | typeof END;
  picks?: NightMovie[];
  feedback?: string;
}
