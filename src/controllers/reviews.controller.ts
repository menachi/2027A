import type { Request, Response } from "express";
import mongoose from "mongoose";
import Movie from "../models/movie.model";
import Review, { type IReview } from "../models/review.model";
import { getMovieReviewSummary } from "../services/reviewSummary.service";

type MovieParams = { movieId: string };
type ReviewParams = MovieParams & { reviewId: string };

// Only the public name is ever populated; the author's email is never exposed.
const AUTHOR_FIELDS = "displayName";
const DEFAULT_LIMIT = 20;
const MAX_LIMIT = 100;

const movieNotFound = (res: Response) => res.status(404).json({ error: "Movie not found" });
const reviewNotFound = (res: Response) => res.status(404).json({ error: "Review not found" });
const notOwner = (res: Response) =>
  res.status(403).json({ error: "You can only change your own reviews" });

const findMovie = (movieId: string) =>
  mongoose.isValidObjectId(movieId) ? Movie.findById(movieId) : null;

// A review is only found through the movie it belongs to.
const findReview = (movieId: string, reviewId: string) =>
  mongoose.isValidObjectId(movieId) && mongoose.isValidObjectId(reviewId)
    ? Review.findOne({ _id: reviewId, movie: movieId })
    : null;

const pickReviewFields = (body: Partial<IReview> = {}) => {
  const { rating, text } = body;
  return { rating, text };
};

// Positive integer from the query string, or the default; null if invalid.
const parsePositiveInt = (value: unknown, fallback: number): number | null => {
  if (value === undefined) return fallback;
  const n = Number(value);
  return Number.isInteger(n) && n >= 1 ? n : null;
};

export const listReviews = async (req: Request<MovieParams>, res: Response) => {
  const movie = await findMovie(req.params.movieId);
  if (!movie) return movieNotFound(res);

  const page = parsePositiveInt(req.query.page, 1);
  const limit = parsePositiveInt(req.query.limit, DEFAULT_LIMIT);
  if (page === null || limit === null || limit > MAX_LIMIT) {
    return res
      .status(400)
      .json({ error: `page must be >= 1 and limit must be between 1 and ${MAX_LIMIT}` });
  }

  const [items, total] = await Promise.all([
    Review.find({ movie: movie._id })
      .sort({ createdAt: -1, _id: -1 })
      .skip((page - 1) * limit)
      .limit(limit)
      .populate("author", AUTHOR_FIELDS),
    Review.countDocuments({ movie: movie._id }),
  ]);
  res.json({ items, total, page, limit });
};

export const getReview = async (req: Request<ReviewParams>, res: Response) => {
  const review = await findReview(req.params.movieId, req.params.reviewId)?.populate(
    "author",
    AUTHOR_FIELDS
  );
  if (!review) return reviewNotFound(res);
  res.json(review);
};

export const createReview = async (req: Request<MovieParams>, res: Response) => {
  const movie = await findMovie(req.params.movieId);
  if (!movie) return movieNotFound(res);
  // Duplicate (movie, author) -> 11000 -> 409 in the central error handler.
  const review = await Review.create({
    ...pickReviewFields(req.body),
    movie: movie._id,
    author: req.user!.id,
  });
  await review.populate("author", AUTHOR_FIELDS);
  res.status(201).json(review);
};

// Full replacement: rating and text are both required (same semantics as PUT /movies/:id).
export const updateReview = async (req: Request<ReviewParams>, res: Response) => {
  const review = await findReview(req.params.movieId, req.params.reviewId);
  if (!review) return reviewNotFound(res);
  if (String(review.author) !== req.user!.id) return notOwner(res);
  review.set(pickReviewFields(req.body));
  await review.save();
  await review.populate("author", AUTHOR_FIELDS);
  res.json(review);
};

export const deleteReview = async (req: Request<ReviewParams>, res: Response) => {
  const review = await findReview(req.params.movieId, req.params.reviewId);
  if (!review) return reviewNotFound(res);
  if (String(review.author) !== req.user!.id) return notOwner(res);
  await review.deleteOne();
  res.status(204).send();
};

export const getReviewSummary = async (req: Request<MovieParams>, res: Response) => {
  const movie = await findMovie(req.params.movieId);
  if (!movie) return movieNotFound(res);
  const summary = await getMovieReviewSummary(movie, { refresh: req.query.refresh === "true" });
  res.json(summary);
};
