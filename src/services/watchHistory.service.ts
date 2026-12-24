/**
 * The user's viewing history: the diary (WatchEntry) plus the movies they reviewed (whoever
 * reviewed a movie has seen it), and a taste profile computed from it by plain code (no LLM).
 */
import mongoose, { type Types } from "mongoose";
import type { IMovie } from "../models/movie.model";
import Review from "../models/review.model";
import WatchEntry from "../models/watchEntry.model";

export type Opinion = "liked" | "neutral" | "disliked" | "unrated";

export interface HistoryItem {
  movie: { _id: string; title: string; year?: number; director?: string; genre?: string };
  watchedAt: Date;
  rating: number | null;
  opinion: Opinion;
  note: string | null;
  // "diary": the user marked it as watched. "review": no diary entry, known from their review.
  source: "diary" | "review";
}

export interface TasteGroup {
  name: string;
  watched: number;
  // Average of the rated movies in the group; null when none is rated.
  averageRating: number | null;
}

export interface TasteProfile {
  watched: number;
  rated: number;
  averageRating: number | null;
  likedGenres: TasteGroup[];
  dislikedGenres: TasteGroup[];
  likedDirectors: TasteGroup[];
  likedMovies: string[];
  dislikedMovies: string[];
}

const LIKED_FROM = 4;
const DISLIKED_TO = 2;
const MAX_LISTED_MOVIES = 8;
const MAX_LISTED_DIRECTORS = 5;

export const opinionOf = (rating: number | null | undefined): Opinion => {
  if (rating == null) return "unrated";
  if (rating >= LIKED_FROM) return "liked";
  return rating <= DISLIKED_TO ? "disliked" : "neutral";
};

type PopulatedMovie = Pick<IMovie, "title" | "year" | "director" | "genre"> & { _id: Types.ObjectId };
const MOVIE_FIELDS = "title year director genre";

const toItem = (
  movie: PopulatedMovie,
  watchedAt: Date,
  rating: number | undefined,
  note: string | undefined,
  source: HistoryItem["source"]
): HistoryItem => ({
  movie: {
    _id: String(movie._id),
    title: movie.title,
    year: movie.year,
    director: movie.director,
    genre: movie.genre,
  },
  watchedAt,
  rating: rating ?? null,
  opinion: opinionOf(rating),
  note: note || null,
  source,
});

/** Everything the user has seen, most recent first. A diary entry wins over a review. */
export const getWatchHistory = async (userId: string): Promise<HistoryItem[]> => {
  const user = new mongoose.Types.ObjectId(userId);
  const [entries, reviews] = await Promise.all([
    WatchEntry.find({ user }).populate<{ movie: PopulatedMovie | null }>("movie", MOVIE_FIELDS).lean(),
    Review.find({ author: user })
      .populate<{ movie: PopulatedMovie | null }>("movie", MOVIE_FIELDS)
      .lean<{ movie: PopulatedMovie | null; rating: number; text: string; createdAt: Date }[]>(),
  ]);

  const items = new Map<string, HistoryItem>();
  for (const e of entries) {
    if (e.movie) items.set(String(e.movie._id), toItem(e.movie, e.watchedAt, e.rating, e.note, "diary"));
  }
  for (const r of reviews) {
    if (!r.movie || items.has(String(r.movie._id))) continue;
    items.set(String(r.movie._id), toItem(r.movie, r.createdAt, r.rating, r.text, "review"));
  }
  return [...items.values()].sort((a, b) => b.watchedAt.getTime() - a.watchedAt.getTime());
};

const round1 = (n: number) => Math.round(n * 10) / 10;
const average = (ratings: number[]) =>
  ratings.length ? round1(ratings.reduce((a, b) => a + b, 0) / ratings.length) : null;

const groupBy = (items: HistoryItem[], key: "genre" | "director"): TasteGroup[] => {
  const groups = new Map<string, HistoryItem[]>();
  for (const item of items) {
    const name = item.movie[key];
    if (name) groups.set(name, [...(groups.get(name) ?? []), item]);
  }
  return [...groups].map(([name, group]) => ({
    name,
    watched: group.length,
    averageRating: average(group.flatMap((i) => (i.rating === null ? [] : [i.rating]))),
  }));
};

const titled = (item: HistoryItem) => (item.movie.year ? `${item.movie.title} (${item.movie.year})` : item.movie.title);

/** What the user likes and dislikes, from their ratings. */
export const buildTasteProfile = (items: HistoryItem[]): TasteProfile => {
  const ratings = items.flatMap((i) => (i.rating === null ? [] : [i.rating]));
  const genres = groupBy(items, "genre");
  // Strongest preference first: the average is pulled towards a neutral 3 when few movies were
  // seen, so one 5-star musical doesn't outrank eight sci-fi movies averaging 4.5.
  const strength = (g: TasteGroup) => (g.averageRating! * g.watched + 3 * 2) / (g.watched + 2);
  const best = (a: TasteGroup, b: TasteGroup) => strength(b) - strength(a);
  const byRating = (opinion: Opinion, direction: 1 | -1) =>
    items
      .filter((i) => i.opinion === opinion)
      .sort((a, b) => direction * (a.rating! - b.rating!))
      .slice(0, MAX_LISTED_MOVIES)
      .map(titled);
  return {
    watched: items.length,
    rated: ratings.length,
    averageRating: average(ratings),
    likedGenres: genres.filter((g) => g.averageRating !== null && g.averageRating >= 3.5).sort(best),
    dislikedGenres: genres
      .filter((g) => g.averageRating !== null && g.averageRating < 2.5)
      .sort((a, b) => best(b, a)),
    likedDirectors: groupBy(items, "director")
      .filter((d) => d.averageRating !== null && d.averageRating >= LIKED_FROM)
      .sort((a, b) => b.watched - a.watched || best(a, b))
      .slice(0, MAX_LISTED_DIRECTORS),
    likedMovies: byRating("liked", -1),
    dislikedMovies: byRating("disliked", 1),
  };
};
