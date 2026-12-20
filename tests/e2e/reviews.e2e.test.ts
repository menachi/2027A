import request from "supertest";
import app from "../../src/app";
import Movie from "../../src/models/movie.model";
import Review from "../../src/models/review.model";
import ReviewSummary from "../../src/models/reviewSummary.model";
import User from "../../src/models/user.model";
import { connectTestDb, disconnectTestDb } from "./db";
import { registerUser } from "./helpers";

// Embedding runs fire-and-forget after create/update; it needs Ollama, so it is mocked here.
jest.mock("../../src/services/movieEmbedding.service", () => ({ syncMovieEmbedding: jest.fn() }));

const NONEXISTENT_ID = "64b7f0c2a1b2c3d4e5f60718";

let alice: Awaited<ReturnType<typeof registerUser>>;
let bob: Awaited<ReturnType<typeof registerUser>>;
let movieId: string;
let base: string;

const createReview = (auth: [string, string], body: object = { rating: 4, text: "Great film." }) =>
  request(app).post(base).set(...auth).send(body);

beforeAll(async () => {
  await connectTestDb();
  await User.deleteMany({});
  alice = await registerUser("alice-reviews@example.com", "Alice");
  bob = await registerUser("bob-reviews@example.com"); // displayName defaults to "bob-reviews"
});

beforeEach(async () => {
  await Promise.all([Movie.deleteMany({}), Review.deleteMany({}), ReviewSummary.deleteMany({})]);
  movieId = String((await Movie.create({ title: "Heat", year: 1995 }))._id);
  base = `/movies/${movieId}/reviews`;
});

afterAll(async () => {
  await disconnectTestDb();
});

describe("Reviews CRUD", () => {
  it("creates, reads, updates and deletes a review", async () => {
    const created = await createReview(alice.auth, { rating: 4, text: "  Great film.  " });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ rating: 4, text: "Great film.", movie: movieId });
    expect(created.body.author).toEqual({ _id: alice.id, displayName: "Alice" });
    const reviewId = created.body._id;

    const got = await request(app).get(`${base}/${reviewId}`);
    expect(got.status).toBe(200);
    expect(got.body.text).toBe("Great film.");

    const put = await request(app)
      .put(`${base}/${reviewId}`)
      .set(...alice.auth)
      .send({ rating: 2, text: "Changed my mind." });
    expect(put.status).toBe(200);
    expect(put.body).toMatchObject({ rating: 2, text: "Changed my mind." });

    const del = await request(app).delete(`${base}/${reviewId}`).set(...alice.auth);
    expect(del.status).toBe(204);
    expect((await request(app).get(`${base}/${reviewId}`)).status).toBe(404);
  });

  it("lists reviews newest first with pagination and never exposes emails", async () => {
    await createReview(alice.auth, { rating: 5, text: "First." });
    await createReview(bob.auth, { rating: 3, text: "Second." });

    const page1 = await request(app).get(`${base}?limit=1`);
    expect(page1.status).toBe(200);
    expect(page1.body).toMatchObject({ total: 2, page: 1, limit: 1 });
    expect(page1.body.items).toHaveLength(1);
    expect(page1.body.items[0].text).toBe("Second.");
    expect(page1.body.items[0].author.displayName).toBe("bob-reviews");

    const page2 = await request(app).get(`${base}?limit=1&page=2`);
    expect(page2.body.items[0].text).toBe("First.");

    expect(JSON.stringify([page1.body, page2.body])).not.toMatch(/@example\.com/);
  });

  it.each(["limit=0", "limit=101", "limit=abc", "page=0"])("returns 400 for %s", async (qs) => {
    expect((await request(app).get(`${base}?${qs}`)).status).toBe(400);
  });
});

describe("Validation", () => {
  it.each([
    ["rating 0", { rating: 0, text: "x" }],
    ["rating 6", { rating: 6, text: "x" }],
    ["a non-integer rating", { rating: 3.5, text: "x" }],
    ["missing text", { rating: 3 }],
    ["missing rating", { text: "x" }],
    ["text over 2000 chars", { rating: 3, text: "x".repeat(2001) }],
  ])("POST with %s returns 400", async (_label, body) => {
    expect((await createReview(alice.auth, body)).status).toBe(400);
  });

  it("PUT is a full replacement: omitting rating returns 400", async () => {
    const { body } = await createReview(alice.auth);
    const res = await request(app).put(`${base}/${body._id}`).set(...alice.auth).send({ text: "x" });
    expect(res.status).toBe(400);
  });

  it("a second review of the same movie by the same user returns 409", async () => {
    await createReview(alice.auth);
    const res = await createReview(alice.auth);
    expect(res.status).toBe(409);
    expect(res.body.error).toBe("You already reviewed this movie");
  });

  it("a duplicate email still returns the email message", async () => {
    const res = await request(app)
      .post("/auth/register")
      .send({ email: "alice-reviews@example.com", password: "secret123" });
    expect(res.status).toBe(409);
    expect(res.body.error).toBe("Email already registered");
  });
});

describe("Authorization", () => {
  it("writes without a token return 401", async () => {
    const { body } = await createReview(alice.auth);
    expect((await request(app).post(base).send({ rating: 3, text: "x" })).status).toBe(401);
    expect((await request(app).put(`${base}/${body._id}`).send({ rating: 3, text: "x" })).status).toBe(401);
    expect((await request(app).delete(`${base}/${body._id}`)).status).toBe(401);
  });

  it("another user cannot update or delete the review (403)", async () => {
    const { body } = await createReview(alice.auth);
    const put = await request(app)
      .put(`${base}/${body._id}`)
      .set(...bob.auth)
      .send({ rating: 1, text: "hijacked" });
    expect(put.status).toBe(403);
    expect((await request(app).delete(`${base}/${body._id}`).set(...bob.auth)).status).toBe(403);
    expect((await Review.findById(body._id))!.text).toBe("Great film.");
  });
});

describe("Ids", () => {
  it("returns 404 for an invalid or unknown movie id", async () => {
    expect((await request(app).get("/movies/not-an-id/reviews")).status).toBe(404);
    expect((await request(app).get(`/movies/${NONEXISTENT_ID}/reviews`)).status).toBe(404);
    const res = await request(app)
      .post(`/movies/${NONEXISTENT_ID}/reviews`)
      .set(...alice.auth)
      .send({ rating: 3, text: "x" });
    expect(res.status).toBe(404);
  });

  it("returns 404 for an invalid review id or a review of another movie", async () => {
    const { body } = await createReview(alice.auth);
    const otherMovie = await Movie.create({ title: "Other" });
    expect((await request(app).get(`${base}/not-an-id`)).status).toBe(404);
    expect((await request(app).get(`/movies/${otherMovie._id}/reviews/${body._id}`)).status).toBe(404);
  });
});

describe("Deleting a movie", () => {
  it("also deletes its reviews and cached summaries", async () => {
    await createReview(alice.auth);
    await ReviewSummary.create({
      movie: movieId,
      model: "m",
      reviewsHash: "h",
      promptVersion: "1",
      summary: "A cached summary of the reviews.",
      sentiment: "positive",
      summarizedCount: 1,
      generatedAt: new Date(),
    });

    expect((await request(app).delete(`/movies/${movieId}`).set(...alice.auth)).status).toBe(204);

    expect(await Review.countDocuments({ movie: movieId })).toBe(0);
    expect(await ReviewSummary.countDocuments({ movie: movieId })).toBe(0);
  });
});
