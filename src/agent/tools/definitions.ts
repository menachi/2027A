/** What the model reads about the tools: names, descriptions (these are prompts!) and arguments. */
import type { ToolSpec } from "../../llm/ollama.client";
import Movie from "../../models/movie.model";
import { TOOL_NAMES, type ToolName } from "../types";
import { DEFAULT_K, MAX_K } from "./shared";

export const TOOL_INFO: Record<ToolName, { description: string; builtOn: string }> = {
  search_movies: {
    description:
      "Search the catalog by plot, theme, mood or similarity to another movie, in plain words. " +
      "Use it to find candidates. It does not understand years or ratings: use filter_movies for those.",
    builtOn: "Hybrid search (lectures 5-6)",
  },
  filter_movies: {
    description:
      "Keep only movies with an exact genre, release years or minimum average rating. " +
      "It narrows the movies found so far; if too few unseen ones match, it adds matches from the whole catalog.",
    builtOn: "Movie metadata and review ratings",
  },
  summarize_reviews: {
    description:
      "Summarize what viewers wrote about ONE movie, optionally on a focus such as 'light' or 'pacing'. " +
      "Use it to check that a candidate has the mood the user wants: a movie whose reviews say 'no' is dropped.",
    builtOn: "LLM review summary (lecture 3)",
  },
  get_watch_history: {
    description:
      "Get the movies this user has already seen, whether they liked them, and their taste profile. " +
      "Always use it before recommending: never recommend a movie the user has seen.",
    builtOn: "The user's viewing diary and reviews (new)",
  },
};

/** The genres in the catalog, sorted. */
export const listGenres = async (): Promise<string[]> =>
  (await Movie.distinct("genre")).filter((g): g is string => Boolean(g)).sort();

/** JSON schemas of the tools' arguments. The genre enum comes from the catalog. */
export const toolParameters = (genres: string[]): Record<ToolName, { properties: Record<string, object>; required: string[] }> => ({
  search_movies: {
    properties: {
      query: { type: "string", description: "What to look for, as one plain sentence" },
      k: { type: "integer", description: `How many movies to return (1-${MAX_K}, default ${DEFAULT_K})` },
    },
    required: ["query"],
  },
  filter_movies: {
    properties: {
      genre: { type: "string", ...(genres.length ? { enum: genres } : {}), description: "Exact genre. Only if the user named one" },
      year_min: { type: "integer", description: "Earliest release year" },
      year_max: { type: "integer", description: "Latest release year" },
      min_rating: { type: "number", description: "Minimum average rating, 1-5" },
    },
    required: [],
  },
  summarize_reviews: {
    properties: {
      movie: { type: "string", description: "Title of one movie, as returned by the other tools" },
      focus: { type: "string", description: "Optional: a quality the user WANTS, in 1-3 words" },
    },
    required: ["movie"],
  },
  get_watch_history: { properties: {}, required: [] },
});

export const toolSpecs = (genres: string[]): ToolSpec[] => {
  const parameters = toolParameters(genres);
  return TOOL_NAMES.map((name) => ({
    type: "function",
    function: { name, description: TOOL_INFO[name].description, parameters: { type: "object", ...parameters[name] } },
  }));
};
