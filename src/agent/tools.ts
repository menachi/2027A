/**
 * The agent's toolbox: four read-only tools, one job each, shared by all three strategies. They
 * wrap services the project already has, return short structured results, and answer bad input
 * with a message the model can act on (ToolInputError) instead of a stack trace.
 *
 * tools/definitions.ts is what the model reads about the tools; each tool's code is in its own file
 * in tools/.
 */
import { TOOL_NAMES, type ToolName } from "./types";
import { filterMovies } from "./tools/filterMovies";
import { getWatchHistoryTool } from "./tools/getWatchHistory";
import { searchMovies } from "./tools/searchMovies";
import type { Tool } from "./tools/shared";
import { summarizeReviews } from "./tools/summarizeReviews";

export { TOOL_INFO, listGenres, toolParameters, toolSpecs } from "./tools/definitions";
export { ToolInputError, type Tool, type ToolContext, type ToolResult } from "./tools/shared";

export const TOOLS: Record<ToolName, Tool> = {
  search_movies: searchMovies,
  filter_movies: filterMovies,
  summarize_reviews: summarizeReviews,
  get_watch_history: getWatchHistoryTool,
};

export const isToolName = (name: string): name is ToolName => (TOOL_NAMES as readonly string[]).includes(name);
