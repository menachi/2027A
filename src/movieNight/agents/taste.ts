/**
 * 1. Taste agent: one per person, all at the same time. It is the only agent that reads a watch
 * history, and only one person's. A short brief leaves it; the history stays inside.
 */
import { TOOLS } from "../../agent/tools";
import type { TonightRun } from "../../agent/run";
import { LlmBadResponseError } from "../../llm/errors";
import { TASTE_PROMPT, TASTE_SCHEMA, buildTastePrompt } from "../prompts";
import { runAgent } from "../runAgent";
import type { Person, TasteBrief } from "../types";

/** What each copy of the agent is sent: its person, and nothing else. */
export interface TasteInput {
  person: Person;
}

export const tasteAgent = ({ person }: TasteInput) => {
  const settings = {
    agent: `taste (${person.name})`,
    request: "",
    userId: person.id,
    tools: { get_watch_history: TOOLS.get_watch_history },
  };
  return runAgent(settings, async (run) => {
    await run.tool("get_watch_history", {}, "code", "Read this person's history");
    const brief = await writeBrief(run, person);
    return { briefs: [brief] };
  });
};

const writeBrief = async (run: TonightRun, { name }: Person): Promise<TasteBrief> => {
  const { taste, history } = run.state;
  const nothingToGoBy = !taste || !history || (taste.rated === 0 && !history.some((item) => item.note));
  if (nothingToGoBy) return { name, likes: "Unknown: no ratings yet.", avoids: "Unknown." };

  return run.askJson({
    name: "write_brief",
    reason: "Turn the ratings and notes into a short brief",
    system: TASTE_PROMPT,
    user: buildTastePrompt(taste, history),
    schema: TASTE_SCHEMA,
    validate: (value) => validateBrief(value, name),
    describe: (brief) => ({ summary: `Likes: ${brief.likes} Avoids: ${brief.avoids}`, output: brief }),
  });
};

const validateBrief = (value: unknown, name: string): TasteBrief => {
  const { likes, avoids } = (value ?? {}) as Record<string, unknown>;
  if (typeof likes !== "string" || !likes.trim() || typeof avoids !== "string") {
    throw new LlmBadResponseError("LLM returned an unusable taste brief");
  }
  return { name, likes: likes.trim().slice(0, 400), avoids: avoids.trim().slice(0, 400) || "Nothing special." };
};
