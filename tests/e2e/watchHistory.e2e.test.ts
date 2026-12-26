import mongoose from "mongoose";
import request from "supertest";

jest.mock("../../src/services/movieEmbedding.service", () => ({ syncMovieEmbedding: jest.fn(), embedMissingMovies: jest.fn() }));

import app from "../../src/app";
import Movie from "../../src/models/movie.model";
import WatchEntry from "../../src/models/watchEntry.model";
import { connectTestDb, disconnectTestDb } from "./db";
import { registerUser } from "./helpers";

beforeAll(connectTestDb);
afterAll(disconnectTestDb);
beforeEach(async () => {
  await Promise.all(Object.values(mongoose.connection.models).map((model) => model.deleteMany({})));
});

const addMovie = (title: string, genre = "Sci-Fi", year = 2010) => Movie.create({ title, genre, year, director: "Someone" });

describe("Watch history API", () => {
  it("needs a token", async () => {
    expect((await request(app).get("/watch-history")).status).toBe(401);
    expect((await request(app).put(`/watch-history/${new mongoose.Types.ObjectId()}`)).status).toBe(401);
  });

  it("marks a movie as watched, updates it and removes it", async () => {
    const { auth } = await registerUser("a@example.com");
    const movie = await addMovie("Inception");

    const created = await request(app).put(`/watch-history/${movie._id}`).set(...auth).send({ rating: 5, note: " loved it ", watchedAt: "2026-01-02" });
    expect(created.status).toBe(201);
    expect(created.body).toMatchObject({ movie: { title: "Inception" }, rating: 5, opinion: "liked", note: "loved it", source: "diary" });

    const updated = await request(app).put(`/watch-history/${movie._id}`).set(...auth).send({ rating: 2 });
    expect(updated.status).toBe(200);
    // The note was left out, so it is removed; the date stays.
    expect(updated.body).toMatchObject({ rating: 2, opinion: "disliked", note: null, watchedAt: "2026-01-02T00:00:00.000Z" });
    expect(await WatchEntry.countDocuments()).toBe(1);

    expect((await request(app).delete(`/watch-history/${movie._id}`).set(...auth)).status).toBe(204);
    expect((await request(app).delete(`/watch-history/${movie._id}`).set(...auth)).status).toBe(404);
  });

  it("accepts a movie without a rating", async () => {
    const { auth } = await registerUser("a@example.com");
    const movie = await addMovie("Inception");
    const res = await request(app).put(`/watch-history/${movie._id}`).set(...auth);
    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({ rating: null, opinion: "unrated" });
  });

  it("rejects bad input", async () => {
    const { auth } = await registerUser("a@example.com");
    const movie = await addMovie("Inception");
    const put = (body: object, id: unknown = movie._id) => request(app).put(`/watch-history/${id}`).set(...auth).send(body);
    expect((await put({ rating: 6 })).status).toBe(400);
    expect((await put({ rating: 3.5 })).status).toBe(400);
    expect((await put({ note: "x".repeat(501) })).status).toBe(400);
    expect((await put({ watchedAt: "not a date" })).status).toBe(400);
    expect((await put({ watchedAt: "2999-01-01" })).status).toBe(400);
    expect((await put({}, "nope")).status).toBe(404);
    expect((await put({}, new mongoose.Types.ObjectId())).status).toBe(404);
    expect(await WatchEntry.countDocuments()).toBe(0);
  });

  it("lists my diary and my reviewed movies, never another user's", async () => {
    const alice = await registerUser("a@example.com");
    const bob = await registerUser("b@example.com");
    const [inception, alien, up] = [await addMovie("Inception"), await addMovie("Alien", "Horror"), await addMovie("Up", "Animation")];
    await request(app).put(`/watch-history/${inception._id}`).set(...alice.auth).send({ rating: 5, watchedAt: "2026-02-01" });
    await request(app).put(`/watch-history/${up._id}`).set(...bob.auth).send({ rating: 1 });
    for (const movie of [inception, alien]) {
      await request(app).post(`/movies/${movie._id}/reviews`).set(...alice.auth).send({ rating: 1, text: "meh" });
    }

    const res = await request(app).get("/watch-history").set(...alice.auth);
    expect(res.status).toBe(200);
    // The diary entry wins over the review of the same movie.
    expect(res.body.items.map((i: { movie: { title: string }; rating: number; source: string }) => [i.movie.title, i.rating, i.source])).toEqual([
      ["Alien", 1, "review"],
      ["Inception", 5, "diary"],
    ]);
    expect(res.body.taste).toMatchObject({
      watched: 2,
      rated: 2,
      averageRating: 3,
      likedGenres: [{ name: "Sci-Fi" }],
      dislikedGenres: [{ name: "Horror" }],
      likedMovies: ["Inception (2010)"],
      dislikedMovies: ["Alien (2010)"],
    });
  });

  it("removes diary entries together with their movie", async () => {
    const { auth } = await registerUser("a@example.com");
    const movie = await addMovie("Inception");
    await request(app).put(`/watch-history/${movie._id}`).set(...auth);
    await request(app).delete(`/movies/${movie._id}`).set(...auth);
    expect(await WatchEntry.countDocuments()).toBe(0);
  });
});
