import {
  MAX_EMBED_CAST,
  buildMovieEmbeddingText,
  buildQueryEmbeddingText,
  computeEmbeddingHash,
} from "../../src/search/movieText";

describe("buildMovieEmbeddingText", () => {
  it("uses the nomic document prefix and includes every searchable field", () => {
    const text = buildMovieEmbeddingText({
      title: "Inception",
      year: 2010,
      director: "Christopher Nolan",
      genre: "Sci-Fi",
      description: "A thief who steals secrets through dreams.",
      plot: "Cobb is offered a chance at redemption.",
      cast: [{ actor: "Leonardo DiCaprio", role: "Dom Cobb" }, { actor: "Elliot Page" }],
    });
    expect(text.startsWith("search_document: Inception (2010)")).toBe(true);
    expect(text).toContain("Directed by Christopher Nolan.");
    expect(text).toContain("Genre: Sci-Fi.");
    expect(text).toContain("steals secrets through dreams");
    expect(text).toContain("chance at redemption");
    expect(text).toContain("Cast: Leonardo DiCaprio as Dom Cobb, Elliot Page.");
  });

  it("works with only a title and caps the cast", () => {
    expect(buildMovieEmbeddingText({ title: "Untitled" })).toBe("search_document: Untitled");
    const cast = Array.from({ length: MAX_EMBED_CAST + 5 }, (_, i) => ({ actor: `Actor${i}` }));
    const text = buildMovieEmbeddingText({ title: "Big", cast });
    expect(text).toContain(`Actor${MAX_EMBED_CAST - 1}.`);
    expect(text).not.toContain(`Actor${MAX_EMBED_CAST},`);
  });
});

describe("buildQueryEmbeddingText", () => {
  it("uses the nomic query prefix", () => {
    expect(buildQueryEmbeddingText("  dream heist ")).toBe("search_query: dream heist");
  });
});

describe("computeEmbeddingHash", () => {
  it("changes with the text and with the model", () => {
    const base = computeEmbeddingHash("text", "m1");
    expect(computeEmbeddingHash("text", "m1")).toBe(base);
    expect(computeEmbeddingHash("text2", "m1")).not.toBe(base);
    expect(computeEmbeddingHash("text", "m2")).not.toBe(base);
  });
});
