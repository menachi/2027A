import request from "supertest";

// No Ollama and no mongot needed: the LLM client and the $vectorSearch query are mocked
// (the test DB is plain Community MongoDB, which can't run $vectorSearch).
jest.mock("../../src/llm/ollama.client", () => ({ embed: jest.fn(), generateJson: jest.fn() }));
jest.mock("../../src/search/vectorSearch", () => ({
  ...jest.requireActual("../../src/search/vectorSearch"),
  vectorSearchMovies: jest.fn(),
}));

import app from "../../src/app";
import config from "../../src/config";
import { embed, generateJson } from "../../src/llm/ollama.client";
import Movie from "../../src/models/movie.model";
import User from "../../src/models/user.model";
import { SearchUnavailableError } from "../../src/search/errors";
import { vectorSearchMovies } from "../../src/search/vectorSearch";
import { connectTestDb, disconnectTestDb } from "./db";
import { registerUser } from "./helpers";

const embedMock = embed as jest.Mock;
const generate = generateJson as jest.Mock;
const vectorSearch = vectorSearchMovies as jest.Mock;

const vector = () => Array.from({ length: config.embedDimensions }, () => 0.01);

let alice: Awaited<ReturnType<typeof registerUser>>;

beforeAll(async () => {
  await connectTestDb();
  await User.deleteMany({});
  alice = await registerUser("alice-search@example.com");
});

beforeEach(async () => {
  await Movie.deleteMany({});
  jest.clearAllMocks();
  embedMock.mockImplementation(async (texts: string[]) => texts.map(vector));
  generate.mockImplementation(async (req) =>
    req.validate({ answer: "Inception is about a heist inside dreams.", decisions: [{ movie: 1, reason: "dreams", fits: true }] })
  );
});

afterAll(disconnectTestDb);

const search = (query: string) => request(app).get(`/movies/search${query}`).set(...alice.auth);

describe("GET /movies/search", () => {
  it("requires auth", async () => {
    const res = await request(app).get("/movies/search?q=dreams");
    expect(res.status).toBe(401);
  });

  it.each([
    ["missing q", ""],
    ["too short q", "?q=a"],
    ["too long q", `?q=${"x".repeat(301)}`],
    ["bad limit", "?q=dreams&limit=0"],
    ["limit above max", "?q=dreams&limit=999"],
    ["bad year", "?q=dreams&year=abc"],
  ])("returns 400 for %s", async (_label, query) => {
    const res = await search(query);
    expect(res.status).toBe(400);
    expect(vectorSearch).not.toHaveBeenCalled();
  });

  it("embeds movies that have no embedding yet, then answers from the vector hits", async () => {
    const movie = await Movie.create({ title: "Inception", year: 2010, plot: "Dream heist." });
    vectorSearch.mockResolvedValue([{ _id: movie._id, title: "Inception", year: 2010, score: 0.8 }]);

    const res = await search("?q=a%20heist%20in%20dreams&year=2010&limit=3");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({
      query: "a heist in dreams",
      answer: "Inception is about a heist inside dreams.",
      citedIds: [String(movie._id)],
      results: [{ _id: String(movie._id), title: "Inception", year: 2010, score: 0.8, cited: true }],
      model: config.ollamaModel,
      embedModel: config.ollamaEmbedModel,
    });
    expect(vectorSearch).toHaveBeenCalledWith(expect.any(Array), { limit: 3, year: 2010, genre: undefined });

    // The catch-up embedding was stored, and is never exposed by the API.
    const stored = await Movie.findById(movie._id).select("+embedding +embeddingHash").lean();
    expect(stored?.embedding).toHaveLength(config.embedDimensions);
    expect(stored?.embeddingHash).toEqual(expect.any(String));
    const got = await request(app).get(`/movies/${movie._id}`);
    expect(got.body).not.toHaveProperty("embedding");
    expect(got.body).not.toHaveProperty("embeddingHash");
  });

  it("does not re-embed movies that are up to date", async () => {
    await Movie.create({ title: "Inception" });
    vectorSearch.mockResolvedValue([]);
    await search("?q=dreams");
    embedMock.mockClear();

    await search("?q=dreams");

    // Only the query was embedded.
    expect(embedMock).toHaveBeenCalledTimes(1);
    expect(embedMock).toHaveBeenCalledWith(["search_query: dreams"]);
  });

  it("with answer=false skips the LLM", async () => {
    vectorSearch.mockResolvedValue([]);
    const res = await search("?q=dreams&answer=false");
    expect(res.status).toBe(200);
    expect(res.body.answer).toBeNull();
    expect(generate).not.toHaveBeenCalled();
  });

  it("returns 503 when MongoDB has no vector search", async () => {
    vectorSearch.mockRejectedValue(new SearchUnavailableError("Vector search needs MongoDB with mongot"));
    const res = await search("?q=dreams");
    expect(res.status).toBe(503);
    expect(res.body.error).toMatch(/mongot/);
  });

  it("is not shadowed by GET /movies/:id", async () => {
    const res = await request(app).get("/movies/search");
    expect(res.status).toBe(401); // the search route (auth), not a 404 for id "search"
  });
});
