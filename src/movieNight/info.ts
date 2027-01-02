/** What the demo page tells people about the approaches and the agents. No model reads this. */
import type { Approach } from "./types";

interface ApproachInfo {
  name: string;
  whoDecides: string;
  description: string;
  // The flow, one stage per item.
  flow: string[];
}

export const APPROACH_INFO: Record<Approach, ApproachInfo> = {
  single: {
    name: "One agent",
    whoDecides: "The model, before every step",
    description: "The baseline: one prompt, one context with everybody's history, and every tool in one agent.",
    flow: ["single agent ⟲", "your OK", "send"],
  },
  sequential: {
    name: "Sequential chain",
    whoDecides: "The code, a fixed order",
    description: "Specialists one after the other. Simple, but it can't go back when the evaluator rejects the picks.",
    flow: ["taste × people, parallel", "candidates", "filter unseen", "evaluator", "invite", "your OK", "send"],
  },
  "supervisor-code": {
    name: "Supervisor in code (A)",
    whoDecides: "An if/else, after every agent",
    description: "The same specialists return to a supervisor made of code. A failed evaluation goes back to candidates.",
    flow: ["taste × people, parallel", "supervisor ⇄ candidates, evaluator", "invite", "your OK", "send"],
  },
  "supervisor-llm": {
    name: "Supervisor with a model (B)",
    whoDecides: "The model, among the moves the code allows",
    description: "The same graph as A, but a model chooses the next agent and says why.",
    flow: ["taste × people, parallel", "supervisor (model) ⇄ candidates, evaluator", "invite", "your OK", "send"],
  },
};

export const AGENT_INFO = [
  { agent: "taste (one per person)", tools: ["get_watch_history"], sees: "One person's history", returns: "A short brief, never the history" },
  { agent: "candidates", tools: ["search_movies", "filter_movies", "summarize_reviews"], sees: "The briefs, the request and the evaluator's feedback", returns: "Movies that fit the request" },
  { agent: "code", tools: ["filter_unseen"], sees: "The picks and every history. Plain code, only in the sequential chain", returns: "The picks nobody has seen" },
  { agent: "evaluator", tools: [], sees: "The picks, the briefs and the rules", returns: "Pass or fail, a reason per person, feedback" },
  { agent: "supervisor", tools: ["filter_unseen"], sees: "The briefs, how many picks there are, the verdict", returns: "Who works next. Its code drops what anybody has seen, before the evaluator" },
  { agent: "invite", tools: ["send_invite"], sees: "The final pick and the names", returns: "The invite, sent only after your OK" },
  { agent: "single agent", tools: ["get_watch_history", "search_movies", "filter_movies", "summarize_reviews", "send_invite"], sees: "Everything, everybody's history included", returns: "The movie, the reasons and the invite" },
];
