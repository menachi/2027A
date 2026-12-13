import mongoose, { type HydratedDocument, type Types } from "mongoose";
import { SENTIMENTS, type Sentiment } from "../llm/prompts";

// Cached LLM summary: one document per (movie, model), overwritten when the reviews change.
export interface IReviewSummary {
  movie: Types.ObjectId;
  model: string;
  // Hash of the prompt version, model and the summarized reviews (id + updatedAt).
  reviewsHash: string;
  promptVersion: string;
  summary: string;
  pros: string[];
  cons: string[];
  sentiment: Sentiment;
  summarizedCount: number;
  generatedAt: Date;
}

const reviewSummarySchema = new mongoose.Schema<IReviewSummary>(
  {
    movie: { type: mongoose.Schema.Types.ObjectId, ref: "Movie", required: true },
    model: { type: String, required: true },
    reviewsHash: { type: String, required: true },
    promptVersion: { type: String, required: true },
    summary: { type: String, required: true },
    pros: { type: [String], default: [] },
    cons: { type: [String], default: [] },
    sentiment: { type: String, enum: SENTIMENTS, required: true },
    summarizedCount: { type: Number, required: true },
    generatedAt: { type: Date, required: true },
  },
  { timestamps: true }
);

reviewSummarySchema.index({ movie: 1, model: 1 }, { unique: true });

export type ReviewSummaryDocument = HydratedDocument<IReviewSummary>;

const ReviewSummary = mongoose.model<IReviewSummary>("ReviewSummary", reviewSummarySchema);

export default ReviewSummary;
