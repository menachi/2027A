import type { Request, Response } from "express";
import mongoose from "mongoose";
import Movie, { type IMovie } from "../models/movie.model";
import Invite from "../models/invite.model";
import Review from "../models/review.model";
import ReviewSummary from "../models/reviewSummary.model";
import WatchEntry from "../models/watchEntry.model";
import { syncMovieEmbedding } from "../services/movieEmbedding.service";

type IdParams = { id: string };

const notFound = (res: Response) => res.status(404).json({ error: "Movie not found" });

// Only these fields can be set from a request body (no _id, timestamps, etc.).
const pickMovieFields = (body: Partial<IMovie> = {}): Partial<IMovie> => {
  const { title, year, director, genre, runtime, description, plot, cast } = body;
  return { title, year, director, genre, runtime, description, plot, cast };
};

export const getAllMovies = async (req: Request, res: Response) => {
  const { year } = req.query;
  const filter: Partial<Pick<IMovie, "year">> = {};
  if (year !== undefined) {
    const yearNum = Number(year);
    if (Number.isNaN(yearNum)) {
      return res.status(400).json({ error: "year must be a number" });
    }
    filter.year = yearNum;
  }
  const movies = await Movie.find(filter);
  res.json(movies);
};

export const getMovieById = async (req: Request<IdParams>, res: Response) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return notFound(res);
  const movie = await Movie.findById(id);
  if (!movie) return notFound(res);
  res.json(movie);
};

export const createMovie = async (req: Request, res: Response) => {
  const movie = await Movie.create(pickMovieFields(req.body));
  // Fire-and-forget (never throws): search must not make movie writes depend on Ollama.
  void syncMovieEmbedding(movie._id);
  res.status(201).json(movie);
};

export const updateMovie = async (req: Request<IdParams>, res: Response) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return notFound(res);
  // Full replacement of the movie fields: set what was sent, unset what was omitted
  // (an update instead of a replace keeps createdAt intact).
  const $set: Partial<IMovie> = {};
  // embeddingHash is always cleared, so a failed re-embed is retried by embedMissingMovies.
  const $unset: Partial<Record<keyof IMovie, "">> = { embeddingHash: "" };
  for (const [key, value] of Object.entries(pickMovieFields(req.body)) as [
    keyof IMovie,
    IMovie[keyof IMovie],
  ][]) {
    if (value === undefined) $unset[key] = "";
    else ($set as Record<keyof IMovie, unknown>)[key] = value;
  }
  const movie = await Movie.findByIdAndUpdate(
    id,
    { $set, $unset },
    { returnDocument: "after", runValidators: true }
  );
  if (!movie) return notFound(res);
  void syncMovieEmbedding(movie._id);
  res.json(movie);
};

export const deleteMovie = async (req: Request<IdParams>, res: Response) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return notFound(res);
  const movie = await Movie.findByIdAndDelete(id);
  if (!movie) return notFound(res);
  // Cascade (not transactional): the movie's reviews, cached summaries, diary entries and invites go with it.
  await Promise.all([
    Review.deleteMany({ movie: movie._id }),
    ReviewSummary.deleteMany({ movie: movie._id }),
    WatchEntry.deleteMany({ movie: movie._id }),
    Invite.deleteMany({ movie: movie._id }),
  ]);
  res.status(204).send();
};
