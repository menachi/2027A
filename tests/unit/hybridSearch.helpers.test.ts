import { reciprocalRankFusion, RRF_K } from "../../src/search/rankFusion";
import { containedIn, movieTextIndexDefinition } from "../../src/search/textIndex";
import { TEXT_BOOSTS, buildTextSearchPipeline } from "../../src/search/textSearch";

describe("reciprocalRankFusion", () => {
  const key = (s: string) => s;

  it("scores weight / (k + rank) per list and sums them", () => {
    const fused = reciprocalRankFusion(
      [
        { name: "vector", weight: 1, items: ["a", "b"] },
        { name: "text", weight: 1, items: ["b", "c"] },
      ],
      key
    );
    expect(fused.map((f) => f.item)).toEqual(["b", "a", "c"]);
    const b = fused[0];
    expect(b.score).toBeCloseTo(1 / (RRF_K + 2) + 1 / (RRF_K + 1));
    expect(b.ranks).toEqual({
      vector: { rank: 2, contribution: 1 / (RRF_K + 2) },
      text: { rank: 1, contribution: 1 / (RRF_K + 1) },
    });
    expect(fused[2].ranks).toEqual({ text: { rank: 2, contribution: 1 / (RRF_K + 2) } });
  });

  it("an item found by both lists beats the top of only one", () => {
    const fused = reciprocalRankFusion(
      [
        { name: "vector", weight: 1, items: ["only-vector", "both"] },
        { name: "text", weight: 1, items: ["only-text", "both"] },
      ],
      key
    );
    expect(fused[0].item).toBe("both");
  });

  it("weights tilt the fusion; ties keep the first list's order", () => {
    const lists = (w: number) => [
      { name: "vector", weight: 1, items: ["v"] },
      { name: "text", weight: w, items: ["t"] },
    ];
    expect(reciprocalRankFusion(lists(1), key).map((f) => f.item)).toEqual(["v", "t"]);
    expect(reciprocalRankFusion(lists(2), key).map((f) => f.item)).toEqual(["t", "v"]);
  });

  it("handles empty lists and duplicates within a list", () => {
    expect(reciprocalRankFusion([{ name: "x", weight: 1, items: [] }], key)).toEqual([]);
    const fused = reciprocalRankFusion([{ name: "x", weight: 1, items: ["a", "a"] }], key);
    expect(fused).toHaveLength(1);
    expect(fused[0].ranks.x.rank).toBe(1);
  });
});

describe("buildTextSearchPipeline", () => {
  it("boosts title and people over prose, and applies the filters", () => {
    const [search, limit, project] = buildTextSearchPipeline("Al Pacino", { limit: 20, year: 1995, genre: "Crime" }) as [
      { $search: { index: string; compound: { should: { text: { path: unknown; score: unknown } }[]; filter: unknown } } },
      unknown,
      { $project: Record<string, unknown> },
    ];
    expect(search.$search.index).toBe("movie_text_index");
    expect(search.$search.compound.should.map((c) => [c.text.path, c.text.score])).toEqual([
      ["title", { boost: { value: TEXT_BOOSTS.title } }],
      [["director", "cast.actor"], { boost: { value: TEXT_BOOSTS.people } }],
      [["description", "plot", "cast.role", "genre"], { boost: { value: TEXT_BOOSTS.prose } }],
    ]);
    expect(search.$search.compound.filter).toEqual([
      { equals: { path: "year", value: 1995 } },
      { equals: { path: "genre", value: "Crime" } },
    ]);
    expect(limit).toEqual({ $limit: 20 });
    expect(project.$project.score).toEqual({ $meta: "searchScore" });
  });

  it("has no filter clause without year/genre", () => {
    const [search] = buildTextSearchPipeline("dreams", { limit: 5 }) as [{ $search: { compound: object } }];
    expect(search.$search.compound).not.toHaveProperty("filter");
  });
});

describe("containedIn (text index definition check)", () => {
  it("ignores defaults Atlas adds and array order", () => {
    const wanted = movieTextIndexDefinition();
    const stored = JSON.parse(JSON.stringify(wanted));
    stored.mappings.fields.title.norms = "include";
    stored.mappings.fields.genre.reverse();
    expect(containedIn(wanted, stored)).toBe(true);
  });

  it("detects a changed or missing value", () => {
    const wanted = movieTextIndexDefinition();
    const stored = JSON.parse(JSON.stringify(wanted));
    stored.analyzers[0].tokenFilters[2].tokens.pop();
    expect(containedIn(wanted, stored)).toBe(false);
    expect(containedIn(wanted, { mappings: wanted.mappings })).toBe(false);
  });
});
