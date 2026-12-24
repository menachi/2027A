import type { Types } from "mongoose";
import config from "../config";
import { embed } from "../llm/ollama.client";
import Movie from "../models/movie.model";
import { buildMovieEmbeddingText, computeEmbeddingHash } from "../search/movieText";

const MOVIE_TEXT_FIELDS = "title year director genre description plot cast embeddingHash";

type MovieId = Types.ObjectId | string;

export interface EmbedResult {
  embedded: number;
  skipped: number;
}

/**
 * Embeds the given movies whose text (or the model) changed since their last embedding.
 * With `force`, re-embeds them all. Batched: one Ollama call per `batchSize` movies.
 */
export const embedMovies = async (
  filter: Record<string, unknown>,
  { force = false, batchSize = 16, limit }: { force?: boolean; batchSize?: number; limit?: number } = {}
): Promise<EmbedResult> => {
  let query = Movie.find(filter).select(MOVIE_TEXT_FIELDS).sort({ _id: 1 });
  if (limit) query = query.limit(limit);
  const movies = await query.lean();

  const model = config.ollamaEmbedModel;
  const pending = movies
    .map((movie) => {
      const text = buildMovieEmbeddingText(movie);
      return { _id: movie._id, text, hash: computeEmbeddingHash(text, model), old: movie.embeddingHash };
    })
    .filter((m) => force || m.hash !== m.old);

  for (let i = 0; i < pending.length; i += batchSize) {
    const batch = pending.slice(i, i + batchSize);
    const vectors = await embed(batch.map((m) => m.text));
    await Movie.bulkWrite(
      batch.map((m, j) => ({
        updateOne: {
          filter: { _id: m._id },
          update: { $set: { embedding: vectors[j], embeddingHash: m.hash } },
        },
      }))
    );
  }
  return { embedded: pending.length, skipped: movies.length - pending.length };
};

/** Movies that were never embedded, or whose embedding was invalidated by an update. */
export const embedMissingMovies = (limit: number): Promise<EmbedResult> =>
  embedMovies({ embeddingHash: { $exists: false } }, { limit });

/**
 * Brings one movie's embedding up to date. Never throws: it runs fire-and-forget after
 * create/update, so movie CRUD keeps working while Ollama is down (the movie is picked up
 * later by embedMissingMovies or `npm run embed`).
 */
export const syncMovieEmbedding = async (id: MovieId): Promise<void> => {
  try {
    await embedMovies({ _id: id });
  } catch (err) {
    console.warn(`Could not embed movie ${String(id)}: ${(err as Error).message}`);
  }
};
