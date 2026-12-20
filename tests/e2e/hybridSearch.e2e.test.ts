import request from "supertest";

// No Ollama and no mongot needed: the LLM client and both search stages are mocked (the test DB
// is plain Community MongoDB, which can't run $vectorSearch or $search).
jest.mock("../../src/llm/ollama.client", () => ({ embed: jest.fn(), generateJson: jest.fn() }));
jest.mock("../../src/search/vectorSearch", () => ({
  ...jest.requireActual("../../src/search/vectorSearch"),
  vectorSearchMovies: jest.fn(),
}));
jest.mock("../../src/search/textSearch", () => ({
  ...jest.requireActual("../../src/search/textSearch"),
  textSearchMovies: jest.fn(),
}));

import app from "../../src/app";
import config from "../../src/config";
import { embed, generateJson } from "../../src/llm/ollama.client";
import Movie from "../../src/models/movie.model";
import User from "../../src/models/user.model";
import { SearchUnavailableError } from "../../src/search/errors";
import { RRF_K } from "../../src/search/rankFusion";
import { textSearchMovies } from "../../src/search/textSearch";
import { vectorSearchMovies } from "../../src/search/vectorSearch";
import { connectTestDb, disconnectTestDb } from "./db";
import { registerUser } from "./helpers";

const embedMock = embed as jest.Mock;
const generate = generateJson as jest.Mock;
const vectorSearch = vectorSearchMovies as jest.Mock;
const textSearch = textSearchMovies as jest.Mock;

let alice: Awaited<ReturnType<typeof registerUser>>;

beforeAll(async () => {
  await connectTestDb();
  await User.deleteMany({});
  alice = await registerUser("alice-hybrid@example.com");
});

beforeEach(async () => {
  await Movie.deleteMany({});
  jest.clearAllMocks();
  embedMock.mockImplementation(async (texts: string[]) => texts.map(() => Array(config.embedDimensions).fill(0.01)));
  generate.mockImplementation(async (req) =>
    req.validate({
      answer: "Heat: Pacino's detective hunts De Niro's crew.",
      decisions: [
        { movie: 1, reason: "both actors", fits: true },
        { movie: 2, reason: "only De Niro", fits: false },
      ],
    })
  );
});

afterAll(disconnectTestDb);

const hybrid = (query: string) => request(app).get(`/movies/search/hybrid${query}`).set(...alice.auth);

describe("GET /movies/search/hybrid", () => {
  it("requires auth", async () => {
    expect((await request(app).get("/movies/search/hybrid?q=heat")).status).toBe(401);
  });

  it("validates the query like the RAG search", async () => {
    expect((await hybrid("?q=a")).status).toBe(400);
    expect((await hybrid("?q=heat&limit=0")).status).toBe(400);
    expect(textSearch).not.toHaveBeenCalled();
  });

  it("fuses the keyword and vector lists and answers from the fused results", async () => {
    const [heat, taxi] = await Movie.create([
      { title: "Heat", year: 1995 },
      { title: "Taxi Driver", year: 1976 },
    ]);
    vectorSearch.mockResolvedValue([
      { _id: taxi._id, title: "Taxi Driver", year: 1976, score: 0.82 },
      { _id: heat._id, title: "Heat", year: 1995, score: 0.81 },
    ]);
    textSearch.mockResolvedValue([{ _id: heat._id, title: "Heat", year: 1995, score: 9.1 }]);

    const res = await hybrid("?q=Al%20Pacino%20and%20Robert%20De%20Niro&limit=2&genre=Crime");

    expect(res.status).toBe(200);
    expect(textSearch).toHaveBeenCalledWith("Al Pacino and Robert De Niro", { limit: 20, year: undefined, genre: "Crime" });
    expect(vectorSearch).toHaveBeenCalledWith(expect.any(Array), { limit: 20, year: undefined, genre: "Crime" });
    expect(res.body).toMatchObject({
      mode: "hybrid",
      answer: "Heat: Pacino's detective hunts De Niro's crew.",
      citedIds: [String(heat._id)],
      model: config.ollamaModel,
      fusion: { method: "rrf", k: RRF_K },
    });
    // Heat is found by both lists, so it outranks Taxi Driver (vector #1 only).
    expect(res.body.results).toEqual([
      expect.objectContaining({ title: "Heat", cited: true, vector: { rank: 2, score: 0.81 }, text: { rank: 1, score: 9.1 } }),
      expect.objectContaining({ title: "Taxi Driver", cited: false, vector: { rank: 1, score: 0.82 } }),
    ]);
    expect(res.body.results[1]).not.toHaveProperty("text");
  });

  it("returns 503 when MongoDB has no search", async () => {
    vectorSearch.mockResolvedValue([]);
    textSearch.mockRejectedValue(new SearchUnavailableError("needs MongoDB with mongot"));
    const res = await hybrid("?q=heat");
    expect(res.status).toBe(503);
  });

  it("leaves the RAG route alone", async () => {
    vectorSearch.mockResolvedValue([]);
    const res = await request(app).get("/movies/search?q=heat").set(...alice.auth);
    expect(res.status).toBe(200);
    expect(res.body).not.toHaveProperty("mode");
    expect(textSearch).not.toHaveBeenCalled();
  });
});
