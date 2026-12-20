import type { LangfuseGenerationAttributes, LangfuseSpan, LangfuseSpanAttributes } from "@langfuse/tracing";
import { propagateAttributes, startActiveObservation } from "@langfuse/tracing";
import type { PipelineStage } from "mongoose";
import config from "../config";
import { embed, generateJson, type LlmExchange } from "../llm/ollama.client";
import {
  SEARCH_PROMPT_VERSION,
  SEARCH_SCHEMA,
  SEARCH_SYSTEM_PROMPT,
  buildSearchUserPrompt,
  validateSearchAnswer,
} from "../llm/searchPrompts";
import { buildQueryEmbeddingText } from "../search/movieText";
import { buildVectorSearchPipeline, vectorSearchMovies } from "../search/vectorSearch";
import { isTracing, traceUrl } from "../tracing";
import { embedMissingMovies } from "./movieEmbedding.service";

export interface MovieSearchParams {
  q: string;
  limit: number;
  year?: number;
  genre?: string;
  // false: retrieval only, no LLM answer.
  answer: boolean;
}

export interface MovieSearchResultItem {
  _id: string;
  title: string;
  year?: number;
  director?: string;
  genre?: string;
  description?: string;
  score: number;
  cited: boolean;
}

export interface MovieSearchResult {
  query: string;
  answer: string | null;
  // Cited movies in the model's order (best first); a subset of `results`.
  citedIds: string[];
  results: MovieSearchResultItem[];
  model: string | null;
  embedModel: string;
  // Only while tracing is on (SEARCH_TRACE=true): the Langfuse trace of this search.
  traceId?: string;
  traceUrl?: string;
}

// Movies created while Ollama was down are embedded on the next search, a few at a time.
const MAX_CATCH_UP_EMBEDS = 20;

const round = (n: number) => Math.round(n * 1000) / 1000;

// Trace helpers: observation inputs/outputs must be readable in Langfuse, so the 768-number
// vectors are summarised and the query vector in the pipeline is elided.
const vectorSummary = (vector: number[]) => ({
  dimensions: vector.length,
  preview: vector.slice(0, 8).map((x) => Math.round(x * 10_000) / 10_000),
  norm: round(Math.sqrt(vector.reduce((sum, x) => sum + x * x, 0))),
});

const pipelineForTrace = (pipeline: PipelineStage[]) =>
  pipeline.map((stage) =>
    "$vectorSearch" in stage
      ? {
          $vectorSearch: {
            ...stage.$vectorSearch,
            queryVector: `<${(stage.$vectorSearch.queryVector as number[]).length} numbers>`,
          },
        }
      : stage
  );

const errorMessage = (err: unknown) => (err instanceof Error ? err.message : String(err));

/**
 * Runs `fn` inside a Langfuse observation. A thrown error marks the observation as ERROR (shown
 * red in Langfuse) and is rethrown unchanged. No-op wrappers when tracing is off.
 */
const traced = <T>(
  name: string,
  asType: "span" | "embedding" | "retriever" | "generation",
  fn: (observation: LangfuseSpan) => Promise<T>
): Promise<T> =>
  startActiveObservation(
    name,
    async (observation: LangfuseSpan) => {
      try {
        return await fn(observation);
      } catch (err) {
        observation.update({ level: "ERROR", statusMessage: errorMessage(err) });
        throw err;
      }
    },
    // The overloads are per type; one shared wrapper keeps the search code readable.
    { asType } as { asType: "span" }
  );

export interface SearchContext {
  // The caller, recorded as the trace's user.
  userId?: string;
}

/** RAG: embed the query, retrieve the nearest movies, and let the LLM answer from them. */
export const searchMovies = (
  params: MovieSearchParams,
  context: SearchContext = {}
): Promise<MovieSearchResult> =>
  propagateAttributes(
    { ...(context.userId ? { userId: context.userId } : {}), traceName: "movie-search", tags: ["search"] },
    () =>
      traced("movie-search", "span", async (root) => {
        const { q, limit, year, genre, answer } = params;
        root.update({ input: { q, limit, year, genre, answer } });
        const result = await runSearch(params);
        if (isTracing()) {
          result.traceId = root.traceId;
          result.traceUrl = traceUrl(root.traceId);
        }
        root.update({ output: result });
        return result;
      })
  );

const runSearch = async (params: MovieSearchParams): Promise<MovieSearchResult> => {
  await traced("catch-up-embeddings", "span", async (span) => {
    span.update({ input: { limit: MAX_CATCH_UP_EMBEDS } });
    const { embedded } = await embedMissingMovies(MAX_CATCH_UP_EMBEDS);
    span.update({ output: { embedded } });
  });

  const queryText = buildQueryEmbeddingText(params.q);
  const queryVector = await traced("query-embedding", "embedding", async (span) => {
    span.update({ input: queryText, model: config.ollamaEmbedModel } as LangfuseSpanAttributes);
    const [vector] = await embed([queryText]);
    span.update({ output: vectorSummary(vector) });
    return vector;
  });

  const searchOptions = { limit: params.limit, year: params.year, genre: params.genre };
  const hits = await traced("vector-search", "retriever", async (span) => {
    span.update({
      input: {
        pipeline: pipelineForTrace(buildVectorSearchPipeline(queryVector, searchOptions)),
        minScore: config.searchMinScore,
      },
    });
    const raw = await vectorSearchMovies(queryVector, searchOptions);
    const kept = raw.filter((hit) => hit.score >= config.searchMinScore);
    span.update({
      output: raw.map((hit) => ({
        title: hit.title,
        year: hit.year,
        genre: hit.genre,
        score: round(hit.score),
        kept: hit.score >= config.searchMinScore,
      })),
      metadata: { retrieved: raw.length, kept: kept.length, minScore: config.searchMinScore },
    });
    return kept;
  });

  let answer: string | null = null;
  let citedIds: string[] = [];
  if (params.answer && hits.length > 0) {
    const output = await traced("llm-answer", "generation", async (span) => {
      const result = await generateJson({
        system: SEARCH_SYSTEM_PROMPT,
        user: buildSearchUserPrompt(params.q, hits),
        schema: SEARCH_SCHEMA,
        validate: (value) => validateSearchAnswer(value, hits.length),
        onExchange: (exchange) => span.update(generationAttributes(exchange)),
      });
      span.update({
        metadata: {
          citedTitles: result.movieIndexes.map((i) => hits[i].title),
          promptVersion: SEARCH_PROMPT_VERSION,
        },
      });
      return result;
    });
    answer = output.answer;
    citedIds = output.movieIndexes.map((i) => String(hits[i]._id));
  }

  return {
    query: params.q,
    answer,
    citedIds,
    results: hits.map((hit) => ({
      _id: String(hit._id),
      title: hit.title,
      year: hit.year,
      director: hit.director,
      genre: hit.genre,
      description: hit.description,
      score: round(hit.score),
      cited: citedIds.includes(String(hit._id)),
    })),
    model: params.answer && hits.length > 0 ? config.ollamaModel : null,
    embedModel: config.ollamaEmbedModel,
  };
};

const NS_PER_MS = 1_000_000;

/** What Langfuse shows for the LLM call: the messages as sent, the raw reply, tokens, timings. */
const generationAttributes = ({ request, content, stats }: LlmExchange): LangfuseGenerationAttributes => {
  let parsed: unknown = null;
  try {
    parsed = content === null ? null : JSON.parse(content);
  } catch {
    // Invalid JSON: the raw content below shows what came back.
  }
  const usageDetails: Record<string, number> = {};
  if (stats.prompt_eval_count !== undefined) usageDetails.input = stats.prompt_eval_count;
  if (stats.eval_count !== undefined) usageDetails.output = stats.eval_count;
  const ms = (ns?: number) => (ns === undefined ? undefined : Math.round(ns / NS_PER_MS));
  return {
    model: request.model,
    modelParameters: request.options,
    input: request.messages,
    output: { content, parsed },
    usageDetails,
    metadata: {
      schema: request.format,
      totalMs: ms(stats.total_duration),
      loadMs: ms(stats.load_duration),
      promptEvalMs: ms(stats.prompt_eval_duration),
      evalMs: ms(stats.eval_duration),
    },
  };
};
