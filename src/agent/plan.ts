/**
 * Strategy 3: Plan-and-Execute. One model call writes the whole plan; the code runs it with no
 * model call between steps. The model is called again (replan) only when a result is a surprise:
 * an error, no candidates left, or too few at the end.
 */
import config from "../config";
import { LlmBadResponseError } from "../llm/errors";
import { generateJson, type LlmExchange } from "../llm/ollama.client";
import { TARGET_PICKS, planSchema, plannerSystemPrompt, replanSchema, replannerSystemPrompt, requestBlock, tasteQuery } from "./prompts";
import { callKey, jsonAttributes, type TonightRun } from "./run";
import { isToolName, listGenres } from "./tools";
import type { StopReason, ToolName } from "./types";

export const MAX_REPLANS = 2;

export interface PlanStep {
  tool: ToolName;
  args: Record<string, unknown>;
  reason: string;
}

const parseSteps = (value: unknown): PlanStep[] => {
  if (!Array.isArray(value)) throw new LlmBadResponseError('LLM output field "steps" must be an array');
  return value.flatMap((s) => {
    const { tool, args, reason } = (s ?? {}) as Record<string, unknown>;
    if (typeof tool !== "string" || !isToolName(tool)) return [];
    const ok = typeof args === "object" && args !== null && !Array.isArray(args);
    // Drop "not set" values (0, "", null), and a filter step that then has nothing to filter by.
    const given = Object.fromEntries(Object.entries(ok ? args : {}).filter(([, v]) => v !== 0 && v !== "" && v !== null));
    if (tool === "filter_movies" && Object.keys(given).length === 0) return [];
    return [{ tool, args: given, reason: typeof reason === "string" ? reason : "" }];
  });
};

export const validatePlan = (value: unknown): PlanStep[] => {
  const steps = parseSteps((value as Record<string, unknown> | null)?.steps);
  if (steps.length === 0) throw new LlmBadResponseError("LLM returned an empty plan");
  return steps;
};

interface Replan {
  action: "continue" | "answer";
  reason: string;
  steps: PlanStep[];
}

export const validateReplan = (value: unknown): Replan => {
  const { action, reason, steps } = (value ?? {}) as Record<string, unknown>;
  const parsed = parseSteps(steps ?? []);
  return {
    action: action === "continue" && parsed.length > 0 ? "continue" : "answer",
    reason: typeof reason === "string" ? reason : "",
    steps: parsed,
  };
};

const describeStep = (s: PlanStep) => `${s.tool}(${Object.keys(s.args).length ? JSON.stringify(s.args) : ""})`;

/** Fills in what the planner couldn't know: "$taste" and "$top" become real arguments. */
export const resolveStep = (step: PlanStep, run: TonightRun): Record<string, unknown>[] => {
  if (step.tool === "search_movies" && String(step.args.query).includes("$taste")) {
    return [{ ...step.args, query: tasteQuery(run.state.taste) }];
  }
  if (step.tool === "summarize_reviews" && step.args.movie === "$top") {
    return run.state.candidates().slice(0, TARGET_PICKS).map((m) => ({ ...step.args, movie: m.title }));
  }
  return [step.args];
};

export const runPlan = async (run: TonightRun): Promise<{ stopReason: StopReason; question: null }> => {
  const genres = await listGenres();
  const year = new Date().getFullYear();
  const { state } = run;

  let queue = await run.llm<PlanStep[], LlmExchange>(
    { name: "plan", decidedBy: "code", reason: "Plan all the steps first" },
    jsonAttributes,
    (onExchange) =>
      generateJson({
        model: config.agentModel,
        system: plannerSystemPrompt(year),
        user: requestBlock(run.request),
        schema: planSchema(genres),
        validate: validatePlan,
        onExchange,
      }),
    (steps) => ({ summary: steps.map((s, i) => `${i + 1}. ${describeStep(s)}`).join("  "), output: steps })
  );

  const done = new Set<string>();
  let replans = 0;

  for (;;) {
    let surprise: string | null = null;
    while (queue.length > 0 && !surprise) {
      const limit = run.limitHit();
      if (limit) {
        await run.guard(limit, "Budget used up: answering with what was found so far");
        return { stopReason: limit, question: null };
      }
      const step = queue.shift()!;
      for (const args of resolveStep(step, run)) {
        const key = callKey(step.tool, args);
        if (done.has(key)) {
          await run.guard("repeated-call", `Skipped a repeated ${step.tool} step`, { name: step.tool, args });
          continue;
        }
        // The plan's step limit counts tool calls (the ReAct loop's counts model turns).
        if (run.usage().toolCalls >= config.agentMaxSteps + TARGET_PICKS) {
          await run.guard("step_limit", "Step limit reached: answering with what was found so far");
          return { stopReason: "step_limit", question: null };
        }
        done.add(key);
        const { output, ok } = await run.tool(step.tool, args, "plan", step.reason);
        if (!ok) surprise = `${step.tool} failed: ${String(output.error)}`;
      }
      if (!surprise && state.candidates().length === 0) {
        if (step.tool === "search_movies" && state.found.size === 0) surprise = "The search found nothing.";
        else if (state.found.size > 0) surprise = `No candidates left after ${step.tool}: every movie found was already seen or doesn't match the filter.`;
        else if (step.tool === "filter_movies") surprise = "No movie in the catalog matches the filter.";
      }
    }

    const left = state.candidates();
    if (!surprise && left.length < TARGET_PICKS) {
      surprise = `The plan is finished but only ${left.length} candidate(s) are left, for ${TARGET_PICKS} picks.`;
    }
    if (!surprise || replans >= MAX_REPLANS) return { stopReason: "completed", question: null };

    replans++;
    const trigger = surprise;
    const history = run.steps
      .filter((s) => s.kind === "tool")
      .map((s, i) => `${i + 1}. ${s.name}(${JSON.stringify(s.args)}) -> ${s.summary}`)
      .join("\n");
    const next = await run.llm<Replan, LlmExchange>(
      { name: "replan", decidedBy: "code", reason: `Surprise: ${trigger}` },
      jsonAttributes,
      (onExchange) =>
        generateJson({
          model: config.agentModel,
          system: replannerSystemPrompt(year),
          user:
            `${requestBlock(run.request)}\n<results>\n${history}\n</results>\nSurprise: ${trigger}\n` +
            `Candidates left: ${left.map((m) => m.title).join(", ") || "none"}\n` +
            `Steps not run yet: ${queue.map(describeStep).join("; ") || "none"}`,
          schema: replanSchema(genres, left.length > 0),
          validate: validateReplan,
          onExchange,
        }),
      (r) => ({
        summary: r.action === "answer" ? `Answer now: ${r.reason}` : `New steps: ${r.steps.map(describeStep).join("  ")}`,
        output: r,
      })
    );
    if (next.action === "answer") return { stopReason: "completed", question: null };
    queue = next.steps;
  }
};
