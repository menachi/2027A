/**
 * The team with a supervisor. Every agent returns to it, and it decides who works next. Options A
 * and B are this same graph: only the function that decides is different.
 */
import { Command, END, START, StateGraph, type BaseCheckpointSaver } from "@langchain/langgraph";
import { candidatesAgent } from "../agents/candidates";
import { evaluatorAgent } from "../agents/evaluator";
import { askAndSend, inviteAgent } from "../agents/invite";
import { tasteAgent } from "../agents/taste";
import { limitHit } from "../limits";
import { runAgent } from "../runAgent";
import { Night, type NightState } from "../state";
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

/** Asks `decide`, unless a limit was reached: a supervisor must not be able to loop forever. */
const supervisorNode = (decide: Decide) => async (s: NightState) => {
  const settings = { agent: "supervisor", request: s.request, userId: s.organizer.id, tools: {} };
  const { next, steps } = await runAgent(settings, async (run) => {
    const limit = limitHit(s);
    if (!limit) return { next: await decide(s, run) };

    // Out of budget. A movie that already passed is still worth an invite.
    const next: NextAgent | typeof END = s.choice ? "invite" : END;
    await run.guard(limit, `Limit reached: ${s.choice ? "inviting with the movie that passed" : "stopping without a movie"}`);
    return { next };
  });
  return new Command({ goto: next, update: { rounds: s.rounds + 1, steps } });
};
