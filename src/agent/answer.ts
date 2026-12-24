/**
 * The last step of all three strategies: pick from the candidates the strategy collected. The
 * model scores numbered candidates, so it can't recommend a movie that isn't in the catalog, and
 * the code (not the prompt) makes sure no movie the user has seen gets through.
 */
import config from "../config";
import { LlmBadResponseError } from "../llm/errors";
import { generateJson, type LlmExchange } from "../llm/ollama.client";
import { getWatchHistory } from "../services/watchHistory.service";
import { ANSWER_SYSTEM_PROMPT, TARGET_PICKS, answerSchema, buildAnswerPrompt } from "./prompts";
import { jsonAttributes, type TonightRun } from "./run";
import type { AgentMovie, Pick, TonightResult } from "./types";

export const MAX_ANSWER_CANDIDATES = 8;
const MIN_REQUEST_FIT = 3;

export interface AnswerOutput {
  decisions: { movie: number; reason: string; requestFit: number; tasteFit: number }[];
  question: string | null;
}

/**
 * Checks the model's JSON. Unknown and repeated movie numbers are dropped. `tasteOnly`: the user
 * left the request empty, so it is open whatever the model says.
 */
export const validateAnswer = (value: unknown, candidateCount: number, tasteOnly = false): AnswerOutput => {
  const { open_request: open, decisions, question } = (value ?? {}) as Record<string, unknown>;
  if (!Array.isArray(decisions)) throw new LlmBadResponseError('LLM output field "decisions" must be an array');
  const seen = new Set<number>();
  const valid: AnswerOutput["decisions"] = [];
  for (const d of decisions) {
    const { movie, reason, request_fit: requestFit, taste_fit: tasteFit } = (d ?? {}) as Record<string, unknown>;
    if (typeof movie !== "number" || !Number.isInteger(movie) || movie < 1 || movie > candidateCount || seen.has(movie)) continue;
    if (typeof reason !== "string" || !reason.trim() || typeof requestFit !== "number" || typeof tasteFit !== "number") continue;
    seen.add(movie);
    // An open request ("something I'd like") is fulfilled by the user's taste alone.
    valid.push({ movie, reason: reason.trim(), requestFit: tasteOnly || open === true ? tasteFit : requestFit, tasteFit });
  }
  if (valid.length === 0) throw new LlmBadResponseError("LLM judged none of the candidates");
  return { decisions: valid, question: typeof question === "string" && question.trim() ? question.trim() : null };
};

/** Candidates for the answer: the ones whose reviews were checked first, then in found order. */
export const answerCandidates = (run: TonightRun): AgentMovie[] => {
  const all = run.state.candidates();
  const checked = (m: AgentMovie) => run.state.reviews.has(String(m._id));
  return [...all.filter(checked), ...all.filter((m) => !checked(m))].slice(0, MAX_ANSWER_CANDIDATES);
};

type Answer = Omit<TonightResult, "strategy" | "request" | "steps" | "stopReason" | "usage" | "model">;

const noPicks = (question: string | null, message: string): Answer => ({
  outcome: question ? "question" : "none",
  message,
  picks: [],
  question,
});

/** `question`: what the strategy itself wants to ask when it found nothing to recommend. */
export const composeAnswer = async (run: TonightRun, question: string | null = null): Promise<Answer> => {
  const { state } = run;

  // Safety net: if the strategy never looked at the history, the code does, and hides what was
  // seen. It is recorded, so the evals still see that the strategy forgot.
  if (state.history === null && state.found.size > 0) {
    const history = await getWatchHistory(run.userId);
    const before = state.candidates().length;
    state.history = history;
    const hidden = before - state.candidates().length;
    await run.guard("seen-movies-guard", `get_watch_history was never called; the code hid ${hidden} already seen`, {
      hidden: state.rejected().filter((r) => r.reason === "already seen").map((r) => r.title),
    });
  }

  const candidates = answerCandidates(run);
  if (candidates.length === 0) {
    const allSeen = state.found.size > 0 && state.rejected().every((r) => r.reason === "already seen");
    return noPicks(
      question,
      allSeen ? "You have already seen every movie I found for this." : "I found no movie in the catalog that fits this request."
    );
  }

  const output = await run.llm<AnswerOutput, LlmExchange>(
    { name: "answer", decidedBy: "code", reason: "Pick from the candidates that are left" },
    jsonAttributes,
    (onExchange) =>
      generateJson({
        model: config.agentModel,
        system: ANSWER_SYSTEM_PROMPT,
        user: buildAnswerPrompt({ request: run.request, taste: state.taste, filter: state.filter, candidates, reviews: state.reviews }),
        schema: answerSchema(candidates.length),
        validate: (value) => validateAnswer(value, candidates.length, run.tasteOnly),
        onExchange,
      }),
    (o) => ({
      summary: `Scored ${o.decisions.length}: ${o.decisions.map((d) => `${candidates[d.movie - 1].title} ${d.requestFit}/${d.tasteFit}`).join(", ")} (request/taste)`,
      output: o.decisions.map((d) => ({ title: candidates[d.movie - 1].title, requestFit: d.requestFit, tasteFit: d.tasteFit, reason: d.reason })),
    })
  );

  const picks: Pick[] = output.decisions
    .filter((d) => d.requestFit >= MIN_REQUEST_FIT)
    // What was asked for tonight counts double; the usual taste decides between similar fits.
    .sort((a, b) => 2 * b.requestFit + b.tasteFit - (2 * a.requestFit + a.tasteFit) || a.movie - b.movie)
    .slice(0, TARGET_PICKS)
    .map(({ movie, reason, requestFit, tasteFit }) => {
      const m = candidates[movie - 1];
      return { _id: String(m._id), title: m.title, year: m.year, genre: m.genre, averageRating: m.averageRating, reason, requestFit, tasteFit };
    });
  const ask = picks.length < TARGET_PICKS ? (output.question ?? question) : null;
  if (picks.length === 0) return noPicks(ask, "None of the movies I found really fits this request.");
  // Taste alone, but nothing is known about it yet: say so instead of pretending.
  const noTaste = run.tasteOnly && !state.taste?.rated;
  return {
    outcome: "recommendations",
    message: noTaste
      ? "I don't know your taste yet, so these are general picks. Rate a few movies in your diary to get personal ones."
      : picks.length === TARGET_PICKS
        ? `Here are ${TARGET_PICKS} movies for tonight.`
        : `Only ${picks.length} movie${picks.length === 1 ? "" : "s"} you haven't seen fit${picks.length === 1 ? "s" : ""} this request.`,
    picks,
    question: ask,
  };
};
