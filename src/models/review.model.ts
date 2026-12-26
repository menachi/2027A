import mongoose, { type HydratedDocument, type Types } from "mongoose";

export interface IReview {
  movie: Types.ObjectId;
  author: Types.ObjectId;
  rating: number;
  text: string;
  // Written for the seed data, not by a real viewer. Set only by the seed, shown as a badge.
  sample?: boolean;
}

const reviewSchema = new mongoose.Schema<IReview>(
  {
    movie: { type: mongoose.Schema.Types.ObjectId, ref: "Movie", required: true },
    author: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    rating: {
      type: Number,
      required: true,
      min: 1,
      max: 5,
      validate: { validator: Number.isInteger, message: "rating must be an integer" },
    },
    text: { type: String, required: true, trim: true, maxlength: 2000 },
    sample: { type: Boolean },
  },
  { timestamps: true }
);

// One review per user per movie (duplicate -> 11000 -> 409 in app.ts).
reviewSchema.index({ movie: 1, author: 1 }, { unique: true });
// Listing a movie's reviews newest first.
reviewSchema.index({ movie: 1, createdAt: -1 });

export type ReviewDocument = HydratedDocument<IReview>;

const Review = mongoose.model<IReview>("Review", reviewSchema);

export default Review;
