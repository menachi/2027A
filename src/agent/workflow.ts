/**
 * Strategy 1: workflow, no agent. The code decides every step and its order; the model only fills
 * in the search settings, checks reviews and writes the answer. Predictable and cheap, but when
 * a step returns too little there is no step that tries something else.
 */
import { LlmBadResponseError } from "../llm/errors";
import { TARGET_PICKS, extractSchema, extractSystemPrompt, requestBlock, tasteQuery } from "./prompts";
import type { TonightRun } from "./run";
import { listGenres } from "./tools";
import type { StrategyResult } from "./types";

/** What the user asked for, as search settings. */
interface Settings {
  query: string | null;
  filter: Record<string, unknown>;
  // The mood to check in the reviews.
  focus: string | null;
}

const NO_SETTINGS: Settings = { query: null, filter: {}, focus: null };

export const runWorkflow = async (run: TonightRun): Promise<StrategyResult> => {
  // 1. Request -> settings. An empty request has nothing to extract.
  const settings = run.tasteOnly ? NO_SETTINGS : await extractSettings(run);

  // 2. What the user has seen and likes.
  await run.tool("get_watch_history", {}, "code", "Step 2 of the fixed workflow");

  // 3. Candidates: by the request, or by the user's taste when it names no theme.
  const query = settings.query ?? tasteQuery(run.state.taste);
  await run.tool("search_movies", { query }, "code", "Step 3 of the fixed workflow");

  // 4. Exact limits, when the request has any.
  const hasLimits = Object.keys(settings.filter).length > 0;
  if (hasLimits) {
    await run.tool("filter_movies", settings.filter, "code", "Step 4 of the fixed workflow");
  }

  // 5. Check the reviews of the top candidates, when there is a mood to check.
  if (settings.focus) {
    const topCandidates = run.state.candidates().slice(0, TARGET_PICKS);
    for (const movie of topCandidates) {
      if (run.limitHit()) break;
      await run.tool("summarize_reviews", { movie: movie.title, focus: settings.focus }, "code", "Step 5 of the fixed workflow");
    }
  }

  // 6. The answer is written in answer.ts, whatever came back.
  return { stopReason: run.limitHit() ?? "completed", question: null };
};

/** The only decision the model makes about the search. */
const extractSettings = async (run: TonightRun): Promise<Settings> =>
  run.askJson({
    name: "extract_filters",
    reason: "Step 1 of the fixed workflow",
    system: extractSystemPrompt(new Date().getFullYear()),
    user: requestBlock(run.request),
    schema: extractSchema(await listGenres()),
    validate: validateSettings,
    describe: (settings) => ({
      summary: JSON.stringify({ query: settings.query, ...settings.filter, focus: settings.focus }),
      output: settings,
    }),
  });

const validateSettings = (value: unknown): Settings => {
  if (typeof value !== "object" || value === null) throw new LlmBadResponseError("LLM output must be a JSON object");
  const reply = value as Record<string, unknown>;

  const filter: Record<string, unknown> = {};
  for (const key of ["genre", "year_min", "year_max", "min_rating"]) {
    const isSet = reply[key] !== undefined && reply[key] !== null && reply[key] !== "";
    if (isSet) filter[key] = reply[key];
  }
  return { query: textOrNull(reply.query), filter, focus: textOrNull(reply.focus) };
};

/** Models sometimes write the word "null" instead of the value null. */
const textOrNull = (value: unknown): string | null => {
  if (typeof value !== "string") return null;
  const text = value.trim();
  return text === "" || text.toLowerCase() === "null" ? null : text;
};
