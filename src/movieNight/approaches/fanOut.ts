/** Fan-out: one taste agent per person, all at the same time. The `briefs` reducer joins the results. */
import { Send } from "@langchain/langgraph";
import type { TasteInput } from "../agents/taste";
import type { NightState } from "../state";

export const oneTasteAgentPerPerson = (s: NightState) =>
  s.people.map((person) => new Send("taste", { person } satisfies TasteInput));
