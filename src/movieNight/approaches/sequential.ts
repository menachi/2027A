/**
 * Approach 2: a sequential chain. The same specialists, in an order fixed by the code:
 * taste -> candidates -> filter -> evaluator -> invite. Simple and cheap, but it can't go back: when the
 * evaluator rejects every pick, the night ends without a movie.
 */
import { END, START, StateGraph, type BaseCheckpointSaver } from "@langchain/langgraph";
import { candidatesAgent } from "../agents/candidates";
import { evaluatorAgent } from "../agents/evaluator";
import { askAndSend, inviteAgent } from "../agents/invite";
import { tasteAgent } from "../agents/taste";
import { filterNode } from "../filterSeen";
import { Night } from "../state";
import { oneTasteAgentPerPerson } from "./fanOut";

export const sequentialGraph = (checkpointer: BaseCheckpointSaver) =>
  new StateGraph(Night)
    .addNode("taste", tasteAgent)
    .addNode("candidates", candidatesAgent)
    .addNode("filter", filterNode)
    .addNode("evaluator", evaluatorAgent)
    .addNode("invite", inviteAgent)
    .addNode("send", askAndSend)
    .addConditionalEdges(START, oneTasteAgentPerPerson, ["taste"])
    .addEdge("taste", "candidates")
    .addEdge("candidates", "filter")
    .addEdge("filter", "evaluator")
    .addConditionalEdges("evaluator", (s) => (s.verdict === "pass" ? "invite" : END), ["invite", END])
    .addEdge("invite", "send")
    .addEdge("send", END)
    .compile({ checkpointer });
