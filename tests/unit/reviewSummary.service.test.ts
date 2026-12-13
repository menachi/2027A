import { Types } from "mongoose";

jest.mock("../../src/llm/ollama.client", () => ({ generateJson: jest.fn() }));
jest.mock("../../src/models/review.model", () => ({
  __esModule: true,
  default: { aggregate: jest.fn(), find: jest.fn() },
}));
jest.mock("../../src/models/reviewSummary.model", () => ({
  __esModule: true,
  default: { findOne: jest.fn(), findOneAndUpdate: jest.fn() },
}));

import config from "../../src/config";
import { generateJson } from "../../src/llm/ollama.client";
import ReviewModel from "../../src/models/review.model";
import ReviewSummaryModel from "../../src/models/reviewSummary.model";
import {
  computeReviewsHash,
  getMovieReviewSummary,
  selectReviewsForPrompt,
} from "../../src/services/reviewSummary.service";

const Review = ReviewModel as unknown as Record<"aggregate" | "find", jest.Mock>;
const ReviewSummary = ReviewSummaryModel as unknown as Record<
  "findOne" | "findOneAndUpdate",
  jest.Mock
>;
const generate = generateJson as jest.Mock;

const movie = { _id: new Types.ObjectId(), title: "Inception", year: 2010 };

const OUTPUT = {
  summary: "Reviewers loved the visuals, though some found the ending confusing.",
  pros: ["Visuals"],
  cons: ["Ending"],
  sentiment: "mixed",
};

const makeReview = (rating: number, text: string, updatedAt = new Date("2026-01-01")) => ({
  _id: new Types.ObjectId(),
  rating,
  text,
  updatedAt,
});

// Chainable query mock: find().sort().limit().select().lean() / findOne().lean()
const query = (result: unknown) => {
  const q: Record<string, jest.Mock> = {};
  for (const method of ["sort", "limit", "select"]) q[method] = jest.fn(() => q);
  q.lean = jest.fn().mockResolvedValue(result);
  return q;
};

let reviews: ReturnType<typeof makeReview>[];

// The cached doc that matches `reviews` (as generateAndStore would have written it).
const cachedDocFor = (generatedAt: Date) => ({
  movie: movie._id,
  model: config.ollamaModel,
  reviewsHash: computeReviewsHash(reviews, config.ollamaModel),
  promptVersion: "1",
  ...OUTPUT,
  summarizedCount: reviews.length,
  generatedAt,
});

beforeEach(() => {
  jest.clearAllMocks();
  reviews = [makeReview(5, "Mind-bending."), makeReview(3, "Drags a bit.")];
  Review.aggregate.mockResolvedValue([{ count: 7, avg: 3.6666 }]);
  Review.find.mockImplementation(() => query(reviews));
  ReviewSummary.findOne.mockImplementation(() => query(null));
  ReviewSummary.findOneAndUpdate.mockImplementation(async (_filter, update) => ({
    movie: movie._id,
    model: config.ollamaModel,
    ...update.$set,
  }));
  // The service passes a validator; run it like the real client does.
  generate.mockImplementation(async (req) => req.validate(OUTPUT));
});

describe("getMovieReviewSummary", () => {
  it("returns the empty shape without calling the LLM when there are no reviews", async () => {
    Review.aggregate.mockResolvedValue([]);

    const result = await getMovieReviewSummary(movie);

    expect(result).toMatchObject({
      reviewCount: 0,
      averageRating: null,
      summarizedCount: 0,
      summary: null,
      pros: [],
      cons: [],
      sentiment: null,
      cached: false,
      generatedAt: null,
    });
    expect(generate).not.toHaveBeenCalled();
    expect(Review.find).not.toHaveBeenCalled();
  });

  it("on a cache miss calls the LLM, upserts, and returns live stats", async () => {
    const result = await getMovieReviewSummary(movie);

    expect(generate).toHaveBeenCalledTimes(1);
    const { user } = generate.mock.calls[0][0];
    expect(user).toContain("Movie: Inception (2010)");
    expect(user).toContain("[5/5] Mind-bending.");
    expect(ReviewSummary.findOneAndUpdate).toHaveBeenCalledWith(
      { movie: movie._id, model: config.ollamaModel },
      expect.objectContaining({ $set: expect.objectContaining({ summarizedCount: 2 }) }),
      expect.objectContaining({ upsert: true })
    );
    // Stats come from the aggregate over ALL reviews, not from the 2 summarized ones.
    expect(result).toMatchObject({
      reviewCount: 7,
      averageRating: 3.7,
      summarizedCount: 2,
      summary: OUTPUT.summary,
      sentiment: "mixed",
      cached: false,
    });
  });

  it("returns the cached summary without calling the LLM when the reviews are unchanged", async () => {
    ReviewSummary.findOne.mockImplementation(() => query(cachedDocFor(new Date())));

    const result = await getMovieReviewSummary(movie);

    expect(generate).not.toHaveBeenCalled();
    expect(result).toMatchObject({ cached: true, summary: OUTPUT.summary, reviewCount: 7 });
  });

  it("regenerates when a summarized review was edited (hash changes)", async () => {
    const cached = cachedDocFor(new Date()); // hash of the reviews before the edit
    ReviewSummary.findOne.mockImplementation(() => query(cached));
    reviews = [reviews[0], { ...reviews[1], updatedAt: new Date("2026-02-01") }];

    const result = await getMovieReviewSummary(movie);

    expect(generate).toHaveBeenCalledTimes(1);
    expect(result.cached).toBe(false);
  });

  it("ignores refresh while the cached summary is younger than the cooldown", async () => {
    ReviewSummary.findOne.mockImplementation(() => query(cachedDocFor(new Date())));

    const result = await getMovieReviewSummary(movie, { refresh: true });

    expect(generate).not.toHaveBeenCalled();
    expect(result.cached).toBe(true);
  });

  it("honors refresh once the cooldown has passed", async () => {
    const old = new Date(Date.now() - config.summaryRefreshCooldownMs - 1000);
    ReviewSummary.findOne.mockImplementation(() => query(cachedDocFor(old)));

    const result = await getMovieReviewSummary(movie, { refresh: true });

    expect(generate).toHaveBeenCalledTimes(1);
    expect(result.cached).toBe(false);
  });

  it("shares one LLM call between concurrent requests", async () => {
    let release!: () => void;
    generate.mockImplementation(
      (req) => new Promise((resolve) => (release = () => resolve(req.validate(OUTPUT))))
    );

    const pending = [getMovieReviewSummary(movie), getMovieReviewSummary(movie)];
    // Let both calls reach the in-flight check before the LLM "answers".
    await new Promise((resolve) => setImmediate(resolve));
    release();
    const [a, b] = await Promise.all(pending);

    expect(generate).toHaveBeenCalledTimes(1);
    expect(a.summary).toBe(b.summary);
  });

  it("retries a racing upsert (duplicate key) as a plain update", async () => {
    ReviewSummary.findOneAndUpdate
      .mockRejectedValueOnce(Object.assign(new Error("dup"), { code: 11000 }))
      .mockImplementationOnce(async (_filter, update, options) => {
        expect(options.upsert).toBeUndefined();
        return { ...update.$set };
      });

    const result = await getMovieReviewSummary(movie);

    expect(ReviewSummary.findOneAndUpdate).toHaveBeenCalledTimes(2);
    expect(result.summary).toBe(OUTPUT.summary);
  });

  it("propagates LLM errors", async () => {
    generate.mockRejectedValue(new Error("LLM down"));
    await expect(getMovieReviewSummary(movie)).rejects.toThrow("LLM down");
  });
});

describe("selectReviewsForPrompt", () => {
  it("stops before the prompt budget is exceeded, keeping the newest reviews", () => {
    const many = Array.from({ length: 10 }, (_, i) => makeReview(4, `review ${i} ${"x".repeat(90)}`));
    const { selected, lines } = selectReviewsForPrompt(many, 350);

    expect(selected.length).toBeGreaterThan(0);
    expect(selected.length).toBeLessThan(10);
    expect(selected[0]).toBe(many[0]);
    expect(lines.join("\n").length).toBeLessThanOrEqual(350);
  });

  it("always includes at least one review", () => {
    const { selected } = selectReviewsForPrompt([makeReview(4, "y".repeat(900))], 10);
    expect(selected).toHaveLength(1);
  });
});

describe("computeReviewsHash", () => {
  it("does not depend on order, but changes with updatedAt or model", () => {
    const [a, b] = [makeReview(5, "a"), makeReview(4, "b")];
    const hash = computeReviewsHash([a, b], "m1");
    expect(computeReviewsHash([b, a], "m1")).toBe(hash);
    expect(computeReviewsHash([a, { ...b, updatedAt: new Date("2027-01-01") }], "m1")).not.toBe(hash);
    expect(computeReviewsHash([a, b], "m2")).not.toBe(hash);
  });
});
