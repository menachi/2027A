// Tracing of the recommender: runs recommendTonight with a real OpenTelemetry provider and an
// in-memory exporter, and checks the Langfuse observations of each strategy. The model and the
// tools are scripted.
import { context, trace } from "@opentelemetry/api";
import { LangfuseSpanProcessor } from "@langfuse/otel";
import { InMemorySpanExporter, type ReadableSpan } from "@opentelemetry/sdk-trace-base";
import { NodeTracerProvider } from "@opentelemetry/sdk-trace-node";
import { Types } from "mongoose";

jest.mock("../../src/llm/ollama.client", () => ({ generateJson: jest.fn(), chatWithTools: jest.fn() }));
jest.mock("../../src/services/movieEmbedding.service", () => ({ embedMissingMovies: jest.fn() }));
jest.mock("../../src/models/agentRun.model", () => ({
  __esModule: true,
  default: { create: jest.fn().mockResolvedValue({ _id: "run-1", createdAt: new Date(0) }) },
}));
jest.mock("../../src/agent/tools", () => {
  class ToolInputError extends Error {}
  return {
    ToolInputError,
    listGenres: async () => ["Animation"],
    toolSpecs: () => [],
    isToolName: () => true,
    TOOLS: { get_watch_history: jest.fn(), search_movies: jest.fn(), filter_movies: jest.fn(), summarize_reviews: jest.fn() },
  };
});
// Tracing "on" for this file (the real startTracing needs Langfuse keys).
jest.mock("../../src/tracing", () => ({
  isTracing: () => true,
  traceUrl: (id: string) => `http://langfuse.test/traces/${id}`,
}));

import { TOOLS, ToolInputError } from "../../src/agent/tools";
import { chatWithTools, generateJson, type GenerateJsonRequest } from "../../src/llm/ollama.client";
import { LlmUnavailableError } from "../../src/llm/errors";
import { recommendTonight } from "../../src/services/tonight.service";

const exporter = new InMemorySpanExporter();
const provider = new NodeTracerProvider({
  spanProcessors: [
    new LangfuseSpanProcessor({ exporter, publicKey: "pk-test", secretKey: "sk-test", mediaUploadEnabled: false }),
  ],
});
const finishedSpans = async () => {
  await provider.forceFlush();
  return exporter.getFinishedSpans();
};

beforeAll(() => provider.register());
afterAll(async () => {
  await provider.shutdown();
  trace.disable();
  context.disable();
});

const generate = generateJson as jest.Mock;
const chat = chatWithTools as jest.Mock;
const tools = TOOLS as unknown as Record<string, jest.Mock>;
const STATS = { prompt_eval_count: 100, eval_count: 10 };
const COCO = { _id: new Types.ObjectId(), title: "Coco", year: 2017, genre: "Animation", averageRating: 4.5 };

const attr = (span: ReadableSpan, key: string) => span.attributes[`langfuse.observation.${key}`];
const json = (span: ReadableSpan, key: string) => JSON.parse(String(attr(span, key)));
const byName = (spans: ReadableSpan[], name: string) => {
  const span = spans.find((s) => s.name === name);
  if (!span) throw new Error(`no span ${name}; got ${spans.map((s) => s.name).join(", ")}`);
  return span;
};

/** The model's JSON, by what the call is for (told apart by its schema). */
const reply = (schema: { properties: object }) => {
  if ("steps" in schema.properties) {
    return {
      steps: [
        { reason: "taste", tool: "get_watch_history", args: {} },
        { reason: "find", tool: "search_movies", args: { query: "light" } },
      ],
    };
  }
  if ("decisions" in schema.properties) {
    return { open_request: false, decisions: [{ movie: 1, reason: "Light.", request_fit: 4, taste_fit: 4 }], question: "Older ones?" };
  }
  return { query: "light", genre: null, year_min: null, year_max: null, min_rating: null, focus: null };
};

beforeEach(() => {
  exporter.reset();
  jest.clearAllMocks();
  generate.mockImplementation(async (req: GenerateJsonRequest<unknown>) => {
    const value = reply(req.schema as { properties: object });
    req.onExchange?.({
      request: { model: req.model!, options: { temperature: 0.2, num_ctx: 1 }, messages: [{ role: "user", content: req.user }], format: req.schema },
      content: JSON.stringify(value),
      stats: STATS,
    });
    return req.validate(value);
  });
  tools.get_watch_history.mockImplementation(async (_args, { state }) => {
    state.history = [];
    return { output: { seen: 0 }, summary: "0 movies seen" };
  });
  tools.search_movies.mockImplementation(async (_args, { state }) => {
    // Three candidates: fewer would make the plan agent replan.
    state.addFound([COCO, ...["Up", "Shrek"].map((title) => ({ ...COCO, _id: new Types.ObjectId(), title }))]);
    return { output: { found: ["Coco"] }, summary: "1 found: Coco" };
  });
});

const run = (strategy: "workflow" | "react" | "plan") => recommendTonight({ request: "Something light", strategy, userId: "user-1" });

describe("recommendTonight tracing", () => {
  it.each([
    ["workflow", "chain", "extract_filters", "code"],
    ["plan", "agent", "plan", "plan"],
  ] as const)("%s: one trace with every step under the root", async (strategy, rootType, firstCall, decidedBy) => {
    const result = await run(strategy);
    const spans = await finishedSpans();

    const root = byName(spans, `tonight-${strategy}`);
    expect(attr(root, "type")).toBe(rootType);
    expect(root.attributes["langfuse.trace.name"]).toBe(`tonight-${strategy}`);
    expect(root.attributes["langfuse.trace.tags"]).toEqual(["tonight", strategy]);
    expect(root.attributes["user.id"]).toBe("user-1");
    expect(result.traceUrl).toBe(`http://langfuse.test/traces/${root.spanContext().traceId}`);
    expect(json(root, "output").picks[0].title).toBe("Coco");
    expect(json(root, "metadata.stopReason")).toBe("completed");

    const children = spans.filter((s) => s !== root);
    expect(children.map((s) => s.name).sort()).toEqual([firstCall, "answer", "get_watch_history", "search_movies"].sort());
    for (const span of children) expect(span.parentSpanContext?.spanId).toBe(root.spanContext().spanId);

    const search = byName(spans, "search_movies");
    expect(attr(search, "type")).toBe("tool");
    expect(json(search, "input")).toEqual({ query: "light" });
    expect(json(search, "output")).toEqual({ found: ["Coco"] });
    expect(json(search, "metadata.decidedBy")).toBe(decidedBy);
    const answer = byName(spans, "answer");
    expect(attr(answer, "type")).toBe("generation");
    expect(json(answer, "usage_details")).toEqual({ input: 100, output: 10 });
  });

  it("react: each decision shows the tools offered, a tool's error and the forgotten history", async () => {
    tools.search_movies.mockImplementationOnce(async () => {
      throw new ToolInputError("query is required");
    });
    const turns = [{}, { query: "light" }, null];
    chat.mockImplementation(async ({ model, messages, tools: offered, onExchange }) => {
      const args = turns.shift();
      const toolCalls = args ? [{ name: "search_movies", arguments: { reason: "find", ...args } }] : [];
      onExchange({ request: { model, options: {}, messages: [...messages], tools: offered }, content: "", toolCalls, stats: STATS });
      return { message: { role: "assistant", content: args ? "" : "Done." }, toolCalls };
    });
    // The code's safety net reads the history itself.
    jest.spyOn(require("../../src/services/watchHistory.service"), "getWatchHistory").mockResolvedValue([]);

    await run("react");
    const spans = await finishedSpans();

    const decisions = spans.filter((s) => s.name === "decide");
    expect(decisions).toHaveLength(3);
    expect(json(decisions[0], "input")).toHaveProperty("tools");
    expect(json(decisions[0], "output").tool_calls[0].name).toBe("search_movies");
    // The later turns read the tool results.
    expect(json(decisions[1], "input").messages.at(-1)).toMatchObject({ role: "tool", tool_name: "search_movies" });

    const [failed, worked] = spans.filter((s) => s.name === "search_movies");
    expect(attr(failed, "level")).toBe("WARNING");
    expect(attr(failed, "status_message")).toBe("query is required");
    expect(attr(worked, "level")).not.toBe("WARNING");
    expect(json(worked, "metadata.reason")).toBe("find");
    expect(attr(byName(spans, "seen-movies-guard"), "type")).toBe("guardrail");
  });

  it("marks the step and the root as failed when the model is down", async () => {
    generate.mockRejectedValue(new LlmUnavailableError("Ollama is down"));
    await expect(run("workflow")).rejects.toThrow("Ollama is down");
    const spans = await finishedSpans();
    for (const name of ["extract_filters", "tonight-workflow"]) {
      expect(attr(byName(spans, name), "level")).toBe("ERROR");
    }
  });
});
