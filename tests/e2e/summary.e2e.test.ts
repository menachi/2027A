import request from "supertest";

// No Ollama needed: the LLM client is mocked (each test sets its behavior).
jest.mock("../../src/llm/ollama.client", () => ({ generateJson: jest.fn() }));

import app from "../../src/app";
import { LlmUnavailableError } from "../../src/llm/errors";
import { generateJson } from "../../src/llm/ollama.client";
import Movie from "../../src/models/movie.model";
import Review from "../../src/models/review.model";
import ReviewSummary from "../../src/models/reviewSummary.model";
import User from "../../src/models/user.model";
import { connectTestDb, disconnectTestDb } from "./db";
import { registerUser } from "./helpers";

const generate = generateJson as jest.Mock;

const OUTPUT = {
  summary: "Reviewers praise the tense action and strong cast, with a few calling it overlong.",
  pros: ["Tense action", "Strong cast"],
  cons: ["Overlong"],
  sentiment: "positive",
};

let alice: Awaited<ReturnType<typeof registerUser>>;
let bob: Awaited<ReturnType<typeof registerUser>>;
let base: string;

const getSummary = (query = "") => request(app).get(`${base}/summary${query}`).set(...alice.auth);

const addReview = (user: typeof alice, rating: number, text: string) =>
  request(app).post(base).set(...user.auth).send({ rating, text });

beforeAll(async () => {
  await connectTestDb();
  await User.deleteMany({});
  alice = await registerUser("alice-summary@example.com");
  bob = await registerUser("bob-summary@example.com");
});

beforeEach(async () => {
  jest.clearAllMocks();
  // Run the service's validator on the fixture, like the real client does.
  generate.mockImplementation(async (req) => req.validate(OUTPUT));
  await Promise.all([Movie.deleteMany({}), Review.deleteMany({}), ReviewSummary.deleteMany({})]);
  const movie = await Movie.create({ title: "Heat", year: 1995 });
  base = `/movies/${movie._id}/reviews`;
});

afterAll(async () => {
  await disconnectTestDb();
});

describe("GET /movies/:movieId/reviews/summary", () => {
  it("requires a token", async () => {
    expect((await request(app).get(`${base}/summary`)).status).toBe(401);
  });

  it("returns 404 for an unknown movie", async () => {
    const res = await request(app)
      .get("/movies/64b7f0c2a1b2c3d4e5f60718/reviews/summary")
      .set(...alice.auth);
    expect(res.status).toBe(404);
  });

  it("returns the empty shape without calling the LLM when there are no reviews", async () => {
    const res = await getSummary();
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      reviewCount: 0,
      averageRating: null,
      summarizedCount: 0,
      summary: null,
      pros: [],
      cons: [],
      sentiment: null,
      generatedAt: null,
    });
    expect(generate).not.toHaveBeenCalled();
  });

  it("generates, then serves from cache, then regenerates after a new review", async () => {
    await addReview(alice, 5, "Incredible heist sequences.");
    await addReview(bob, 4, "Great cast, a bit long.");

    const first = await getSummary();
    expect(first.status).toBe(200);
    expect(first.body).toMatchObject({
      reviewCount: 2,
      averageRating: 4.5,
      summarizedCount: 2,
      summary: OUTPUT.summary,
      pros: OUTPUT.pros,
      sentiment: "positive",
      cached: false,
    });
    expect(generate).toHaveBeenCalledTimes(1);
    expect(generate.mock.calls[0][0].user).toContain("Incredible heist sequences.");

    const second = await getSummary();
    expect(second.body.cached).toBe(true);
    expect(generate).toHaveBeenCalledTimes(1);

    const carol = await registerUser("carol-summary@example.com");
    await addReview(carol, 1, "Boring.");
    const third = await getSummary();
    expect(third.body).toMatchObject({ cached: false, reviewCount: 3, averageRating: 3.3 });
    expect(generate).toHaveBeenCalledTimes(2);
    expect(await ReviewSummary.countDocuments()).toBe(1); // overwritten, not appended
  });

  it("ignores refresh=true within the cooldown", async () => {
    await addReview(alice, 5, "Incredible.");
    await getSummary();
    const res = await getSummary("?refresh=true");
    expect(res.body.cached).toBe(true);
    expect(generate).toHaveBeenCalledTimes(1);
  });

  it("returns 503 when the LLM is unavailable", async () => {
    await addReview(alice, 5, "Incredible.");
    generate.mockRejectedValue(new LlmUnavailableError("Cannot reach Ollama"));
    const res = await getSummary();
    expect(res.status).toBe(503);
    expect(res.body.error).toBe("Cannot reach Ollama");
  });

  it("returns 502 when the LLM output is unusable", async () => {
    await addReview(alice, 5, "Incredible.");
    generate.mockImplementation(async (req) => req.validate({ ...OUTPUT, summary: "Heat" }));
    const res = await getSummary();
    expect(res.status).toBe(502);
    expect(await ReviewSummary.countDocuments()).toBe(0);
  });
});
