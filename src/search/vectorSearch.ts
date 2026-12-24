import type { PipelineStage, Types } from "mongoose";
import Movie from "../models/movie.model";
import { SEARCH_SETUP_HINT, SearchUnavailableError, isSearchNotEnabledError } from "./errors";
import { MOVIE_VECTOR_INDEX } from "./vectorIndex";

export interface VectorSearchOptions {
  limit: number;
  year?: number;
  genre?: string;
}

export interface VectorSearchHit {
  _id: Types.ObjectId;
  title: string;
  year?: number;
  director?: string;
  genre?: string;
  description?: string;
  plot?: string;
  cast?: { actor: string; role?: string }[];
  score: number;
}

// How many nearest-neighbour candidates to consider per returned result (accuracy vs speed).
const CANDIDATES_PER_RESULT = 20;

/** The aggregation pipeline for a vector search (exported so tracing records exactly what ran). */
export const buildVectorSearchPipeline = (
  vector: number[],
  { limit, year, genre }: VectorSearchOptions
): PipelineStage[] => {
  const filter: Record<string, unknown> = {};
  if (year !== undefined) filter.year = { $eq: year };
  if (genre !== undefined) filter.genre = { $eq: genre };

  return [
    {
      $vectorSearch: {
        index: MOVIE_VECTOR_INDEX,
        path: "embedding",
        queryVector: vector,
        numCandidates: limit * CANDIDATES_PER_RESULT,
        limit,
        ...(Object.keys(filter).length ? { filter } : {}),
      },
    },
    {
      $project: {
        title: 1,
        year: 1,
        director: 1,
        genre: 1,
        description: 1,
        plot: 1,
        cast: 1,
        score: { $meta: "vectorSearchScore" },
      },
    },
  ];
};

/** Nearest movies to `vector` via the Atlas/mongot `$vectorSearch` stage, best first. */
export const vectorSearchMovies = async (
  vector: number[],
  options: VectorSearchOptions
): Promise<VectorSearchHit[]> => {
  try {
    return await Movie.aggregate<VectorSearchHit>(buildVectorSearchPipeline(vector, options));
  } catch (err) {
    if (isSearchNotEnabledError(err)) throw new SearchUnavailableError(SEARCH_SETUP_HINT);
    throw err;
  }
};
