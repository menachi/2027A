/**
 * Hybrid movie search: keyword (BM25, the text search service's retrieval step) + semantic
 * (embeddings, `$vectorSearch`, as in the RAG search), merged with Reciprocal Rank Fusion, then the same LLM answer step as the RAG
 * search. It is a separate service so the two approaches can be compared side by side; the RAG
 * search (movieSearch.service.ts) is unchanged.
 *
 * Why: one embedding per movie blurs a long plot into its general theme, and names ("Al Pacino",
 * "De Niro") barely move it. Keyword search is the opposite: exact words, no meaning. Fusing the
 * two ranked lists keeps movies that are strong in either and lifts the ones found by both.
 */
import type { LangfuseSpanAttributes } from "@langfuse/tracing";
import { propagateAttributes } from "@langfuse/tracing";
import config from "../config";
import { embed, generateJson } from "../llm/ollama.client";
import {
  SEARCH_PROMPT_VERSION,
  SEARCH_SCHEMA,
  SEARCH_SYSTEM_PROMPT,
  buildSearchUserPrompt,
  validateSearchAnswer,
} from "../llm/searchPrompts";
import { buildQueryEmbeddingText } from "../search/movieText";
import { RRF_K, reciprocalRankFusion } from "../search/rankFusion";
import { buildVectorSearchPipeline, vectorSearchMovies, type VectorSearchHit } from "../search/vectorSearch";
import { isTracing, traceUrl } from "../tracing";
import { embedMissingMovies } from "./movieEmbedding.service";
import type { MovieSearchParams, SearchContext } from "./movieSearch.service";
import { retrieveByText } from "./textSearch.service";
import { generationAttributes, pipelineForTrace, round, traced, vectorSummary } from "./searchTrace";

export interface HybridSearchResultItem {
  _id: string;
  title: string;
  year?: number;
  director?: string;
  genre?: string;
  description?: string;
  // Fused RRF score (only meaningful relative to the other results).
  score: number;
  cited: boolean;
  // Where the movie came from: its rank and score in each list (absent = not found by it).
  vector?: { rank: number; score: number };
  text?: { rank: number; score: number };
}

export interface HybridSearchResult {
  mode: "hybrid";
  query: string;
  answer: string | null;
  citedIds: string[];
  results: HybridSearchResultItem[];
  model: string | null;
  embedModel: string;
  fusion: {
    method: "rrf";
    k: number;
    weights: { vector: number; text: number };
    candidatesPerList: number;
    minVectorScore: number;
  };
  traceId?: string;
  traceUrl?: string;
}

// Each list contributes up to this many candidates to the fusion (more than `limit`, so a movie
// ranked low in one list can still rise when the other list ranks it high).
const CANDIDATES_PER_RESULT = 4;
const MIN_CANDIDATES = 20;
// Equal weights: neither list is trusted more. Raise one to tilt the fusion toward it.
export const HYBRID_WEIGHTS = { vector: 1, text: 1 } as const;
const MAX_CATCH_UP_EMBEDS = 20;

export const hybridSearchMovies = (
  params: MovieSearchParams,
  context: SearchContext = {}
): Promise<HybridSearchResult> =>
  propagateAttributes(
    {
      ...(context.userId ? { userId: context.userId } : {}),
      traceName: "movie-hybrid-search",
      tags: ["search", "hybrid"],
    },
    () =>
      traced("hybrid-search", "span", async (root) => {
        const { q, limit, year, genre, answer } = params;
        root.update({ input: { q, limit, year, genre, answer } });
        const result = await runHybridSearch(params);
        if (isTracing()) {
          result.traceId = root.traceId;
          result.traceUrl = traceUrl(root.traceId);
        }
        root.update({ output: result });
        return result;
      })
  );

const hitSummary = (hit: VectorSearchHit) => ({
  title: hit.title,
  year: hit.year,
  genre: hit.genre,
  score: round(hit.score),
});

/** The search itself, without its own trace: the "Tonight" agent's search_movies tool runs it inside its trace. */
export const runHybridSearch = async (params: MovieSearchParams): Promise<HybridSearchResult> => {
  const candidates = Math.max(params.limit * CANDIDATES_PER_RESULT, MIN_CANDIDATES);
  const listOptions = { limit: candidates, year: params.year, genre: params.genre };

  await traced("catch-up-embeddings", "span", async (span) => {
    span.update({ input: { limit: MAX_CATCH_UP_EMBEDS } });
    const { embedded } = await embedMissingMovies(MAX_CATCH_UP_EMBEDS);
    span.update({ output: { embedded } });
  });

  // The two retrievers are independent: run them in parallel (visible in the trace timeline).
  const semantic = async (): Promise<VectorSearchHit[]> => {
    const queryText = buildQueryEmbeddingText(params.q);
    const queryVector = await traced("query-embedding", "embedding", async (span) => {
      span.update({ input: queryText, model: config.ollamaEmbedModel } as LangfuseSpanAttributes);
      const [vector] = await embed([queryText]);
      span.update({ output: vectorSummary(vector) });
      return vector;
    });
    return traced("vector-search", "retriever", async (span) => {
      span.update({
        input: {
          pipeline: pipelineForTrace(buildVectorSearchPipeline(queryVector, listOptions)),
          minScore: config.searchMinScore,
        },
      });
      const raw = await vectorSearchMovies(queryVector, listOptions);
      // Same cut-off as the RAG search: weak semantic matches don't enter the fusion.
      const kept = raw.filter((hit) => hit.score >= config.searchMinScore);
      span.update({
        output: raw.map((hit) => ({ ...hitSummary(hit), kept: hit.score >= config.searchMinScore })),
        metadata: { retrieved: raw.length, kept: kept.length, minScore: config.searchMinScore },
      });
      return kept;
    });
  };

  // The keyword side is the text search service's retrieval step (same "text-search" observation).
  const [vectorHits, textHits] = await Promise.all([semantic(), retrieveByText(params.q, listOptions)]);

  const fused = await traced("rank-fusion", "span", async (span) => {
    span.update({
      input: {
        method: "Reciprocal Rank Fusion: score = Σ weight / (k + rank)",
        k: RRF_K,
        weights: HYBRID_WEIGHTS,
        limit: params.limit,
        vector: vectorHits.map((hit, i) => `${i + 1}. ${hit.title}`),
        text: textHits.map((hit, i) => `${i + 1}. ${hit.title}`),
      },
    });
    const all = reciprocalRankFusion<VectorSearchHit>(
      [
        { name: "vector", weight: HYBRID_WEIGHTS.vector, items: vectorHits },
        { name: "text", weight: HYBRID_WEIGHTS.text, items: textHits },
      ],
      (hit) => String(hit._id)
    );
    span.update({
      output: all.map((f, i) => ({
        title: f.item.title,
        rrf: Math.round(f.score * 100_000) / 100_000,
        vectorRank: f.ranks.vector?.rank ?? null,
        textRank: f.ranks.text?.rank ?? null,
        kept: i < params.limit,
      })),
      metadata: {
        fromVector: vectorHits.length,
        fromText: textHits.length,
        inBoth: all.filter((f) => f.ranks.vector && f.ranks.text).length,
        kept: Math.min(all.length, params.limit),
      },
    });
    return all.slice(0, params.limit);
  });

  // Original per-list scores, for the response (the fused item keeps the first list's copy).
  const vectorScore = new Map(vectorHits.map((hit) => [String(hit._id), hit.score]));
  const textScore = new Map(textHits.map((hit) => [String(hit._id), hit.score]));
  const hits = fused.map((f) => f.item);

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
    mode: "hybrid",
    query: params.q,
    answer,
    citedIds,
    results: fused.map(({ item, score, ranks }) => {
      const id = String(item._id);
      return {
        _id: id,
        title: item.title,
        year: item.year,
        director: item.director,
        genre: item.genre,
        description: item.description,
        score: Math.round(score * 100_000) / 100_000,
        cited: citedIds.includes(id),
        ...(ranks.vector ? { vector: { rank: ranks.vector.rank, score: round(vectorScore.get(id)!) } } : {}),
        ...(ranks.text ? { text: { rank: ranks.text.rank, score: round(textScore.get(id)!) } } : {}),
      };
    }),
    model: params.answer && hits.length > 0 ? config.ollamaModel : null,
    embedModel: config.ollamaEmbedModel,
    fusion: {
      method: "rrf",
      k: RRF_K,
      weights: { ...HYBRID_WEIGHTS },
      candidatesPerList: candidates,
      minVectorScore: config.searchMinScore,
    },
  };
};
