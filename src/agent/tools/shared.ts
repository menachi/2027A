/** What the four tools have in common: their types, argument checks and how movies are loaded. */
import type { Types } from "mongoose";
import type { LlmExchange } from "../../llm/ollama.client";
import Review from "../../models/review.model";
import type { TonightState } from "../state";
import type { AgentMovie } from "../types";

/** Bad arguments. The message goes to the model, so it says how to fix the call. */
export class ToolInputError extends Error {}

/**
 * What a tool gets besides the model's arguments. The user's id is here and never an argument: it
 * comes from the access token, so the model can't ask for somebody else's history.
 */
export interface ToolContext {
  userId: string;
  state: TonightState;
  // LLM calls made inside a tool (summarize_reviews) report here: tokens and trace.
  onExchange?: (exchange: LlmExchange) => void;
}

export interface ToolResult {
  // What the model reads.
  output: Record<string, unknown>;
  // One line for people (trajectory, UI).
  summary: string;
}

export type ToolArgs = Record<string, unknown>;
export type Tool = (args: ToolArgs, context: ToolContext) => Promise<ToolResult>;

// How many movies search_movies returns to the model.
export const DEFAULT_K = 10;
export const MAX_K = 15;

// ---------- argument checks ----------

export const requiredText = (value: unknown, name: string, example: string): string => {
  if (typeof value !== "string" || !value.trim()) {
    throw new ToolInputError(`${name} must be a plain non-empty string, for example "${example}".`);
  }
  return value.trim().slice(0, 300);
};

/** Models often send "" / null / 0 for "not set", and numbers as strings. */
export const optionalNumber = (value: unknown, name: string, min: number, max: number): number | undefined => {
  if (value === undefined || value === null || value === "" || value === 0) return undefined;
  const number = Number(value);
  if (!Number.isFinite(number) || number < min || number > max) {
    throw new ToolInputError(`${name} must be a number from ${min} to ${max}. Leave it out if it isn't needed.`);
  }
  return number;
};

// ---------- movies ----------

/** The movie fields the tools load from the catalog. */
export const CATALOG_FIELDS = "title year director genre runtime description";

/** Adds each movie's average rating, computed from its reviews (null without reviews). */
export const withRatings = async (movies: Omit<AgentMovie, "averageRating">[]): Promise<AgentMovie[]> => {
  const averages = await Review.aggregate<{ _id: Types.ObjectId; avg: number }>([
    { $match: { movie: { $in: movies.map((movie) => movie._id) } } },
    { $group: { _id: "$movie", avg: { $avg: "$rating" } } },
  ]);
  const ratingById = new Map(averages.map(({ _id, avg }) => [String(_id), Math.round(avg * 10) / 10]));

  return movies.map(({ _id, title, year, director, genre, runtime, description }) => ({
    _id,
    title,
    year,
    director,
    genre,
    runtime,
    description,
    averageRating: ratingById.get(String(_id)) ?? null,
  }));
};

/** A movie as the model reads it in a tool result. */
export const brief = (movie: AgentMovie) => ({
  title: movie.title,
  year: movie.year,
  genre: movie.genre,
  rating: movie.averageRating,
  plot: movie.description,
});

export const titleWithYear = ({ title, year }: { title: string; year?: number }) => (year ? `${title} (${year})` : title);
