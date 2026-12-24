import { MAX_CAST } from "../../src/models/movie.model";
import { SEED_MOVIES, SEED_USERS } from "../../scripts/seed-data";
import { MOVIELENS_MOVIES, MOVIELENS_VIEWERS } from "../../scripts/seed-movielens";

const key = (m: { title: string; year?: number }) => `${m.title}|${m.year}`;

describe("MovieLens seed data", () => {
  const catalog = [...SEED_MOVIES, ...MOVIELENS_MOVIES];

  it("adds movies that aren't in the hand-written catalog, once each", () => {
    expect(new Set(catalog.map(key)).size).toBe(catalog.length);
  });

  it("has complete movies that fit the model, each with its Wikipedia article", () => {
    for (const m of MOVIELENS_MOVIES) {
      expect(m.director && m.genre).toBeTruthy();
      expect(m.description.length).toBeGreaterThan(40);
      expect(m.description.length).toBeLessThanOrEqual(1000);
      expect(m.plot.length).toBeLessThanOrEqual(10000);
      expect(m.cast.length).toBeLessThanOrEqual(MAX_CAST);
      expect(m.source).toMatch(/^https:\/\/en\.wikipedia\.org\/wiki\//);
      // Left-over wiki markup
      expect(m.description + m.plot).not.toMatch(/\{\{|\}\}|\[\[|\]\]|<ref/);
    }
  });

  it("uses the same genre names as the hand-written catalog", () => {
    const ours = new Set(SEED_MOVIES.map((m) => m.genre));
    expect([...new Set(MOVIELENS_MOVIES.map((m) => m.genre))].filter((g) => !ours.has(g))).toEqual([]);
  });

  it("has 100 viewers with valid ratings of movies in the catalog, one per movie", () => {
    const known = new Set(catalog.map(key));
    const emails = [...SEED_USERS, ...MOVIELENS_VIEWERS].map((u) => u.email);
    expect(MOVIELENS_VIEWERS).toHaveLength(100);
    expect(new Set(emails).size).toBe(emails.length);
    for (const { entries } of MOVIELENS_VIEWERS) {
      expect(entries.length).toBeGreaterThan(5);
      expect(new Set(entries.map(key)).size).toBe(entries.length);
      for (const e of entries) {
        expect(known.has(key(e))).toBe(true);
        expect([1, 2, 3, 4, 5]).toContain(e.rating);
        expect(e.at.getFullYear()).toBeGreaterThan(1994);
      }
    }
  });

  it("attaches every sample review to a rating", () => {
    const texts = MOVIELENS_VIEWERS.flatMap((v) => v.entries.flatMap((e) => (e.text ? [e.text] : [])));
    expect(texts.length).toBeGreaterThan(500);
    expect(texts.every((t) => t.length <= 2000)).toBe(true);
  });
});
