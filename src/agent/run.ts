/**
 * One recommendation run. Every model call, tool call and check of a strategy goes through this
 * class, which records it twice: as a line of the trajectory (`steps`: returned by the API, saved,
 * shown in the demo page, evaluated by the evals) and as a Langfuse observation when tracing is on.
 *
 * What the strategies use:
 *   askJson()       ask the model a question, get validated JSON back
 *   askWithTools()  one chat turn in which the model may ask for tool calls
 *   tool()          run one tool
 *   guard()         record a check or a limit applied by the code
 *   limitHit()      did the run use up its tokens or its time?
 */
import type { LangfuseGenerationAttributes, LangfuseSpan } from "@langfuse/tracing";
import config from "../config";
import { LlmBadResponseError } from "../llm/errors";
import { chatWithTools, generateJson, type ChatMessage, type LlmStats, type ToolSpec } from "../llm/ollama.client";
import { chatAttributes, errorMessage, generationAttributes, traced } from "../services/searchTrace";
import { TASTE_ONLY_REQUEST } from "./prompts";
import { TonightState } from "./state";
import { TOOLS, ToolInputError, type Tool, type ToolContext } from "./tools";
import type { ToolName, TonightResult, TrajectoryStep } from "./types";

type Tokens = { input: number; output: number };
type Args = Record<string, unknown>;

/** What a run may use before the code stops it. */
interface Budget {
  maxTokens: number;
  timeLimitMs: number;
}

/** The answer of a chat turn: the message to add to the history, and the tools the model asked for. */
type ChatTurn = Awaited<ReturnType<typeof chatWithTools>>;

/** How a model call looks in the trajectory. */
interface ModelStep<T> {
  name: string;
  reason: string;
  /** Turns the result into the step's one-line summary and its output. */
  describe: (result: T) => { summary: string; output: unknown };
}

interface JsonQuestion<T> extends ModelStep<T> {
  system: string;
  user: string;
  schema: object;
  validate: (value: unknown) => T;
}

interface ChatQuestion extends ModelStep<ChatTurn> {
  messages: ChatMessage[];
  tools: ToolSpec[];
}

/** Called when the model has replied: with the token counts, and what Langfuse should show. */
type OnReply = (stats: LlmStats, attributes: LangfuseGenerationAttributes) => void;

export class TonightRun {
  readonly state = new TonightState();
  readonly steps: TrajectoryStep[] = [];
  /** The user left the request empty: recommend by taste alone. */
  readonly tasteOnly: boolean;
  /** The request as the model reads it, never empty. */
  readonly request: string;

  private readonly startedAt = Date.now();
  private inputTokens = 0;
  private outputTokens = 0;
  private llmCallsInsideTools = 0;

  constructor(
    request: string,
    readonly userId: string,
    // The movie night (lecture 8) gives each of its agents other tools, and another budget.
    private readonly tools: Record<string, Tool> = TOOLS,
    private readonly budget: Budget = { maxTokens: config.agentMaxTokens, timeLimitMs: config.agentTimeLimitMs }
  ) {
    this.tasteOnly = request === "";
    this.request = request || TASTE_ONLY_REQUEST;
  }

  // ---------- model calls ----------

  /** Asks the model for JSON in the given schema. */
  askJson<T>(question: JsonQuestion<T>): Promise<T> {
    const { system, user, schema, validate } = question;
    return this.modelCall(question, (onReply) =>
      generateJson({
        model: config.agentModel,
        system,
        user,
        schema,
        validate,
        onExchange: (exchange) => onReply(exchange.stats, generationAttributes(exchange)),
      })
    );
  }

  /** One chat turn: the model answers with text, or asks for tool calls (it doesn't run them). */
  askWithTools(question: ChatQuestion): Promise<ChatTurn> {
    const { messages, tools } = question;
    return this.modelCall(question, (onReply) =>
      chatWithTools({
        model: config.agentModel,
        messages,
        tools,
        onExchange: (exchange) => onReply(exchange.stats, chatAttributes(exchange)),
      })
    );
  }

  /** What both kinds of model call share: the trace, the token count and the trajectory line. */
  private async modelCall<T>(step: ModelStep<T>, call: (onReply: OnReply) => Promise<T>): Promise<T> {
    const { name, reason, describe } = step;
    const startedAt = Date.now();
    let tokens: Tokens = { input: 0, output: 0 };

    const result = await traced(name, "generation", (span) =>
      call((stats, attributes) => {
        tokens = this.countTokens(stats);
        span.update(attributes as Parameters<LangfuseSpan["update"]>[0]);
      })
    );

    this.record({ kind: "llm", name, decidedBy: "code", reason, ...describe(result), ms: Date.now() - startedAt, tokens });
    return result;
  }

  // ---------- tools ----------

  /**
   * Runs one tool. Bad arguments, an unknown tool and unusable LLM output inside a tool come back
   * as `{ error }` for the model to read; infrastructure failures (Ollama or MongoDB down) throw.
   */
  async tool(
    name: string,
    args: Args,
    decidedBy: TrajectoryStep["decidedBy"],
    reason?: string
  ): Promise<{ output: Record<string, unknown>; ok: boolean }> {
    const startedAt = Date.now();
    const step = { kind: "tool" as const, name, decidedBy, reason, args };
    let tokens: Tokens | undefined; // stays undefined for a tool that doesn't call the model

    return traced(name, "tool", async (span) => {
      span.update({ input: args, metadata: reason ? { decidedBy, reason } : { decidedBy } });

      const context: ToolContext = {
        userId: this.userId,
        state: this.state,
        onExchange: ({ request, stats }) => {
          tokens = this.countTokens(stats);
          this.llmCallsInsideTools++;
          span.update({ metadata: { model: request.model, inputTokens: tokens.input, outputTokens: tokens.output } });
        },
      };

      try {
        if (!Object.hasOwn(this.tools, name)) {
          throw new ToolInputError(`There is no tool "${name}". Tools: ${Object.keys(this.tools).join(", ")}.`);
        }
        const { output, summary } = await this.tools[name](args, context);
        span.update({ output });
        this.record({ ...step, summary, output, ms: Date.now() - startedAt, tokens });
        return { output, ok: true };
      } catch (err) {
        const modelCanReact = err instanceof ToolInputError || err instanceof LlmBadResponseError;
        if (!modelCanReact) throw err;
        const error = errorMessage(err);
        const output = { error };
        span.update({ output, level: "WARNING", statusMessage: error });
        this.record({ ...step, summary: `Error: ${error}`, output, error, ms: Date.now() - startedAt, tokens });
        return { output, ok: false };
      }
    });
  }

  // ---------- checks and limits ----------

  /** Records a check or a limit applied by the code. */
  async guard(name: string, summary: string, output?: unknown): Promise<void> {
    await traced(name, "guardrail", async (span) => {
      span.update({ output: output ?? summary, statusMessage: summary });
    });
    this.record({ kind: "guard", name, decidedBy: "code", summary, output, ms: 0 });
  }

  /** The budget that ran out, if any. Checked by the code between steps, never by the model. */
  limitHit(): "token_limit" | "time_limit" | null {
    if (this.inputTokens + this.outputTokens >= this.budget.maxTokens) return "token_limit";
    if (Date.now() - this.startedAt >= this.budget.timeLimitMs) return "time_limit";
    return null;
  }

  // ---------- the record ----------

  /** How often a tool was called; without a name, how often any tool was. */
  toolCount(name?: ToolName): number {
    return this.steps.filter((step) => step.kind === "tool" && (!name || step.name === name)).length;
  }

  usage(): TonightResult["usage"] {
    const llmSteps = this.steps.filter((step) => step.kind === "llm").length;
    return {
      llmCalls: llmSteps + this.llmCallsInsideTools,
      toolCalls: this.toolCount(),
      toolCounts: {
        search_movies: this.toolCount("search_movies"),
        filter_movies: this.toolCount("filter_movies"),
        summarize_reviews: this.toolCount("summarize_reviews"),
        get_watch_history: this.toolCount("get_watch_history"),
      },
      inputTokens: this.inputTokens,
      outputTokens: this.outputTokens,
      ms: Date.now() - this.startedAt,
    };
  }

  private record(step: Omit<TrajectoryStep, "index">): void {
    this.steps.push({ index: this.steps.length + 1, ...step });
  }

  private countTokens(stats: LlmStats): Tokens {
    const tokens = { input: stats.prompt_eval_count ?? 0, output: stats.eval_count ?? 0 };
    this.inputTokens += tokens.input;
    this.outputTokens += tokens.output;
    return tokens;
  }
}

// ---------- repeated calls ----------

/** The same tool with the same arguments always gives the same key, whatever the arguments' order. */
export const callKey = (name: string, args: Args): string => `${name}:${JSON.stringify(args, sortKeys).toLowerCase()}`;

/** A JSON.stringify replacer that writes every object with its keys in alphabetical order. */
const sortKeys = (_key: string, value: unknown): unknown => {
  const isPlainObject = typeof value === "object" && value !== null && !Array.isArray(value);
  if (!isPlainObject) return value;
  return Object.fromEntries(Object.entries(value).sort(([a], [b]) => a.localeCompare(b)));
};
