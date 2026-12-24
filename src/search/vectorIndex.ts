import config from "../config";
import Movie from "../models/movie.model";
import { isSearchNotEnabledError } from "./errors";

export const MOVIE_VECTOR_INDEX = "movie_embedding_index";

export const movieVectorIndexDefinition = () => ({
  fields: [
    {
      type: "vector",
      path: "embedding",
      numDimensions: config.embedDimensions,
      similarity: "cosine",
    },
    // Fields that $vectorSearch can pre-filter on.
    { type: "filter", path: "year" },
    { type: "filter", path: "genre" },
  ],
});

export type VectorIndexStatus =
  | { state: "unsupported"; message: string }
  | { state: "created" }
  | { state: "exists"; status: string; queryable: boolean; numDimensions?: number };

interface SearchIndexInfo {
  name: string;
  status?: string;
  queryable?: boolean;
  latestDefinition?: { fields?: { type?: string; numDimensions?: number }[] };
}

/**
 * Creates the movies vector index if it doesn't exist and reports its state. Index builds are
 * asynchronous: a new index is queryable once its status is READY.
 */
export const ensureMovieVectorIndex = async (): Promise<VectorIndexStatus> => {
  let indexes: SearchIndexInfo[];
  try {
    indexes = (await Movie.collection.listSearchIndexes(MOVIE_VECTOR_INDEX).toArray()) as SearchIndexInfo[];
  } catch (err) {
    if (isSearchNotEnabledError(err)) return { state: "unsupported", message: (err as Error).message };
    throw err;
  }

  const existing = indexes.find((i) => i.name === MOVIE_VECTOR_INDEX);
  if (!existing) {
    await Movie.collection.createSearchIndex({
      name: MOVIE_VECTOR_INDEX,
      type: "vectorSearch",
      definition: movieVectorIndexDefinition(),
    });
    return { state: "created" };
  }

  const numDimensions = existing.latestDefinition?.fields?.find((f) => f.type === "vector")?.numDimensions;
  return {
    state: "exists",
    status: existing.status ?? "UNKNOWN",
    queryable: existing.queryable ?? false,
    numDimensions,
  };
};

/** Startup hook: never throws, only logs (the API works without vector search). */
export const logMovieVectorIndex = async (): Promise<void> => {
  try {
    const result = await ensureMovieVectorIndex();
    if (result.state === "unsupported") {
      console.log("Vector search unavailable on this MongoDB (no mongot): /movies/search will return 503");
    } else if (result.state === "created") {
      console.log(`Created vector index "${MOVIE_VECTOR_INDEX}" (building)`);
    } else {
      console.log(`Vector index "${MOVIE_VECTOR_INDEX}": ${result.status}`);
      if (result.numDimensions && result.numDimensions !== config.embedDimensions) {
        console.warn(
          `Vector index has ${result.numDimensions} dimensions but EMBED_DIMENSIONS is ${config.embedDimensions}: drop the index and run npm run search:index`
        );
      }
    }
  } catch (err) {
    console.warn(`Could not check the vector index: ${(err as Error).message}`);
  }
};
