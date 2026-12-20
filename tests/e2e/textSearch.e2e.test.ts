import request from "supertest";

// No Ollama and no mongot needed: the LLM client and the $search stage are mocked.
jest.mock("../../src/llm/ollama.client", () => ({ embed: jest.fn(), generateJson: jest.fn() }));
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
import { textSearchMovies } from "../../src/search/textSearch";
import { connectTestDb, disconnectTestDb } from "./db";
import { registerUser } from "./helpers";

const generate = generateJson as jest.Mock;
const textSearch = textSearchMovies as jest.Mock;

let alice: Awaited<ReturnType<typeof registerUser>>;

beforeAll(async () => {
  await connectTestDb();
  await User.deleteMany({});
  alice = await registerUser("alice-text@example.com");
});

beforeEach(async () => {
  await Movie.deleteMany({});
  jest.clearAllMocks();
  generate.mockImplementation(async (req) =>
    req.validate({ answer: "Heat stars Al Pacino.", decisions: [{ movie: 1, reason: "Pacino", fits: true }] })
  );
});

afterAll(disconnectTestDb);

const textSearchApi = (query: string) => request(app).get(`/movies/search/text${query}`).set(...alice.auth);

describe("GET /movies/search/text", () => {
  it("requires auth and validates like the other searches", async () => {
    expect((await request(app).get("/movies/search/text?q=heat")).status).toBe(401);
    expect((await textSearchApi("?q=a")).status).toBe(400);
    expect(textSearch).not.toHaveBeenCalled();
  });

  it("answers from the keyword hits without embedding anything", async () => {
    const heat = await Movie.create({ title: "Heat", year: 1995 });
    textSearch.mockResolvedValue([{ _id: heat._id, title: "Heat", year: 1995, score: 9.04 }]);

    const res = await textSearchApi("?q=Al%20Pacino&year=1995&limit=3");

    expect(res.status).toBe(200);
    expect(textSearch).toHaveBeenCalledWith("Al Pacino", { limit: 3, year: 1995, genre: undefined });
    expect(res.body).toEqual({
      mode: "text",
      query: "Al Pacino",
      answer: "Heat stars Al Pacino.",
      citedIds: [String(heat._id)],
      results: [{ _id: String(heat._id), title: "Heat", year: 1995, score: 9.04, cited: true }],
      model: config.ollamaModel,
    });
    // No catch-up embedding and no query embedding: the text search never calls the embedder.
    expect(embed).not.toHaveBeenCalled();
  });

  it("returns 503 when MongoDB has no search", async () => {
    textSearch.mockRejectedValue(new SearchUnavailableError("needs MongoDB with mongot"));
    expect((await textSearchApi("?q=heat")).status).toBe(503);
  });
});
