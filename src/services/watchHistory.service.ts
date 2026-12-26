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

// A movie's rating, 1-5: 4-5 = liked, 3 = neutral, 1-2 = disliked.
const LIKED_FROM = 4;
const DISLIKED_TO = 2;
// A genre's average rating.
const GENRE_LIKED_FROM = 3.5;
const GENRE_DISLIKED_BELOW = 2.5;

const MAX_LISTED_MOVIES = 8;
const MAX_LISTED_DIRECTORS = 5;

export const opinionOf = (rating: number | null | undefined): Opinion => {
  if (rating == null) return "unrated";
  if (rating >= LIKED_FROM) return "liked";
  if (rating <= DISLIKED_TO) return "disliked";
  return "neutral";
};

// ---------- the history ----------

type PopulatedMovie = Pick<IMovie, "title" | "year" | "director" | "genre"> & { _id: Types.ObjectId };
type PopulatedReview = { movie: PopulatedMovie | null; rating: number; text: string; createdAt: Date };
const MOVIE_FIELDS = "title year director genre";

/** Everything the user has seen, most recent first. A diary entry wins over a review. */
export const getWatchHistory = async (userId: string): Promise<HistoryItem[]> => {
  const user = new mongoose.Types.ObjectId(userId);
  const [entries, reviews] = await Promise.all([
    WatchEntry.find({ user }).populate<{ movie: PopulatedMovie | null }>("movie", MOVIE_FIELDS).lean(),
    Review.find({ author: user }).populate("movie", MOVIE_FIELDS).lean<PopulatedReview[]>(),
  ]);

  // One item per movie. `movie` is null when the movie was deleted: skip those.
  const itemByMovie = new Map<string, HistoryItem>();
  for (const { movie, watchedAt, rating, note } of entries) {
    if (!movie) continue;
    itemByMovie.set(String(movie._id), toItem({ movie, watchedAt, rating, note, source: "diary" }));
  }
  for (const { movie, createdAt, rating, text } of reviews) {
    if (!movie || itemByMovie.has(String(movie._id))) continue;
    itemByMovie.set(String(movie._id), toItem({ movie, watchedAt: createdAt, rating, note: text, source: "review" }));
  }
  return [...itemByMovie.values()].sort((a, b) => b.watchedAt.getTime() - a.watchedAt.getTime());
};

const toItem = (seen: {
  movie: PopulatedMovie;
  watchedAt: Date;
  rating?: number;
  note?: string;
  source: HistoryItem["source"];
}): HistoryItem => {
  const { _id, title, year, director, genre } = seen.movie;
  return {
    movie: { _id: String(_id), title, year, director, genre },
    watchedAt: seen.watchedAt,
    rating: seen.rating ?? null,
    opinion: opinionOf(seen.rating),
    note: seen.note || null,
    source: seen.source,
  };
};

// ---------- the taste profile ----------

/** What the user likes and dislikes, from their ratings. */
export const buildTasteProfile = (items: HistoryItem[]): TasteProfile => {
  const ratings = ratingsOf(items);
  const genres = groupBy(items, "genre").filter(isRated);
  const directors = groupBy(items, "director").filter(isRated);

  return {
    watched: items.length,
    rated: ratings.length,
    averageRating: average(ratings),
    // Strongest preference first.
    likedGenres: genres
      .filter((genre) => genre.averageRating >= GENRE_LIKED_FROM)
      .sort((a, b) => strength(b) - strength(a)),
    // Strongest dislike first.
    dislikedGenres: genres
      .filter((genre) => genre.averageRating < GENRE_DISLIKED_BELOW)
      .sort((a, b) => strength(a) - strength(b)),
    // Most watched first, then the strongest preference.
    likedDirectors: directors
      .filter((director) => director.averageRating >= LIKED_FROM)
      .sort((a, b) => b.watched - a.watched || strength(b) - strength(a))
      .slice(0, MAX_LISTED_DIRECTORS),
    likedMovies: listMovies(items, "liked", (a, b) => b - a), // best rated first
    dislikedMovies: listMovies(items, "disliked", (a, b) => a - b), // worst rated first
  };
};

type RatedGroup = TasteGroup & { averageRating: number };
const isRated = (group: TasteGroup): group is RatedGroup => group.averageRating !== null;

/**
 * How sure we are that the user likes the group: its average, pulled towards a neutral 3 when few
 * movies were seen (as if two more movies were rated 3). So one 5-star musical doesn't outrank
 * eight sci-fi movies averaging 4.5.
 */
const strength = ({ averageRating, watched }: RatedGroup): number => (averageRating * watched + 3 * 2) / (watched + 2);

/** Groups the seen movies by genre or director, with each group's size and average rating. */
const groupBy = (items: HistoryItem[], field: "genre" | "director"): TasteGroup[] => {
  const groups = new Map<string, HistoryItem[]>();
  for (const item of items) {
    const name = item.movie[field];
    if (!name) continue;
    const group = groups.get(name) ?? [];
    group.push(item);
    groups.set(name, group);
  }
  return [...groups].map(([name, group]) => ({ name, watched: group.length, averageRating: average(ratingsOf(group)) }));
};

/** The titles of the movies with this opinion, in the given order of their ratings. */
const listMovies = (items: HistoryItem[], opinion: Opinion, byRating: (a: number, b: number) => number): string[] =>
  items
    .filter((item) => item.opinion === opinion)
    .sort((a, b) => byRating(a.rating!, b.rating!))
    .slice(0, MAX_LISTED_MOVIES)
    .map(({ movie }) => (movie.year ? `${movie.title} (${movie.year})` : movie.title));

const ratingsOf = (items: HistoryItem[]): number[] => items.map((item) => item.rating).filter((rating) => rating !== null);

/** Rounded to one decimal; null when there are no ratings. */
const average = (ratings: number[]): number | null => {
  if (ratings.length === 0) return null;
  const sum = ratings.reduce((total, rating) => total + rating, 0);
  return Math.round((sum / ratings.length) * 10) / 10;
};
