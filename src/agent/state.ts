import { RRF_K } from "../search/rankFusion";
import type { HistoryItem, TasteProfile } from "../services/watchHistory.service";
import type { AgentMovie } from "./types";

export interface MovieFilter {
  genre?: string;
  year_min?: number;
  year_max?: number;
  min_rating?: number;
}

export interface ReviewNote {
  focus: string | null;
  summary: string;
  matchesFocus?: "yes" | "partly" | "no" | "unknown";
}

/** Why a movie doesn't pass the filter, or null when it does. */
export const filterMismatch = (movie: AgentMovie, filter: MovieFilter): string | null => {
  if (filter.genre && movie.genre !== filter.genre) return `genre is ${movie.genre ?? "unknown"}, not ${filter.genre}`;
  if (filter.year_min !== undefined && !(movie.year !== undefined && movie.year >= filter.year_min)) {
    return `year ${movie.year ?? "unknown"} is before ${filter.year_min}`;
  }
  if (filter.year_max !== undefined && !(movie.year !== undefined && movie.year <= filter.year_max)) {
    return `year ${movie.year ?? "unknown"} is after ${filter.year_max}`;
  }
  if (filter.min_rating !== undefined && !(movie.averageRating !== null && movie.averageRating >= filter.min_rating)) {
    return `rating ${movie.averageRating ?? "unknown"} is under ${filter.min_rating}`;
  }
  return null;
};

/**
 * The agent's structured state (as opposed to the message history, which is text for the model).
 * The tools fill it; the code relies on it: candidates and rejected movies are derived from what
 * was found, what the user has seen and the last filter, so they can't get out of step.
 */
export class TonightState {
  readonly found = new Map<string, AgentMovie>();
  private readonly scores = new Map<string, number>();
  readonly reviews = new Map<string, ReviewNote>();
  // From get_watch_history; null until it was called.
  history: HistoryItem[] | null = null;
  taste: TasteProfile | null = null;
  filter: MovieFilter = {};

  /**
   * Adds one ranked result list. Lists of several searches are merged with Reciprocal Rank Fusion
   * (as in the hybrid search), so the best hits of every search come first.
   */
  addFound(movies: AgentMovie[]): void {
    movies.forEach((movie, i) => {
      const id = String(movie._id);
      if (!this.found.has(id)) this.found.set(id, movie);
      this.scores.set(id, (this.scores.get(id) ?? 0) + 1 / (RRF_K + i + 1));
    });
  }

  hasSeen(movie: AgentMovie): boolean {
    return this.history?.some((item) => item.movie._id === String(movie._id)) ?? false;
  }

  /** Movies that can be recommended as far as the agent knows, best ranked first. */
  candidates(): AgentMovie[] {
    const score = (m: AgentMovie) => this.scores.get(String(m._id)) ?? 0;
    return [...this.found.values()].filter((m) => this.rejection(m) === null).sort((a, b) => score(b) - score(a));
  }

  rejected(): { title: string; reason: string }[] {
    return [...this.found.values()].flatMap((m) => {
      const reason = this.rejection(m);
      return reason ? [{ title: m.title, reason }] : [];
    });
  }

  private rejection(movie: AgentMovie): string | null {
    if (this.hasSeen(movie)) return "already seen";
    const note = this.reviews.get(String(movie._id));
    if (note?.matchesFocus === "no") return `reviews say it isn't "${note.focus}"`;
    return filterMismatch(movie, this.filter);
  }
}
