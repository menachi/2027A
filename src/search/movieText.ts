import crypto from "crypto";
import type { IMovie } from "../models/movie.model";

// Bump when the embedded text changes: it is part of the hash, so every movie re-embeds.
export const EMBED_TEXT_VERSION = "1";

export const MAX_EMBED_CAST = 15;

// nomic-embed-text is trained with task prefixes: documents and queries must use different ones.
const DOCUMENT_PREFIX = "search_document: ";
const QUERY_PREFIX = "search_query: ";

export type EmbeddableMovie = Pick<
  IMovie,
  "title" | "year" | "director" | "genre" | "description" | "plot" | "cast"
>;

/** The text that represents a movie in the vector index. */
export const buildMovieEmbeddingText = (movie: EmbeddableMovie): string => {
  const lines = [movie.year ? `${movie.title} (${movie.year})` : movie.title];
  if (movie.director) lines.push(`Directed by ${movie.director}.`);
  if (movie.genre) lines.push(`Genre: ${movie.genre}.`);
  if (movie.description) lines.push(movie.description);
  if (movie.plot) lines.push(movie.plot);
  if (movie.cast?.length) {
    const cast = movie.cast
      .slice(0, MAX_EMBED_CAST)
      .map((c) => (c.role ? `${c.actor} as ${c.role}` : c.actor));
    lines.push(`Cast: ${cast.join(", ")}.`);
  }
  return DOCUMENT_PREFIX + lines.join("\n");
};

export const buildQueryEmbeddingText = (query: string): string => QUERY_PREFIX + query.trim();

/** Changes when the movie's text, the text format or the embedding model changes. */
export const computeEmbeddingHash = (text: string, model: string): string =>
  crypto.createHash("sha256").update([EMBED_TEXT_VERSION, model, text].join("\n")).digest("hex");
