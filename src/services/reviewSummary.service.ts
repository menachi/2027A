import crypto from "crypto";
import type { Types } from "mongoose";
import config from "../config";
import { generateJson, type LlmExchange } from "../llm/ollama.client";
import {
  SUMMARY_PROMPT_VERSION,
  SUMMARY_SCHEMA,
  SUMMARY_SYSTEM_PROMPT,
  buildSummaryUserPrompt,
  renderReview,
  validateSummary,
  type Sentiment,
} from "../llm/prompts";
import Review from "../models/review.model";
import ReviewSummary, { type IReviewSummary } from "../models/reviewSummary.model";

export interface SummaryMovie {
  _id: Types.ObjectId;
  title: string;
  year?: number;
}

export interface MovieReviewSummary {
  movieId: string;
  reviewCount: number;
  averageRating: number | null;
  summarizedCount: number;
  summary: string | null;
  pros: string[];
  cons: string[];
  sentiment: Sentiment | null;
  model: string;
  cached: boolean;
  generatedAt: Date | null;
}

interface PromptInputReview {
  _id: Types.ObjectId;
  rating: number;
  text: string;
  updatedAt: Date;
}

// Concurrent requests for the same input share one LLM call (key: movie + model + hash).
const inFlight = new Map<string, Promise<IReviewSummary>>();

// Count and average over ALL of the movie's reviews. Always live: never cached, never from the LLM.
const getReviewStats = async (movieId: Types.ObjectId) => {
  const [stats] = await Review.aggregate<{ count: number; avg: number }>([
    { $match: { movie: movieId } },
    { $group: { _id: null, count: { $sum: 1 }, avg: { $avg: "$rating" } } },
  ]);
  return {
    reviewCount: stats?.count ?? 0,
    averageRating: stats ? Math.round(stats.avg * 10) / 10 : null,
  };
};

// Newest reviews first, stopping before the rendered text would exceed the prompt budget.
export const selectReviewsForPrompt = (reviews: PromptInputReview[], maxChars: number) => {
  const selected: PromptInputReview[] = [];
  const lines: string[] = [];
  let totalChars = 0;
  for (const review of reviews) {
    const line = renderReview(review, lines.length);
    // Always include at least one review (each one is already capped at MAX_REVIEW_CHARS).
    if (selected.length > 0 && totalChars + line.length + 1 > maxChars) break;
    selected.push(review);
    lines.push(line);
    totalChars += line.length + 1;
  }
  return { selected, lines };
};

// Changes whenever a summarized review is added, edited or deleted, or the prompt/model changes.
export const computeReviewsHash = (reviews: PromptInputReview[], model: string): string => {
  const parts = reviews.map((r) => `${String(r._id)}:${new Date(r.updatedAt).getTime()}`).sort();
  return crypto
    .createHash("sha256")
    .update([SUMMARY_PROMPT_VERSION, model, ...parts].join("\n"))
    .digest("hex");
};

const generateAndStore = async (
  movie: SummaryMovie,
  model: string,
  reviewsHash: string,
  selected: PromptInputReview[],
  lines: string[],
  onExchange?: (exchange: LlmExchange) => void
): Promise<IReviewSummary> => {
  const output = await generateJson({
    model,
    system: SUMMARY_SYSTEM_PROMPT,
    user: buildSummaryUserPrompt(movie, lines),
    schema: SUMMARY_SCHEMA,
    validate: (value) => validateSummary(value, movie.title),
    onExchange,
  });

  const filter = { movie: movie._id, model };
  const update = {
    $set: {
      reviewsHash,
      promptVersion: SUMMARY_PROMPT_VERSION,
      ...output,
      summarizedCount: selected.length,
      generatedAt: new Date(),
    },
  };
  try {
    return (await ReviewSummary.findOneAndUpdate(filter, update, {
      upsert: true,
      returnDocument: "after",
      runValidators: true,
      lean: true,
    }))!;
  } catch (err) {
    // Two processes upserting the same new (movie, model) at once: the loser retries as an update.
    if ((err as { code?: number }).code !== 11000) throw err;
    return (await ReviewSummary.findOneAndUpdate(filter, update, {
      returnDocument: "after",
      runValidators: true,
      lean: true,
    }))!;
  }
};

/**
 * Returns the LLM summary of a movie's reviews, from the cache when the summarized reviews
 * haven't changed. `refresh` forces regeneration, but only once the cached summary is older
 * than the cooldown (so the local model can't be tied up by repeated refreshes).
 */
export const getMovieReviewSummary = async (
  movie: SummaryMovie,
  {
    refresh = false,
    model = config.ollamaModel,
    onExchange,
  }: { refresh?: boolean; model?: string; onExchange?: (exchange: LlmExchange) => void } = {}
): Promise<MovieReviewSummary> => {
  const stats = await getReviewStats(movie._id);
  const base = { movieId: String(movie._id), ...stats, model };

  if (stats.reviewCount === 0) {
    return {
      ...base,
      summarizedCount: 0,
      summary: null,
      pros: [],
      cons: [],
      sentiment: null,
      cached: false,
      generatedAt: null,
    };
  }

  const reviews = await Review.find({ movie: movie._id })
    .sort({ createdAt: -1, _id: -1 })
    .limit(config.summaryMaxReviews)
    .select("rating text updatedAt")
    .lean<PromptInputReview[]>();
  const { selected, lines } = selectReviewsForPrompt(reviews, config.summaryMaxPromptChars);
  const reviewsHash = computeReviewsHash(selected, model);

  const toResult = (doc: IReviewSummary, cached: boolean): MovieReviewSummary => ({
    ...base,
    summarizedCount: doc.summarizedCount,
    summary: doc.summary,
    pros: doc.pros,
    cons: doc.cons,
    sentiment: doc.sentiment,
    cached,
    generatedAt: doc.generatedAt,
  });

  const cachedDoc = await ReviewSummary.findOne({ movie: movie._id, model }).lean<IReviewSummary>();
  if (cachedDoc && cachedDoc.reviewsHash === reviewsHash) {
    const age = Date.now() - new Date(cachedDoc.generatedAt).getTime();
    if (!refresh || age < config.summaryRefreshCooldownMs) return toResult(cachedDoc, true);
  }

  const key = `${String(movie._id)}:${model}:${reviewsHash}`;
  let pending = inFlight.get(key);
  if (!pending) {
    pending = generateAndStore(movie, model, reviewsHash, selected, lines, onExchange).finally(() =>
      inFlight.delete(key)
    );
    inFlight.set(key, pending);
  }
  return toResult(await pending, false);
};
