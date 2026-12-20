import { Types } from "mongoose";

jest.mock("../../src/llm/ollama.client", () => ({ embed: jest.fn(), generateJson: jest.fn() }));
jest.mock("../../src/search/vectorSearch", () => ({
  ...jest.requireActual("../../src/search/vectorSearch"),
  vectorSearchMovies: jest.fn(),
}));
jest.mock("../../src/services/movieEmbedding.service", () => ({
  embedMissingMovies: jest.fn().mockResolvedValue({ embedded: 0, skipped: 0 }),
}));

import config from "../../src/config";
import { embed, generateJson } from "../../src/llm/ollama.client";
import { vectorSearchMovies } from "../../src/search/vectorSearch";
import { embedMissingMovies } from "../../src/services/movieEmbedding.service";
import { searchMovies } from "../../src/services/movieSearch.service";

const embedMock = embed as jest.Mock;
const generate = generateJson as jest.Mock;
const vectorSearch = vectorSearchMovies as jest.Mock;

const hit = (title: string, score: number) => ({
  _id: new Types.ObjectId(),
  title,
  year: 2010,
  plot: "secret plot",
  cast: [{ actor: "A" }],
  score,
});

const params = { q: "dream heist", limit: 5, answer: true };

beforeEach(() => {
  jest.clearAllMocks();
  embedMock.mockResolvedValue([[0.1, 0.2]]);
  // Runs the real validator on a canned model output, like the real client does.
  generate.mockImplementation(async (req) => req.validate({ answer: "Inception fits: a dream heist.", decisions: [{ movie: 1, reason: "dreams", fits: true }, { movie: 2, reason: "space", fits: false }] }));
});

describe("searchMovies", () => {
  it("embeds the query with the query prefix, retrieves, and answers from the hits", async () => {
    const inception = hit("Inception", 0.9);
    const other = hit("Interstellar", config.searchMinScore + 0.01);
    vectorSearch.mockResolvedValue([inception, other]);

    const result = await searchMovies({ ...params, year: 2010, genre: "Sci-Fi" });

    expect(embedMissingMovies).toHaveBeenCalled();
    expect(embedMock).toHaveBeenCalledWith(["search_query: dream heist"]);
    expect(vectorSearch).toHaveBeenCalledWith([0.1, 0.2], { limit: 5, year: 2010, genre: "Sci-Fi" });
    expect(generate.mock.calls[0][0].user).toContain("[1] Inception (2010)");
    expect(result).toEqual({
      query: "dream heist",
      answer: "Inception fits: a dream heist.",
      citedIds: [String(inception._id)],
      results: [
        expect.objectContaining({ _id: String(inception._id), title: "Inception", score: 0.9, cited: true }),
        expect.objectContaining({ title: "Interstellar", cited: false }),
      ],
      model: config.ollamaModel,
      embedModel: config.ollamaEmbedModel,
    });
    // Plot and cast go to the LLM, not to the client.
    expect(result.results[0]).not.toHaveProperty("plot");
    expect(result.results[0]).not.toHaveProperty("cast");
  });

  it("drops hits below the minimum score and skips the LLM when nothing is left", async () => {
    vectorSearch.mockResolvedValue([hit("Weak", config.searchMinScore - 0.01)]);

    const result = await searchMovies(params);

    expect(result.results).toEqual([]);
    expect(result.answer).toBeNull();
    expect(result.model).toBeNull();
    expect(generate).not.toHaveBeenCalled();
  });

  it("with answer=false returns the ranked matches without calling the LLM", async () => {
    vectorSearch.mockResolvedValue([hit("Inception", 0.8)]);

    const result = await searchMovies({ ...params, answer: false });

    expect(generate).not.toHaveBeenCalled();
    expect(result.answer).toBeNull();
    expect(result.citedIds).toEqual([]);
    expect(result.results).toHaveLength(1);
  });

  it("propagates LLM errors", async () => {
    vectorSearch.mockResolvedValue([hit("Inception", 0.8)]);
    generate.mockRejectedValue(new Error("down"));
    await expect(searchMovies(params)).rejects.toThrow("down");
  });
});
