import Movie from "../models/movie.model";
import { isSearchNotEnabledError } from "./errors";

/**
 * Atlas Search (full-text, BM25) index for the hybrid search (services/hybridSearch.service.ts).
 * It lives next to the vector index on the same collection and is served by the same mongot.
 *
 * Two custom analyzers, both dropping STOP_WORDS (Lucene's built-in English list is short and
 * keeps "how", "do", "I", so "how do I bake bread" matched half the catalog):
 * - names (title, director, cast): exact words, no stemming, so "Pacino" matches only "Pacino";
 * - prose (description, plot): English stemming too, so "robbers" matches "robbery".
 * year/genre are indexed for the filters.
 * A changed definition is applied by the startup check or `npm run search:index` (in-place update).
 */
export const MOVIE_TEXT_INDEX = "movie_text_index";

// Common English words plus words every movie query contains ("movie", "film", "story"...).
export const STOP_WORDS = [
  ...["a", "about", "after", "all", "an", "and", "any", "are", "as", "at", "be", "been", "but", "by", "can"],
  ...["could", "did", "do", "does", "for", "from", "get", "gets", "had", "has", "have", "he", "her", "him"],
  ...["his", "how", "i", "if", "in", "into", "is", "it", "its", "me", "my", "no", "not", "of", "on", "one"],
  ...["or", "she", "so", "some", "such", "that", "the", "their", "them", "then", "there", "these", "they"],
  ...["this", "to", "up", "was", "we", "were", "what", "when", "where", "which", "who", "whose", "why"],
  ...["will", "with", "would", "you", "your", "want", "like", "find", "show", "recommend", "something"],
  ...["movie", "movies", "film", "films", "story", "stories"],
];

const NAMES_ANALYZER = "movieNames";
const PROSE_ANALYZER = "movieProse";
const NAME = { type: "string", analyzer: NAMES_ANALYZER };
const PROSE = { type: "string", analyzer: PROSE_ANALYZER };

const baseFilters = [{ type: "lowercase" }, { type: "icuFolding" }, { type: "stopword", tokens: STOP_WORDS }];

export const movieTextIndexDefinition = () => ({
  analyzers: [
    { name: NAMES_ANALYZER, tokenizer: { type: "standard" }, tokenFilters: baseFilters },
    {
      name: PROSE_ANALYZER,
      tokenizer: { type: "standard" },
      tokenFilters: [...baseFilters, { type: "snowballStemming", stemmerName: "english" }],
    },
  ],
  mappings: {
    dynamic: false,
    fields: {
      title: NAME,
      director: NAME,
      cast: { type: "document", fields: { actor: NAME, role: NAME } },
      description: PROSE,
      plot: PROSE,
      // token: exact-match filter (equals); string: also searchable as a word.
      genre: [{ type: "token" }, NAME],
      year: { type: "number" },
    },
  },
});

export type TextIndexStatus =
  | { state: "unsupported"; message: string }
  | { state: "created" }
  | { state: "updated" }
  | { state: "exists"; status: string; queryable: boolean };

/**
 * True when every value of `wanted` appears in `stored`. Atlas stores a normalized definition
 * (adds defaults such as `norms`, may reorder arrays), so plain equality would always differ.
 */
export const containedIn = (wanted: unknown, stored: unknown): boolean => {
  if (Array.isArray(wanted)) {
    return (
      Array.isArray(stored) &&
      stored.length === wanted.length &&
      wanted.every((w) => stored.some((st) => containedIn(w, st)))
    );
  }
  if (wanted !== null && typeof wanted === "object") {
    if (stored === null || typeof stored !== "object") return false;
    return Object.entries(wanted).every(([key, value]) => containedIn(value, (stored as Record<string, unknown>)[key]));
  }
  return wanted === stored;
};

/** Creates the text index if it doesn't exist and reports its state (builds are asynchronous). */
export const ensureMovieTextIndex = async (): Promise<TextIndexStatus> => {
  let indexes: {
    name: string;
    status?: string;
    queryable?: boolean;
    latestDefinition?: { analyzers?: unknown; mappings?: unknown };
  }[];
  try {
    indexes = (await Movie.collection.listSearchIndexes(MOVIE_TEXT_INDEX).toArray()) as typeof indexes;
  } catch (err) {
    if (isSearchNotEnabledError(err)) return { state: "unsupported", message: (err as Error).message };
    throw err;
  }
  const existing = indexes.find((i) => i.name === MOVIE_TEXT_INDEX);
  if (!existing) {
    await Movie.collection.createSearchIndex({
      name: MOVIE_TEXT_INDEX,
      type: "search",
      definition: movieTextIndexDefinition(),
    });
    return { state: "created" };
  }
  // Definition changed in code (analyzers, fields): update in place; it rebuilds in the background.
  const wanted = movieTextIndexDefinition();
  if (!containedIn(wanted, existing.latestDefinition)) {
    await Movie.collection.updateSearchIndex(MOVIE_TEXT_INDEX, wanted);
    return { state: "updated" };
  }
  return { state: "exists", status: existing.status ?? "UNKNOWN", queryable: existing.queryable ?? false };
};

/** Startup hook: never throws, only logs (the API works without it; hybrid search returns 503). */
export const logMovieTextIndex = async (): Promise<void> => {
  try {
    const result = await ensureMovieTextIndex();
    if (result.state === "unsupported") return; // already reported by the vector index check
    if (result.state === "created") console.log(`Created text index "${MOVIE_TEXT_INDEX}" (building)`);
    else if (result.state === "updated") console.log(`Updated text index "${MOVIE_TEXT_INDEX}" (rebuilding)`);
    else console.log(`Text index "${MOVIE_TEXT_INDEX}": ${result.status}`);
  } catch (err) {
    console.warn(`Could not check the text index: ${(err as Error).message}`);
  }
};
