import mongoose, { type HydratedDocument, type Types } from "mongoose";

// One line in a user's private viewing diary: "I watched this movie, and this is how I liked it".
export interface IWatchEntry {
  user: Types.ObjectId;
  movie: Types.ObjectId;
  watchedAt: Date;
  // 1-5, optional: a movie can be marked as watched without an opinion.
  rating?: number;
  // Private: what the user liked or didn't. Used by the "Tonight" recommender, never public.
  note?: string;
}

export const MAX_NOTE_CHARS = 500;

const watchEntrySchema = new mongoose.Schema<IWatchEntry>(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    movie: { type: mongoose.Schema.Types.ObjectId, ref: "Movie", required: true },
    watchedAt: { type: Date, required: true, default: () => new Date() },
    rating: {
      type: Number,
      min: 1,
      max: 5,
      validate: { validator: Number.isInteger, message: "rating must be an integer" },
    },
    note: { type: String, trim: true, maxlength: MAX_NOTE_CHARS },
  },
  { timestamps: true }
);

// One entry per user per movie: marking it again updates the entry.
watchEntrySchema.index({ user: 1, movie: 1 }, { unique: true });
// Diary order: most recently watched first.
watchEntrySchema.index({ user: 1, watchedAt: -1 });

export type WatchEntryDocument = HydratedDocument<IWatchEntry>;

const WatchEntry = mongoose.model<IWatchEntry>("WatchEntry", watchEntrySchema);

export default WatchEntry;
