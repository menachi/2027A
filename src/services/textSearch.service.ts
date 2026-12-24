/**
 * Keyword (text) movie search: Atlas Search `$search` (BM25) on titles, names and texts, then the
 * same LLM answer step as the RAG search. No embeddings at all: it finds exact words (after
 * stemming), not meanings. Kept as its own service so the demo can compare the three approaches:
 * text (this), RAG (movieSearch.service.ts, vectors) and hybrid (hybridSearch.service.ts, both).
 */
import { propagateAttributes } from "@langfuse/tracing";
import config from "../config";
import { generateJson } from "../llm/ollama.client";
import {
  SEARCH_PROMPT_VERSION,
  SEARCH_SCHEMA,
  SEARCH_SYSTEM_PROMPT,
  buildSearchUserPrompt,
  validateSearchAnswer,
} from "../llm/searchPrompts";
import {
  buildTextSearchPipeline,
  textSearchMovies,
  type TextSearchHit,
  type TextSearchOptions,
} from "../search/textSearch";
import { isTracing, traceUrl } from "../tracing";
import type { MovieSearchParams, SearchContext } from "./movieSearch.service";
import { generationAttributes, round, traced } from "./searchTrace";

export interface TextSearchResultItem {
  _id: string;
  title: string;
  year?: number;
  director?: string;
  genre?: string;
  description?: string;
  // BM25 searchScore: unbounded, only meaningful relative to the other results of this query.
  score: number;
  cited: boolean;
}

export interface TextSearchResult {
  mode: "text";
  query: string;
  answer: string | null;
  citedIds: string[];
  results: TextSearchResultItem[];
  model: string | null;
  traceId?: string;
  traceUrl?: string;
}

/**
 * The keyword retrieval step, recorded as a "text-search" retriever observation. Shared with the
 * hybrid search, which runs it next to the vector search.
 */
export const retrieveByText = (query: string, options: TextSearchOptions): Promise<TextSearchHit[]> =>
  traced("text-search", "retriever", async (span) => {
    span.update({ input: { query, pipeline: buildTextSearchPipeline(query, options) } });
    const hits = await textSearchMovies(query, options);
    span.update({
      output: hits.map((hit) => ({ title: hit.title, year: hit.year, genre: hit.genre, score: round(hit.score) })),
      metadata: { retrieved: hits.length },
    });
    return hits;
  });

export const keywordSearchMovies = (
  params: MovieSearchParams,
  context: SearchContext = {}
): Promise<TextSearchResult> =>
  propagateAttributes(
    {
      ...(context.userId ? { userId: context.userId } : {}),
      traceName: "movie-text-search",
      tags: ["search", "text"],
    },
    () =>
      traced("text-search-request", "span", async (root) => {
        const { q, limit, year, genre, answer } = params;
        root.update({ input: { q, limit, year, genre, answer } });
        const result = await runTextSearch(params);
        if (isTracing()) {
          result.traceId = root.traceId;
          result.traceUrl = traceUrl(root.traceId);
        }
        root.update({ output: result });
        return result;
      })
  );

const runTextSearch = async (params: MovieSearchParams): Promise<TextSearchResult> => {
  // Every keyword hit is kept: BM25 has no absolute relevance scale to cut on. Common words are
  // removed by the index's stop-word list (search/textIndex.ts) instead.
  const hits = await retrieveByText(params.q, { limit: params.limit, year: params.year, genre: params.genre });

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
    mode: "text",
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
  };
};
