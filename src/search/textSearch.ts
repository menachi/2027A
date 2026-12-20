import type { PipelineStage } from "mongoose";
import Movie from "../models/movie.model";
import { SEARCH_SETUP_HINT, SearchUnavailableError, isSearchNotEnabledError } from "./errors";
import { MOVIE_TEXT_INDEX } from "./textIndex";
import type { VectorSearchHit, VectorSearchOptions } from "./vectorSearch";

export type TextSearchOptions = VectorSearchOptions;
// Same shape as a vector hit; `score` is the BM25 searchScore (unbounded, not 0..1).
export type TextSearchHit = VectorSearchHit;

// Boosts: a word in the title or a person's name says more about the movie than the same word
// somewhere in a long plot.
export const TEXT_BOOSTS = { title: 3, people: 2, prose: 1 } as const;

/** The `$search` pipeline for the keyword side of the hybrid search (exported for tracing). */
export const buildTextSearchPipeline = (query: string, { limit, year, genre }: TextSearchOptions): PipelineStage[] => {
  const filter: Record<string, unknown>[] = [];
  if (year !== undefined) filter.push({ equals: { path: "year", value: year } });
  if (genre !== undefined) filter.push({ equals: { path: "genre", value: genre } });

  return [
    {
      $search: {
        index: MOVIE_TEXT_INDEX,
        compound: {
          should: [
            { text: { query, path: "title", score: { boost: { value: TEXT_BOOSTS.title } } } },
            {
              text: { query, path: ["director", "cast.actor"], score: { boost: { value: TEXT_BOOSTS.people } } },
            },
            {
              text: {
                query,
                path: ["description", "plot", "cast.role", "genre"],
                score: { boost: { value: TEXT_BOOSTS.prose } },
              },
            },
          ],
          minimumShouldMatch: 1,
          ...(filter.length ? { filter } : {}),
        },
      },
    } as PipelineStage,
    { $limit: limit },
    {
      $project: {
        title: 1,
        year: 1,
        director: 1,
        genre: 1,
        description: 1,
        plot: 1,
        cast: 1,
        score: { $meta: "searchScore" },
      },
    },
  ];
};

/** Keyword (BM25) search via the Atlas Search `$search` stage, best first. */
export const textSearchMovies = async (query: string, options: TextSearchOptions): Promise<TextSearchHit[]> => {
  try {
    return await Movie.aggregate<TextSearchHit>(buildTextSearchPipeline(query, options));
  } catch (err) {
    if (isSearchNotEnabledError(err)) throw new SearchUnavailableError(SEARCH_SETUP_HINT);
    throw err;
  }
};
