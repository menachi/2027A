/**
 * 4. Evaluator: judges the picks it did not choose, and has no tools. The code checks the facts
 * (the length), the model judges the taste of each person, and the code decides: a movie passes
 * when it is good enough for everybody.
 */
import type { TonightRun } from "../../agent/run";
import { LlmBadResponseError } from "../../llm/errors";
import { EVALUATOR_PROMPT, buildEvaluatorPrompt, evaluatorSchema, personKey } from "../prompts";
import { runAgent } from "../runAgent";
import type { NightState } from "../state";
import { isShortEnough } from "../tools";
import type { Choice, NightMovie, Person } from "../types";

const MIN_FIT = 3;

interface Judgement {
  reason: string;
  fit: number;
}

interface Review {
  // One per movie that was judged: the movie, and what the evaluator thinks for each person.
  choices: Choice[];
  feedback: string;
}

export const evaluatorAgent = (s: NightState) =>
  runAgent({ agent: "evaluator", request: s.request, userId: s.organizer.id, tools: {} }, async (run) => {
    // Facts are checked by code.
    const shortEnough = s.picks.filter((movie) => isShortEnough(movie, s.maxMinutes));
    const tooLong = s.picks.filter((movie) => !shortEnough.includes(movie));
    if (tooLong.length > 0) {
      await run.guard("length-check", `Over ${s.maxMinutes} minutes: ${tooLong.map(titleWithLength).join(", ")}`);
    }

    // Taste is judged by the model.
    const review = shortEnough.length > 0 ? await judge(run, shortEnough, s) : { choices: [], feedback: "" };
    const choice = bestForEveryone(review.choices);
    if (choice) return { verdict: "pass" as const, choice, feedback: "" };

    const feedback = [tooLong.length > 0 ? `Too long: use filter_movies with max_minutes ${s.maxMinutes}.` : "", review.feedback];
    return {
      verdict: "fail" as const,
      choice: null,
      feedback: feedback.filter(Boolean).join(" "),
      rejectedIds: s.picks.map((movie) => movie.id),
    };
  });

/** The movie that is best for its least happy person; between equals, the higher total. */
export const bestForEveryone = (choices: Choice[]): Choice | null => {
  const fits = (choice: Choice) => choice.reasons.map((reason) => reason.fit ?? 0);
  const lowest = (choice: Choice) => Math.min(...fits(choice));
  const total = (choice: Choice) => fits(choice).reduce((sum, fit) => sum + fit, 0);

  const passed = choices.filter((choice) => lowest(choice) >= MIN_FIT);
  passed.sort((a, b) => lowest(b) - lowest(a) || total(b) - total(a));
  return passed[0] ?? null;
};

const titleWithLength = (movie: NightMovie) => `${movie.title} (${movie.runtime ?? "unknown"} min)`;

const judge = (run: TonightRun, movies: NightMovie[], s: NightState): Promise<Review> =>
  run.askJson({
    name: "judge",
    reason: "How well does each movie fit each person?",
    system: EVALUATOR_PROMPT,
    user: buildEvaluatorPrompt(movies, s),
    schema: evaluatorSchema(movies.length, s.people),
    validate: (value) => validateReview(value, movies, s.people),
    describe: ({ choices, feedback }) => ({
      summary: choices.map(({ movie, reasons }) => `${movie.title} ${reasons.map((reason) => reason.fit).join("/")}`).join(", "),
      output: { people: s.people.map((person) => person.name), choices, feedback },
    }),
  });

/** A movie without a judgement for every person is dropped: it can't pass by accident. */
export const validateReview = (value: unknown, movies: NightMovie[], people: Person[]): Review => {
  const { decisions, feedback } = (value ?? {}) as Record<string, unknown>;
  if (!Array.isArray(decisions)) throw new LlmBadResponseError('LLM output field "decisions" must be an array');

  const choices = new Map<string, Choice>();
  for (const decision of decisions as Record<string, unknown>[]) {
    const movie = movies[Number(decision?.movie) - 1];
    if (!movie || choices.has(movie.id)) continue;
    const judgements = people.map((_person, i) => decision[personKey(i)]);
    if (!judgements.every(isJudgement)) continue;
    const reasons = people.map(({ name }, i) => ({ name, reason: judgements[i].reason.trim(), fit: judgements[i].fit }));
    choices.set(movie.id, { movie, reasons });
  }
  if (choices.size === 0) throw new LlmBadResponseError("LLM judged none of the movies");
  return { choices: [...choices.values()], feedback: typeof feedback === "string" ? feedback.trim().slice(0, 400) : "" };
};

const isJudgement = (value: unknown): value is Judgement => {
  const { reason, fit } = (value ?? {}) as Record<string, unknown>;
  return typeof reason === "string" && typeof fit === "number" && fit >= 1 && fit <= 5;
};
