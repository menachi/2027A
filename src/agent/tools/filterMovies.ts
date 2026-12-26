/** filter_movies: exact limits (genre, years, rating) on what was found, and on the catalog if needed. */
import Movie from "../../models/movie.model";
import { TARGET_PICKS } from "../prompts";
import { filterMismatch, type MovieFilter, type TonightState } from "../state";
import type { AgentMovie } from "../types";
import { listGenres } from "./definitions";
import { CATALOG_FIELDS, ToolInputError, brief, optionalNumber, withRatings, type Tool, type ToolArgs } from "./shared";

const MAX_CATALOG_MATCHES = 10;

export const filterMovies: Tool = async (args, { state }) => {
  const filter = await readFilter(args);
  state.filter = filter;

  // 1. Narrow down the movies found so far.
  const foundBefore = state.found.size;
  const foundMatches = [...state.found.values()].filter((movie) => filterMismatch(movie, filter) === null);
  const seen = foundMatches.filter((movie) => state.hasSeen(movie)).length;

  // 2. Too few unseen ones: add matches from the whole catalog. A search returns only the closest
  //    movies, and a user may have seen most of those.
  const needsMore = foundMatches.length - seen < TARGET_PICKS;
  const added = needsMore ? await unseenCatalogMatches(filter, state) : [];
  state.addFound(added);

  const matched = foundMatches.length + added.length;
  const onlyFromCatalog = needsMore && foundMatches.length === 0;

  let scope = "movies found so far";
  if (onlyFromCatalog) scope = "whole catalog";
  else if (needsMore) scope = "movies found so far, then the whole catalog";

  const output: Record<string, unknown> = {
    scope,
    matched,
    movies: state.candidates().slice(0, MAX_CATALOG_MATCHES).map(brief),
  };
  if (seen > 0) output.already_seen = seen;
  if (matched === 0) output.hint = "No movie in the catalog matches. Relax a filter (years, genre or rating).";

  let summary: string;
  if (onlyFromCatalog) {
    summary = `${matched} in the whole catalog`;
    if (foundBefore > 0) summary += ` (none of the ${foundBefore} found so far matched)`;
  } else {
    summary = `${foundMatches.length} of ${foundBefore} match`;
    if (seen > 0) summary += ` (${seen} already seen)`;
    if (added.length > 0) summary += `, ${added.length} more from the whole catalog`;
  }

  return { output, summary };
};

/** Checks the model's arguments. Only the limits that were given are in the result. */
const readFilter = async (args: ToolArgs): Promise<MovieFilter> => {
  const filter: MovieFilter = {};
  if (typeof args.genre === "string" && args.genre.trim()) filter.genre = await catalogGenre(args.genre);

  const yearMin = optionalNumber(args.year_min, "year_min", 1880, 2100);
  const yearMax = optionalNumber(args.year_max, "year_max", 1880, 2100);
  const minRating = optionalNumber(args.min_rating, "min_rating", 1, 5);
  const maxMinutes = optionalNumber(args.max_minutes, "max_minutes", 1, 1000);
  if (yearMin !== undefined) filter.year_min = yearMin;
  if (yearMax !== undefined) filter.year_max = yearMax;
  if (minRating !== undefined) filter.min_rating = minRating;
  if (maxMinutes !== undefined) filter.max_minutes = maxMinutes;

  if (Object.keys(filter).length === 0) {
    throw new ToolInputError("Give at least one of genre, year_min, year_max or min_rating.");
  }
  return filter;
};

/** The genre as the catalog writes it ("comedy" -> "Comedy"). */
const catalogGenre = async (name: string): Promise<string> => {
  const genres = await listGenres();
  const genre = genres.find((g) => g.toLowerCase() === name.trim().toLowerCase());
  if (!genre) throw new ToolInputError(`There is no genre "${name}". Genres: ${genres.join(", ")}.`);
  return genre;
};

/** The best rated matches in the catalog that weren't found yet and that the user hasn't seen. */
const unseenCatalogMatches = async (filter: MovieFilter, state: TonightState): Promise<AgentMovie[]> => {
  const query = Movie.find().select(CATALOG_FIELDS);
  if (filter.genre) query.where("genre").equals(filter.genre);
  if (filter.year_min !== undefined) query.where("year").gte(filter.year_min);
  if (filter.year_max !== undefined) query.where("year").lte(filter.year_max);
  const docs = await query.lean();

  const newMovies = await withRatings(docs.filter((doc) => !state.found.has(String(doc._id))));
  return newMovies
    // The rating isn't stored on the movie, so min_rating is checked here (and max_minutes with it).
    .filter((movie) => filterMismatch(movie, filter) === null && !state.hasSeen(movie))
    .sort((a, b) => (b.averageRating ?? 0) - (a.averageRating ?? 0))
    .slice(0, MAX_CATALOG_MATCHES);
};
