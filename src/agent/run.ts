/**
 * One recommendation run: runs model calls, tool calls and checks, and records each one twice:
 * as a line of the trajectory (returned by the API, saved, shown in the demo page, evaluated by
 * the evals) and as a Langfuse observation when tracing is on. All three strategies go through
 * it, so their trajectories and costs are measured the same way.
 */
import type { LangfuseGenerationAttributes, LangfuseSpan } from "@langfuse/tracing";
import config from "../config";
import { LlmBadResponseError } from "../llm/errors";
import type { LlmStats } from "../llm/ollama.client";
import { errorMessage, generationAttributes, traced } from "../services/searchTrace";
import { TASTE_ONLY_REQUEST } from "./prompts";
import { TonightState } from "./state";
import { TOOLS, ToolInputError, isToolName, type ToolContext } from "./tools";
import { TOOL_NAMES, type StopReason, type ToolName, type TonightResult, type TrajectoryStep } from "./types";

/** `JSON.stringify` with sorted keys: the same call always gives the same text. */
const stableJson = (value: unknown): string =>
  JSON.stringify(value, (_key, v) =>
    v && typeof v === "object" && !Array.isArray(v) ? Object.fromEntries(Object.entries(v).sort(([a], [b]) => a.localeCompare(b))) : v
  );

export const callKey = (name: string, args: Record<string, unknown>) => `${name}:${stableJson(args).toLowerCase()}`;

type Exchange = { stats: LlmStats };

export class TonightRun {
  readonly state = new TonightState();
  readonly steps: TrajectoryStep[] = [];
  private readonly startedAt = Date.now();
  private inputTokens = 0;
  private outputTokens = 0;
  private innerLlmCalls = 0;

  /** The user left the request empty: recommend by taste alone. */
  readonly tasteOnly: boolean;
  /** The request as the model reads it, never empty. */
  readonly request: string;

  constructor(
    request: string,
    readonly userId: string
  ) {
    this.tasteOnly = request === "";
    this.request = request || TASTE_ONLY_REQUEST;
  }

  /** The budget that ran out, if any. Checked by the code between steps, never by the model. */
  limitHit(): Extract<StopReason, "token_limit" | "time_limit"> | null {
    if (this.inputTokens + this.outputTokens >= config.agentMaxTokens) return "token_limit";
    if (Date.now() - this.startedAt >= config.agentTimeLimitMs) return "time_limit";
    return null;
  }

  private count({ stats }: Exchange) {
    const tokens = { input: stats.prompt_eval_count ?? 0, output: stats.eval_count ?? 0 };
    this.inputTokens += tokens.input;
    this.outputTokens += tokens.output;
    return tokens;
  }

  private push(step: Omit<TrajectoryStep, "index">): TrajectoryStep {
    const recorded = { index: this.steps.length + 1, ...step };
    this.steps.push(recorded);
    return recorded;
  }

  /**
   * A model call. `call` gets an observer to pass on to the Ollama client; `describe` turns the
   * result into the trajectory line.
   */
  async llm<T, E extends Exchange>(
    step: { name: string; decidedBy: TrajectoryStep["decidedBy"]; reason?: string },
    attributes: (exchange: E) => LangfuseGenerationAttributes,
    call: (onExchange: (exchange: E) => void) => Promise<T>,
    describe: (result: T) => { summary: string; output?: unknown }
  ): Promise<T> {
    const started = Date.now();
    let tokens = { input: 0, output: 0 };
    const result = await traced(step.name, "generation", (span) =>
      call((exchange) => {
        tokens = this.count(exchange);
        span.update(attributes(exchange) as Parameters<LangfuseSpan["update"]>[0]);
      })
    );
    this.push({ kind: "llm", ...step, ...describe(result), ms: Date.now() - started, tokens });
    return result;
  }

  /**
   * Runs one tool. Bad arguments, an unknown tool and unusable LLM output inside a tool come back
   * as `{ error }` for the model to read; infrastructure failures (Ollama or MongoDB down) throw.
   */
  async tool(
    name: string,
    args: Record<string, unknown>,
    decidedBy: TrajectoryStep["decidedBy"],
    reason?: string
  ): Promise<{ output: Record<string, unknown>; ok: boolean }> {
    const started = Date.now();
    let tokens: { input: number; output: number } | undefined;
    return traced(name, "tool", async (span) => {
      span.update({ input: args, metadata: { decidedBy, ...(reason ? { reason } : {}) } });
      const step = { kind: "tool" as const, name, decidedBy, reason, args };
      try {
        if (!isToolName(name)) throw new ToolInputError(`There is no tool "${name}". Tools: ${TOOL_NAMES.join(", ")}.`);
        const context: ToolContext = {
          userId: this.userId,
          state: this.state,
          onExchange: (exchange) => {
            tokens = this.count(exchange);
            this.innerLlmCalls++;
            span.update({ metadata: { model: exchange.request.model, inputTokens: tokens.input, outputTokens: tokens.output } });
          },
        };
        const { output, summary } = await TOOLS[name](args, context);
        span.update({ output });
        this.push({ ...step, summary, output, ms: Date.now() - started, tokens });
        return { output, ok: true };
      } catch (err) {
        if (!(err instanceof ToolInputError || err instanceof LlmBadResponseError)) throw err;
        const error = errorMessage(err);
        span.update({ output: { error }, level: "WARNING", statusMessage: error });
        this.push({ ...step, summary: `Error: ${error}`, output: { error }, error, ms: Date.now() - started, tokens });
        return { output: { error }, ok: false };
      }
    });
  }

  /** Records a check or a limit applied by the code. */
  async guard(name: string, summary: string, output?: unknown): Promise<void> {
    await traced(name, "guardrail", async (span) => {
      span.update({ output: output ?? summary, statusMessage: summary });
    });
    this.push({ kind: "guard", name, decidedBy: "code", summary, output, ms: 0 });
  }

  toolCount(name: ToolName): number {
    return this.steps.filter((s) => s.kind === "tool" && s.name === name).length;
  }

  usage(): TonightResult["usage"] {
    return {
      llmCalls: this.steps.filter((s) => s.kind === "llm").length + this.innerLlmCalls,
      toolCalls: this.steps.filter((s) => s.kind === "tool").length,
      toolCounts: Object.fromEntries(TOOL_NAMES.map((n) => [n, this.toolCount(n)])) as Record<ToolName, number>,
      inputTokens: this.inputTokens,
      outputTokens: this.outputTokens,
      ms: Date.now() - this.startedAt,
    };
  }
}

/** Shorthand for the common case: a structured (JSON) model call. */
export const jsonAttributes = generationAttributes;
