/**
 * Strategy 1: workflow, no agent. The code decides every step and its order; the model only fills
 * in the search settings, checks reviews and writes the answer. Predictable and cheap, but when
 * a step returns too little there is no step that tries something else.
 */
import config from "../config";
import { LlmBadResponseError } from "../llm/errors";
import { generateJson, type LlmExchange } from "../llm/ollama.client";
import { TARGET_PICKS, extractSchema, extractSystemPrompt, requestBlock, tasteQuery } from "./prompts";
import { jsonAttributes, type TonightRun } from "./run";
import { listGenres } from "./tools";
import type { StopReason } from "./types";

interface Settings {
  query: string | null;
  filter: Record<string, unknown>;
  focus: string | null;
}

const validateSettings = (value: unknown): Settings => {
  if (typeof value !== "object" || value === null) throw new LlmBadResponseError("LLM output must be a JSON object");
  const v = value as Record<string, unknown>;
  const text = (x: unknown) => (typeof x === "string" && x.trim() && x.trim().toLowerCase() !== "null" ? x.trim() : null);
  const filter: Record<string, unknown> = {};
  for (const key of ["genre", "year_min", "year_max", "min_rating"]) if (v[key] != null && v[key] !== "") filter[key] = v[key];
  return { query: text(v.query), filter, focus: text(v.focus) };
};

export const runWorkflow = async (run: TonightRun): Promise<{ stopReason: StopReason; question: null }> => {
  const genres = await listGenres();

  // 1. Request -> settings (the only decision the model makes about the search). An empty request
  //    has nothing to extract.
  const settings: Settings = run.tasteOnly ? { query: null, filter: {}, focus: null } : await run.llm<Settings, LlmExchange>(
    { name: "extract_filters", decidedBy: "code", reason: "Step 1 of the fixed workflow" },
    jsonAttributes,
    (onExchange) =>
      generateJson({
        model: config.agentModel,
        system: extractSystemPrompt(new Date().getFullYear()),
        user: requestBlock(run.request),
        schema: extractSchema(genres),
        validate: validateSettings,
        onExchange,
      }),
    (s) => ({ summary: JSON.stringify({ query: s.query, ...s.filter, focus: s.focus }), output: s })
  );

  // 2. What the user has seen and likes.
  await run.tool("get_watch_history", {}, "code", "Step 2 of the fixed workflow");

  // 3. Candidates: by the request, or by the user's taste when it names no theme.
  const query = settings.query ?? tasteQuery(run.state.taste);
  await run.tool("search_movies", { query }, "code", "Step 3 of the fixed workflow");

  // 4. Exact limits, when the request has any.
  if (Object.keys(settings.filter).length > 0) {
    await run.tool("filter_movies", settings.filter, "code", "Step 4 of the fixed workflow");
  }

  // 5. Check the reviews of the top candidates, when there is a mood to check.
  if (settings.focus) {
    for (const movie of run.state.candidates().slice(0, TARGET_PICKS)) {
      if (run.limitHit()) break;
      await run.tool("summarize_reviews", { movie: movie.title, focus: settings.focus }, "code", "Step 5 of the fixed workflow");
    }
  }
  // 6. The answer (answer.ts), whatever came back.
  return { stopReason: run.limitHit() ?? "completed", question: null };
};
