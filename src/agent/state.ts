import { RRF_K } from "../search/rankFusion";
import type { HistoryItem, TasteProfile } from "../services/watchHistory.service";
import type { AgentMovie } from "./types";

export interface MovieFilter {
  genre?: string;
  year_min?: number;
  year_max?: number;
  min_rating?: number;
  // Offered to the model only in the movie night (lecture 8).
  max_minutes?: number;
}

export interface ReviewNote {
  focus: string | null;
  summary: string;
  matchesFocus?: "yes" | "partly" | "no" | "unknown";
}

/** Why a movie doesn't pass the filter, or null when it does. An unknown year or rating never passes. */
export const filterMismatch = (movie: AgentMovie, filter: MovieFilter): string | null => {
  const { genre, year, averageRating, runtime } = movie;
  if (filter.genre && genre !== filter.genre) {
    return `genre is ${genre ?? "unknown"}, not ${filter.genre}`;
  }
  if (filter.year_min !== undefined && (year === undefined || year < filter.year_min)) {
    return `year ${year ?? "unknown"} is before ${filter.year_min}`;
  }
  if (filter.year_max !== undefined && (year === undefined || year > filter.year_max)) {
    return `year ${year ?? "unknown"} is after ${filter.year_max}`;
  }
  if (filter.min_rating !== undefined && (averageRating === null || averageRating < filter.min_rating)) {
    return `rating ${averageRating ?? "unknown"} is under ${filter.min_rating}`;
  }
  if (filter.max_minutes !== undefined && (runtime === undefined || runtime > filter.max_minutes)) {
    return `length ${runtime ?? "unknown"} is over ${filter.max_minutes} minutes`;
  }
  return null;
};

/**
 * The agent's structured state (as opposed to the message history, which is text for the model).
 * The tools fill it; the code relies on it: candidates and rejected movies are derived from what
 * was found, what the user has seen and the last filter, so they can't get out of step.
 */
export class TonightState {
  /** Every movie the tools found, by id. */
  readonly found = new Map<string, AgentMovie>();
  /** What the reviews said about the movies that were checked, by movie id. */
  readonly reviews = new Map<string, ReviewNote>();
  /** From get_watch_history; null until it was called. */
  history: HistoryItem[] | null = null;
  taste: TasteProfile | null = null;
  /** The last filter that was applied. */
  filter: MovieFilter = {};
  private readonly scores = new Map<string, number>();

  /**
   * Adds one ranked result list. Lists of several searches are merged with Reciprocal Rank Fusion
   * (as in the hybrid search), so the best hits of every search come first.
   */
  addFound(movies: AgentMovie[]): void {
    movies.forEach((movie, index) => {
      const id = String(movie._id);
      const rank = index + 1;
      if (!this.found.has(id)) this.found.set(id, movie);
      this.scores.set(id, this.scoreOf(movie) + 1 / (RRF_K + rank));
    });
  }

  hasSeen(movie: AgentMovie): boolean {
    if (this.history === null) return false;
    return this.history.some((item) => item.movie._id === String(movie._id));
  }

  /** Movies that can be recommended as far as the agent knows, best ranked first. */
  candidates(): AgentMovie[] {
    return [...this.found.values()]
      .filter((movie) => this.whyRejected(movie) === null)
      .sort((a, b) => this.scoreOf(b) - this.scoreOf(a));
  }

  rejected(): { title: string; reason: string }[] {
    const rejected: { title: string; reason: string }[] = [];
    for (const movie of this.found.values()) {
      const reason = this.whyRejected(movie);
      if (reason) rejected.push({ title: movie.title, reason });
    }
    return rejected;
  }

  private scoreOf(movie: AgentMovie): number {
    return this.scores.get(String(movie._id)) ?? 0;
  }

  private whyRejected(movie: AgentMovie): string | null {
    if (this.hasSeen(movie)) return "already seen";
    const note = this.reviews.get(String(movie._id));
    if (note?.matchesFocus === "no") return `reviews say it isn't "${note.focus}"`;
    return filterMismatch(movie, this.filter);
  }
}
