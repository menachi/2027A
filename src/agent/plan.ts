/**
 * Strategy 3: Plan-and-Execute. One model call writes the whole plan; the code runs it with no
 * model call between steps. The model is called again (replan) only when a result is a surprise:
 * an error, no candidates left, or too few at the end.
 */
import config from "../config";
import { LlmBadResponseError } from "../llm/errors";
import { TARGET_PICKS, planSchema, plannerSystemPrompt, replanSchema, replannerSystemPrompt, requestBlock, tasteQuery } from "./prompts";
import { callKey, type TonightRun } from "./run";
import type { TonightState } from "./state";
import { isToolName, listGenres } from "./tools";
import type { StopReason, StrategyResult, ToolName } from "./types";

export const MAX_REPLANS = 2;

export interface PlanStep {
  tool: ToolName;
  args: Record<string, unknown>;
  reason: string;
}

/** The model's reaction to a surprise: go on with new steps, or answer with what there is. */
interface Replan {
  action: "continue" | "answer";
  reason: string;
  steps: PlanStep[];
}

/** How running the steps of a plan ended. */
type Execution =
  | { ended: "finished" }
  | { ended: "limit"; stopReason: StopReason }
  | { ended: "surprise"; surprise: string; stepsNotRun: PlanStep[] };

export const runPlan = async (run: TonightRun): Promise<StrategyResult> => {
  const genres = await listGenres();
  const alreadyRun = new Set<string>();
  let steps = await writePlan(run, genres);
  let replans = 0;

  while (true) {
    const execution = await executeSteps(run, steps, alreadyRun);
    if (execution.ended === "limit") return { stopReason: execution.stopReason, question: null };
    if (execution.ended === "finished" || replans === MAX_REPLANS) break;

    replans++;
    const next = await replan(run, genres, execution.surprise, execution.stepsNotRun);
    if (next.action === "answer") break;
    steps = next.steps;
  }
  return { stopReason: "completed", question: null };
};

// ---------- the model's part: writing and changing the plan ----------

const writePlan = (run: TonightRun, genres: string[]): Promise<PlanStep[]> =>
  run.askJson({
    name: "plan",
    reason: "Plan all the steps first",
    system: plannerSystemPrompt(new Date().getFullYear()),
    user: requestBlock(run.request),
    schema: planSchema(genres),
    validate: validatePlan,
    describe: (steps) => ({
      summary: steps.map((step, i) => `${i + 1}. ${describeStep(step)}`).join("  "),
      output: steps,
    }),
  });

const replan = (run: TonightRun, genres: string[], surprise: string, stepsNotRun: PlanStep[]): Promise<Replan> => {
  const candidates = run.state.candidates();
  const results = run.steps
    .filter((step) => step.kind === "tool")
    .map((step, i) => `${i + 1}. ${step.name}(${JSON.stringify(step.args)}) -> ${step.summary}`);

  return run.askJson({
    name: "replan",
    reason: `Surprise: ${surprise}`,
    system: replannerSystemPrompt(new Date().getFullYear()),
    user: [
      requestBlock(run.request),
      `<results>\n${results.join("\n")}\n</results>`,
      `Surprise: ${surprise}`,
      `Candidates left: ${candidates.map((movie) => movie.title).join(", ") || "none"}`,
      `Steps not run yet: ${stepsNotRun.map(describeStep).join("; ") || "none"}`,
    ].join("\n"),
    schema: replanSchema(genres, candidates.length > 0),
    validate: validateReplan,
    describe: (next) => ({
      summary: next.action === "answer" ? `Answer now: ${next.reason}` : `New steps: ${next.steps.map(describeStep).join("  ")}`,
      output: next,
    }),
  });
};

const describeStep = ({ tool, args }: PlanStep): string => {
  const hasArgs = Object.keys(args).length > 0;
  return `${tool}(${hasArgs ? JSON.stringify(args) : ""})`;
};

// ---------- the code's part: running the plan ----------

/** Runs the steps in order, until they are done, a limit is reached or a result is a surprise. */
const executeSteps = async (run: TonightRun, steps: PlanStep[], alreadyRun: Set<string>): Promise<Execution> => {
  // The plan's step limit counts tool calls (the ReAct loop's counts model turns).
  const maxToolCalls = config.agentMaxSteps + TARGET_PICKS;

  while (steps.length > 0) {
    const limit = run.limitHit();
    if (limit) {
      await run.guard(limit, "Budget used up: answering with what was found so far");
      return { ended: "limit", stopReason: limit };
    }

    // Takes the step off the list, so `steps` always holds what is left to run. The list is also the
    // recorded output of the "plan" step, so a saved run shows there only the steps that didn't run.
    const step = steps.shift()!;
    let failure: string | null = null;
    for (const args of resolveStep(step, run)) {
      const key = callKey(step.tool, args);
      if (alreadyRun.has(key)) {
        await run.guard("repeated-call", `Skipped a repeated ${step.tool} step`, { name: step.tool, args });
        continue;
      }
      if (run.toolCount() >= maxToolCalls) {
        await run.guard("step_limit", "Step limit reached: answering with what was found so far");
        return { ended: "limit", stopReason: "step_limit" };
      }
      alreadyRun.add(key);
      const { output, ok } = await run.tool(step.tool, args, "plan", step.reason);
      if (!ok) failure = `${step.tool} failed: ${String(output.error)}`;
    }

    const surprise = failure ?? noCandidatesLeft(step.tool, run.state);
    if (surprise) return { ended: "surprise", surprise, stepsNotRun: steps };
  }

  const left = run.state.candidates().length;
  if (left < TARGET_PICKS) {
    const surprise = `The plan is finished but only ${left} candidate(s) are left, for ${TARGET_PICKS} picks.`;
    return { ended: "surprise", surprise, stepsNotRun: [] };
  }
  return { ended: "finished" };
};

/** Fills in what the planner couldn't know: "$taste" and "$top" become real arguments. */
export const resolveStep = (step: PlanStep, run: TonightRun): Record<string, unknown>[] => {
  const { tool, args } = step;
  if (tool === "search_movies" && String(args.query).includes("$taste")) {
    return [{ ...args, query: tasteQuery(run.state.taste) }];
  }
  if (tool === "summarize_reviews" && args.movie === "$top") {
    // One step of the plan becomes one call per movie.
    const topCandidates = run.state.candidates().slice(0, TARGET_PICKS);
    return topCandidates.map((movie) => ({ ...args, movie: movie.title }));
  }
  return [args];
};

/** The surprise when a step left nothing to recommend; null when there are candidates, or nothing was searched yet. */
const noCandidatesLeft = (tool: ToolName, state: TonightState): string | null => {
  if (state.candidates().length > 0) return null;
  if (state.found.size > 0) {
    return `No candidates left after ${tool}: every movie found was already seen or doesn't match the filter.`;
  }
  if (tool === "search_movies") return "The search found nothing.";
  if (tool === "filter_movies") return "No movie in the catalog matches the filter.";
  return null;
};

// ---------- checking the model's JSON ----------

export const validatePlan = (value: unknown): PlanStep[] => {
  const { steps } = (value ?? {}) as Record<string, unknown>;
  const valid = parseSteps(steps);
  if (valid.length === 0) throw new LlmBadResponseError("LLM returned an empty plan");
  return valid;
};

export const validateReplan = (value: unknown): Replan => {
  const { action, reason, steps } = (value ?? {}) as Record<string, unknown>;
  const valid = parseSteps(steps ?? []);
  return {
    // "continue" without a usable step is an answer.
    action: action === "continue" && valid.length > 0 ? "continue" : "answer",
    reason: typeof reason === "string" ? reason : "",
    steps: valid,
  };
};

const parseSteps = (value: unknown): PlanStep[] => {
  if (!Array.isArray(value)) throw new LlmBadResponseError('LLM output field "steps" must be an array');
  return value.map(parseStep).filter((step) => step !== null);
};

/** One step of the plan, or null when it can't be used. */
const parseStep = (value: unknown): PlanStep | null => {
  const { tool, args, reason } = (value ?? {}) as Record<string, unknown>;
  if (typeof tool !== "string" || !isToolName(tool)) return null;

  const givenArgs = withoutEmptyValues(args);
  const filtersByNothing = tool === "filter_movies" && Object.keys(givenArgs).length === 0;
  if (filtersByNothing) return null;

  return { tool, args: givenArgs, reason: typeof reason === "string" ? reason : "" };
};

/** Models write 0, "" or null for "not set": drop those. */
const withoutEmptyValues = (args: unknown): Record<string, unknown> => {
  if (typeof args !== "object" || args === null || Array.isArray(args)) return {};
  const isSet = (value: unknown) => value !== 0 && value !== "" && value !== null;
  return Object.fromEntries(Object.entries(args).filter(([, value]) => isSet(value)));
};
