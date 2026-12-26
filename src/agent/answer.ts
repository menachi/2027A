/**
 * The last step of all three strategies: pick from the candidates the strategy collected. The
 * model scores numbered candidates, so it can't recommend a movie that isn't in the catalog, and
 * the code (not the prompt) makes sure no movie the user has seen gets through.
 */
import { LlmBadResponseError } from "../llm/errors";
import { getWatchHistory } from "../services/watchHistory.service";
import { ANSWER_SYSTEM_PROMPT, TARGET_PICKS, answerSchema, buildAnswerPrompt } from "./prompts";
import type { TonightRun } from "./run";
import type { AgentMovie, Pick, TonightResult } from "./types";

export const MAX_ANSWER_CANDIDATES = 8;
const MIN_REQUEST_FIT = 3;

/** The model's judgement of one candidate. */
interface Decision {
  movie: number; // the candidate's number in the prompt, from 1
  reason: string;
  requestFit: number;
  tasteFit: number;
}

export interface AnswerOutput {
  decisions: Decision[];
  question: string | null;
}

type Answer = Omit<TonightResult, "strategy" | "request" | "steps" | "stopReason" | "usage" | "model">;

/** `strategyQuestion`: what the strategy itself wants to ask when it found nothing to recommend. */
export const composeAnswer = async (run: TonightRun, strategyQuestion: string | null = null): Promise<Answer> => {
  const historyWasForgotten = run.state.history === null && run.state.found.size > 0;
  if (historyWasForgotten) await hideSeenMovies(run);

  const candidates = answerCandidates(run);
  if (candidates.length === 0) return noPicks(whyNoCandidates(run), strategyQuestion);

  const { decisions, question } = await scoreCandidates(run, candidates);
  const picks = choosePicks(decisions, candidates);

  // A question is only worth asking when there is room for more picks.
  const questionToAsk = picks.length < TARGET_PICKS ? (question ?? strategyQuestion) : null;
  if (picks.length === 0) return noPicks("None of the movies I found really fits this request.", questionToAsk);
  return { outcome: "recommendations", message: picksMessage(run, picks.length), picks, question: questionToAsk };
};

/**
 * Safety net: the strategy never looked at the history, so the code does, and hides what was seen.
 * It is recorded, so the evals still see that the strategy forgot.
 */
const hideSeenMovies = async (run: TonightRun): Promise<void> => {
  const { state } = run;
  const history = await getWatchHistory(run.userId);
  const before = state.candidates().length;
  state.history = history;
  const hidden = before - state.candidates().length;

  const seenTitles = state.rejected().filter((movie) => movie.reason === "already seen").map((movie) => movie.title);
  await run.guard("seen-movies-guard", `get_watch_history was never called; the code hid ${hidden} already seen`, { hidden: seenTitles });
};

/** Candidates for the answer: the ones whose reviews were checked first, then in found order. */
export const answerCandidates = (run: TonightRun): AgentMovie[] => {
  const candidates = run.state.candidates();
  const wasChecked = (movie: AgentMovie) => run.state.reviews.has(String(movie._id));
  const checked = candidates.filter((movie) => wasChecked(movie));
  const unchecked = candidates.filter((movie) => !wasChecked(movie));
  return [...checked, ...unchecked].slice(0, MAX_ANSWER_CANDIDATES);
};

// ---------- the model scores ----------

const scoreCandidates = (run: TonightRun, candidates: AgentMovie[]): Promise<AnswerOutput> => {
  const { taste, filter, reviews } = run.state;
  const titleOf = (decision: Decision) => candidates[decision.movie - 1].title;

  return run.askJson({
    name: "answer",
    reason: "Pick from the candidates that are left",
    system: ANSWER_SYSTEM_PROMPT,
    user: buildAnswerPrompt({ request: run.request, taste, filter, candidates, reviews }),
    schema: answerSchema(candidates.length),
    validate: (value) => validateAnswer(value, candidates.length, run.tasteOnly),
    describe: ({ decisions }) => {
      const scores = decisions.map((d) => `${titleOf(d)} ${d.requestFit}/${d.tasteFit}`);
      return {
        summary: `Scored ${decisions.length}: ${scores.join(", ")} (request/taste)`,
        output: decisions.map((d) => ({ title: titleOf(d), requestFit: d.requestFit, tasteFit: d.tasteFit, reason: d.reason })),
      };
    },
  });
};

/**
 * Checks the model's JSON. Unknown and repeated movie numbers are dropped. `tasteOnly`: the user
 * left the request empty, so it is open whatever the model says.
 */
export const validateAnswer = (value: unknown, candidateCount: number, tasteOnly = false): AnswerOutput => {
  const reply = (value ?? {}) as Record<string, unknown>;
  if (!Array.isArray(reply.decisions)) throw new LlmBadResponseError('LLM output field "decisions" must be an array');

  // An open request ("something I'd like") is fulfilled by the user's taste alone.
  const isOpenRequest = tasteOnly || reply.open_request === true;
  const decisions = new Map<number, Decision>();
  for (const item of reply.decisions) {
    const decision = parseDecision(item, candidateCount);
    if (!decision || decisions.has(decision.movie)) continue;
    if (isOpenRequest) decision.requestFit = decision.tasteFit;
    decisions.set(decision.movie, decision);
  }
  if (decisions.size === 0) throw new LlmBadResponseError("LLM judged none of the candidates");

  const question = typeof reply.question === "string" ? reply.question.trim() : "";
  return { decisions: [...decisions.values()], question: question || null };
};

/** One decision, or null when it can't be used. */
const parseDecision = (value: unknown, candidateCount: number): Decision | null => {
  const { movie, reason, request_fit: requestFit, taste_fit: tasteFit } = (value ?? {}) as Record<string, unknown>;
  if (typeof movie !== "number" || !Number.isInteger(movie) || movie < 1 || movie > candidateCount) return null;
  if (typeof reason !== "string" || !reason.trim()) return null;
  if (typeof requestFit !== "number" || typeof tasteFit !== "number") return null;
  return { movie, reason: reason.trim(), requestFit, tasteFit };
};

// ---------- the code picks ----------

const choosePicks = (decisions: Decision[], candidates: AgentMovie[]): Pick[] => {
  // What was asked for tonight counts double; the usual taste decides between similar fits.
  const score = (d: Decision) => 2 * d.requestFit + d.tasteFit;
  return decisions
    .filter((d) => d.requestFit >= MIN_REQUEST_FIT)
    .sort((a, b) => score(b) - score(a) || a.movie - b.movie)
    .slice(0, TARGET_PICKS)
    .map((d) => toPick(d, candidates[d.movie - 1]));
};

const toPick = ({ reason, requestFit, tasteFit }: Decision, movie: AgentMovie): Pick => ({
  _id: String(movie._id),
  title: movie.title,
  year: movie.year,
  genre: movie.genre,
  averageRating: movie.averageRating,
  reason,
  requestFit,
  tasteFit,
});

// ---------- the message to the user ----------

const noPicks = (message: string, question: string | null): Answer => ({
  outcome: question ? "question" : "none",
  message,
  picks: [],
  question,
});

const whyNoCandidates = ({ state }: TonightRun): string => {
  const allSeen = state.found.size > 0 && state.rejected().every((movie) => movie.reason === "already seen");
  return allSeen ? "You have already seen every movie I found for this." : "I found no movie in the catalog that fits this request.";
};

const picksMessage = (run: TonightRun, count: number): string => {
  // Taste alone, but nothing is known about it yet: say so instead of pretending.
  const tasteIsUnknown = !run.state.taste?.rated;
  if (run.tasteOnly && tasteIsUnknown) {
    return "I don't know your taste yet, so these are general picks. Rate a few movies in your diary to get personal ones.";
  }
  if (count === TARGET_PICKS) return `Here are ${TARGET_PICKS} movies for tonight.`;
  return count === 1 ? "Only 1 movie you haven't seen fits this request." : `Only ${count} movies you haven't seen fit this request.`;
};
