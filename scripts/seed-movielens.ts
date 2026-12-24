/**
 * Real viewing data for the seed: about 400 more movies and 100 viewers with their ratings and
 * dates, from MovieLens 32M (F. M. Harper and J. A. Konstan, 2015, https://doi.org/10.1145/2827872),
 * with movie details from Wikipedia. How the files were built and the licenses: scripts/movielens/README.md.
 *
 * Real: the movies, and who rated what, how much (half stars rounded down) and when. Made up: the
 * viewers' names (MovieLens is anonymous) and the review texts, which are stored with `sample: true`.
 */
import fs from "fs";
import path from "path";
import type { CastMember } from "../src/models/movie.model";

interface MovieLensMovie {
  title: string;
  year: number;
  director: string;
  genre: string;
  description: string;
  plot: string;
  cast: CastMember[];
  source: string; // Wikipedia article
}

export interface Viewer {
  email: string;
  displayName: string;
  // Every rating is a diary entry, or a review when a sample text was written for it.
  entries: { title: string; year: number; rating: number; at: Date; text?: string }[];
}

const read = <T>(name: string): T =>
  JSON.parse(fs.readFileSync(path.join(__dirname, "seed-catalog", name), "utf8")) as T;

const data = read<{
  movies: MovieLensMovie[];
  index: [title: string, year: number][];
  ratings: [movie: number, rating: number, unixSeconds: number][][];
}>("movielens-data.json");
const reviews = read<{ user: number; title: string; year: number; text: string }[]>("movielens-reviews.json");

const NAMES = ["Adi", "Alma", "Amit", "Anna", "Ariel", "Aya", "Bar", "Boaz", "Clara", "Daria", "David", "Eden", "Elif", "Emil", "Farah", "Gal", "Gila", "Hugo", "Ido", "Iris", "Jana", "Karim", "Lior", "Luis", "Maria", "Matan", "Mina", "Nadav", "Nora", "Ofir", "Omer", "Paul", "Rami", "Rina", "Rotem", "Sami", "Shai", "Tal", "Vera", "Yoav"];
const INITIALS = "ABCDEFGHKLMNPRST";

export const MOVIELENS_MOVIES = data.movies;

const reviewText = new Map(reviews.map((r) => [`${r.user}|${r.title}|${r.year}`, r.text]));

export const MOVIELENS_VIEWERS: Viewer[] = data.ratings.map((ratings, i) => ({
  email: `viewer${String(i + 1).padStart(3, "0")}@example.com`,
  displayName: `${NAMES[i % NAMES.length]} ${INITIALS[(i * 7) % INITIALS.length]}.`,
  entries: ratings.map(([movie, rating, at]) => {
    const [title, year] = data.index[movie];
    return { title, year, rating, at: new Date(at * 1000), text: reviewText.get(`${i}|${title}|${year}`) };
  }),
}));
