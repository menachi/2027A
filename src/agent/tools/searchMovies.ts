/** search_movies: find candidates by theme, mood or similarity, with the hybrid search. */
import Movie from "../../models/movie.model";
import { runHybridSearch } from "../../services/hybridSearch.service";
import { filterMismatch } from "../state";
import type { AgentMovie } from "../types";
import { CATALOG_FIELDS, DEFAULT_K, MAX_K, brief, optionalNumber, requiredText, withRatings, type Tool } from "./shared";

// A search always keeps this many ranked movies in the state, so that filter_movies has enough to
// narrow down; the model only reads the first k.
const SEARCH_POOL = 30;

export const searchMovies: Tool = async (args, { state }) => {
  const query = requiredText(args.query, "query", "a light, funny story about dreams");
  const requested = optionalNumber(args.k, "k", 1, 100) ?? DEFAULT_K;
  const k = Math.min(Math.round(requested), MAX_K);

  const movies = await findInCatalog(query);
  state.addFound(movies);
  if (movies.length === 0) {
    return {
      output: { found: 0, movies: [], hint: "Nothing matched. Try a broader query with fewer details." },
      summary: "0 found",
    };
  }

  // Sort the results into three groups: seen, outside the last filter, and usable.
  const seen = movies.filter((movie) => state.hasSeen(movie));
  const unseen = movies.filter((movie) => !state.hasSeen(movie));
  const usable = unseen.filter((movie) => filterMismatch(movie, state.filter) === null);
  const outsideFilter = unseen.length - usable.length;

  const output: Record<string, unknown> = { found: movies.length, movies: usable.slice(0, k).map(brief) };
  if (seen.length > 0) output.already_seen = seen.slice(0, k).map((movie) => movie.title);
  if (outsideFilter > 0) output.outside_the_filter = outsideFilter;
  if (usable.length === 0) {
    output.hint = "Every match was already seen or is outside the filter. Search for something else or relax the filter.";
  }

  const firstTitles = movies.slice(0, 3).map((movie) => movie.title).join(", ");
  let summary = `${movies.length} found: ${firstTitles}`;
  if (movies.length > 3) summary += ", …";
  if (seen.length > 0) summary += ` (${seen.length} already seen)`;
  if (outsideFilter > 0) summary += ` (${outsideFilter} outside the filter)`;

  return { output, summary };
};

/** The search returns ids as strings; reload the movies to keep ObjectIds and rank order. */
const findInCatalog = async (query: string): Promise<AgentMovie[]> => {
  const { results } = await runHybridSearch({ q: query, limit: SEARCH_POOL, answer: false });
  const docs = await Movie.find({ _id: { $in: results.map((result) => result._id) } }).select(CATALOG_FIELDS).lean();
  const docById = new Map(docs.map((doc) => [String(doc._id), doc]));
  const ranked = results.map((result) => docById.get(result._id)).filter((doc) => doc !== undefined);
  return withRatings(ranked);
};
