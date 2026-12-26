// The decisions that code makes in the movie night: routing, choosing, and checking the model's JSON.
jest.mock("../../src/llm/ollama.client", () => ({ generateJson: jest.fn(), chatWithTools: jest.fn() }));

import { filterMismatch } from "../../src/agent/state";
import { bestForEveryone, validateReview } from "../../src/movieNight/agents/evaluator";
import { nextStep } from "../../src/movieNight/approaches/supervisorCode";
import { allowedMoves } from "../../src/movieNight/approaches/supervisorLlm";
import { buildTastePrompt } from "../../src/movieNight/prompts";
import { candidateToolSpecs, isShortEnough } from "../../src/movieNight/tools";
import type { Choice, NightMovie } from "../../src/movieNight/types";
import { buildTasteProfile, type HistoryItem } from "../../src/services/watchHistory.service";

const movie = (title: string): NightMovie => ({ id: title, title, averageRating: null });
const people = [{ id: "1", name: "Me" }, { id: "2", name: "Dana" }];
const picks = [movie("Up"), movie("Coco")];

describe("who works next", () => {
  const state = (picks: NightMovie[], verdict: "none" | "pass" | "fail") => ({ picks, verdict, feedback: "" });

  it.each([
    ["no picks", state([], "none"), "candidates", ["candidates"]],
    ["new picks", state(picks, "none"), "evaluator", ["evaluator", "candidates"]],
    ["picks that failed", state(picks, "fail"), "candidates", ["candidates"]],
    ["a movie that passed", state(picks, "pass"), "invite", ["invite", "candidates"]],
  ])("%s", (_name, s, next, allowed) => {
    expect(nextStep(s).next).toBe(next);
    expect(allowedMoves(s)).toEqual(allowed);
  });
});

describe("bestForEveryone", () => {
  const choice = (title: string, ...fits: number[]): Choice => ({ movie: movie(title), reasons: fits.map((fit, i) => ({ name: `p${i}`, reason: "", fit })) });

  it("prefers the movie whose least happy person is happiest, then the higher total", () => {
    expect(bestForEveryone([choice("A", 5, 5, 3), choice("B", 4, 4, 4)])!.movie.title).toBe("B");
    expect(bestForEveryone([choice("A", 4, 4), choice("B", 4, 5)])!.movie.title).toBe("B");
  });

  it("passes nothing that one person won't enjoy", () => {
    expect(bestForEveryone([choice("A", 5, 5, 2)])).toBeNull();
    expect(bestForEveryone([])).toBeNull();
  });
});

describe("validateReview", () => {
  const good = { reason: "ok", fit: 4 };

  it("drops unknown movies, repeats, and movies without a judgement for everybody", () => {
    const decisions = [{ movie: 1, p1: good, p2: good }, { movie: 1, p1: good, p2: good }, { movie: 9, p1: good, p2: good }, { movie: 2, p1: good }];
    const { choices } = validateReview({ decisions, feedback: "x" }, picks, people);
    expect(choices.map((choice) => choice.movie.title)).toEqual(["Up"]);
    expect(choices[0].reasons.map((reason) => reason.name)).toEqual(["Me", "Dana"]);
  });

  it("rejects an unusable reply", () => {
    for (const reply of [null, {}, { decisions: "x" }, { decisions: [] }, { decisions: [{ movie: 1, p1: good, p2: { reason: "ok", fit: 9 } }] }]) {
      expect(() => validateReview(reply, picks, people)).toThrow();
    }
  });
});

describe("the length limit", () => {
  it("an unknown length doesn't pass a limit", () => {
    expect(isShortEnough({ runtime: 120 }, 120)).toBe(true);
    expect(isShortEnough({ runtime: 121 }, 120)).toBe(false);
    expect(isShortEnough({}, 120)).toBe(false);
    expect(isShortEnough({}, null)).toBe(true);
    expect(filterMismatch({ runtime: 121 } as never, { max_minutes: 120 })).toMatch(/length 121 is over 120/);
  });

  it("only the movie night's filter_movies offers it to the model", () => {
    const specs = candidateToolSpecs(["Comedy"]);
    expect(specs.map((spec) => spec.function.name)).toEqual(["search_movies", "filter_movies", "summarize_reviews"]);
    expect(specs[1].function.parameters).toHaveProperty("properties.max_minutes");
    expect(specs[1].function.description).toContain("maximum length");
  });
});

it("the taste agent's prompt has the notes but no movie title", () => {
  const history: HistoryItem[] = [
    { movie: { _id: "1", title: "Heat", genre: "Crime" }, watchedAt: new Date(), rating: 4, opinion: "liked", note: "Heat is too violent", source: "diary" },
  ];
  const prompt = buildTastePrompt(buildTasteProfile(history), history);
  expect(prompt).toContain("Likes genres: Crime");
  expect(prompt).toContain("on a Crime they liked: the movie is too violent");
  expect(prompt).not.toContain("Heat");
});
