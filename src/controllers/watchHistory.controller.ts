import type { Request, Response } from "express";
import mongoose from "mongoose";
import Movie from "../models/movie.model";
import WatchEntry, { type IWatchEntry } from "../models/watchEntry.model";
import { buildTasteProfile, getWatchHistory, opinionOf } from "../services/watchHistory.service";

type MovieParams = { movieId: string };

const movieNotFound = (res: Response) => res.status(404).json({ error: "Movie not found" });

// The user always comes from the access token, so a diary is only ever visible to its owner.

// GET /watch-history
export const listWatchHistory = async (req: Request, res: Response) => {
  const items = await getWatchHistory(req.user!.id);
  res.json({ items, total: items.length, taste: buildTasteProfile(items) });
};

// PUT /watch-history/:movieId  (mark as watched, or replace the entry's rating/note/date)
export const saveWatchEntry = async (req: Request<MovieParams>, res: Response) => {
  const { movieId } = req.params;
  if (!mongoose.isValidObjectId(movieId)) return movieNotFound(res);
  const movie = await Movie.findById(movieId).select("title year director genre");
  if (!movie) return movieNotFound(res);

  const { rating, note, watchedAt } = (req.body ?? {}) as Partial<IWatchEntry>;
  if (watchedAt != null) {
    const date = new Date(watchedAt);
    if (Number.isNaN(date.getTime())) return res.status(400).json({ error: "watchedAt must be a date" });
    if (date.getTime() > Date.now() + 24 * 60 * 60_000) {
      return res.status(400).json({ error: "watchedAt can't be in the future" });
    }
  }

  // find + save (not an upsert), so the schema's validators run on the whole entry.
  const filter = { user: req.user!.id, movie: movie._id };
  const existing = await WatchEntry.findOne(filter);
  const entry = existing ?? new WatchEntry(filter);
  // Replacement: an omitted (or null) rating/note is removed; an omitted date keeps the old one.
  entry.set({ rating: rating ?? undefined, note: note ?? undefined, ...(watchedAt != null ? { watchedAt } : {}) });
  await entry.save();
  res.status(existing ? 200 : 201).json({
    movie,
    watchedAt: entry.watchedAt,
    rating: entry.rating ?? null,
    opinion: opinionOf(entry.rating),
    note: entry.note || null,
    source: "diary",
  });
};

// DELETE /watch-history/:movieId
export const deleteWatchEntry = async (req: Request<MovieParams>, res: Response) => {
  const { movieId } = req.params;
  const deleted = mongoose.isValidObjectId(movieId)
    ? await WatchEntry.findOneAndDelete({ user: req.user!.id, movie: movieId })
    : null;
  if (!deleted) return res.status(404).json({ error: "This movie is not in your diary" });
  res.status(204).send();
};
