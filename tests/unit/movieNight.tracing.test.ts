// Tracing of the movie night: a real OpenTelemetry provider with an in-memory exporter, and real
// LangGraph graphs. Checks that every agent is a span of its own under one trace, also when the
// agents run in parallel. The model, the tools and the database are scripted.
import { context, trace } from "@opentelemetry/api";
import { LangfuseSpanProcessor } from "@langfuse/otel";
import { InMemorySpanExporter, type ReadableSpan } from "@opentelemetry/sdk-trace-base";
import { NodeTracerProvider } from "@opentelemetry/sdk-trace-node";
import { Types } from "mongoose";

jest.mock("../../src/llm/ollama.client", () => ({ generateJson: jest.fn(), chatWithTools: jest.fn() }));
jest.mock("../../src/services/movieEmbedding.service", () => ({ embedMissingMovies: jest.fn() }));
jest.mock("../../src/services/watchHistory.service", () => ({ ...jest.requireActual("../../src/services/watchHistory.service"), getWatchHistory: jest.fn() }));
jest.mock("../../src/models/nightRun.model", () => ({ __esModule: true, default: { create: jest.fn().mockResolvedValue({ createdAt: new Date(0) }) } }));
jest.mock("@langchain/langgraph-checkpoint-mongodb", () => {
  const { MemorySaver } = jest.requireActual("@langchain/langgraph");
  class InMemory extends MemorySaver {
    constructor() {
      super();
    }
    async setup() {
      return [];
    }
  }
  return { MongoDBSaver: InMemory };
});
jest.mock("../../src/agent/tools", () => ({
  ToolInputError: class extends Error {},
  listGenres: async () => ["Animation"],
  toolSpecs: () => [],
  TOOLS: { get_watch_history: jest.fn(), search_movies: jest.fn(), filter_movies: jest.fn(), summarize_reviews: jest.fn() },
}));
// Tracing "on" for this file (the real startTracing needs Langfuse keys).
jest.mock("../../src/tracing", () => ({ isTracing: () => true, traceUrl: (id: string) => `http://langfuse.test/traces/${id}` }));

import mongoose from "mongoose";
import { TOOLS } from "../../src/agent/tools";
import { chatWithTools, generateJson, type GenerateJsonRequest } from "../../src/llm/ollama.client";
import { startNight } from "../../src/services/movieNight.service";
import { getWatchHistory } from "../../src/services/watchHistory.service";

const exporter = new InMemorySpanExporter();
const provider = new NodeTracerProvider({
  spanProcessors: [new LangfuseSpanProcessor({ exporter, publicKey: "pk-test", secretKey: "sk-test", mediaUploadEnabled: false })],
});
beforeAll(() => {
  provider.register();
  jest.spyOn(mongoose.connection, "getClient").mockReturnValue({} as never);
});
afterAll(async () => {
  await provider.shutdown();
  trace.disable();
  context.disable();
});

const STATS = { prompt_eval_count: 100, eval_count: 10 };
const tools = TOOLS as unknown as Record<string, jest.Mock>;
const attr = (span: ReadableSpan, key: string) => span.attributes[`langfuse.observation.${key}`];

beforeEach(() => {
  exporter.reset();
  (getWatchHistory as jest.Mock).mockResolvedValue([]);
  tools.get_watch_history.mockImplementation(async (_args, { state }) => {
    state.history = [{ note: "fun", opinion: "liked", movie: { genre: "Animation" } }];
    state.taste = { rated: 1, likedGenres: [], dislikedGenres: [], likedDirectors: [] };
    return { output: { seen: ["secret"] }, summary: "1 seen" };
  });
  tools.search_movies.mockImplementation(async (_args, { state }) => {
    state.addFound([{ _id: new Types.ObjectId(), title: "Coco", runtime: 105, averageRating: 4 }]);
    return { output: {}, summary: "1 found" };
  });
  const generate = async (req: GenerateJsonRequest<unknown>) => {
    const { properties } = req.schema as { properties: object };
    const fit = { reason: "Warm.", fit: 4 };
    let value: unknown = { message: "Come over!" };
    if ("likes" in properties) value = { likes: "Animation.", avoids: "War." };
    if ("decisions" in properties) value = { decisions: [{ movie: 1, p1: fit, p2: fit }], feedback: "" };
    req.onExchange?.({ request: { model: "m", options: {}, messages: [], format: {} }, content: "{}", stats: STATS } as never);
    return req.validate(value);
  };
  (generateJson as jest.Mock).mockImplementation(generate);
  (chatWithTools as jest.Mock).mockImplementation(async ({ messages, onExchange }) => {
    const toolCalls = messages.length === 2 ? [{ name: "search_movies", arguments: { query: "fun" } }] : [];
    onExchange({ request: { model: "m", options: {}, messages, tools: [] }, content: "", toolCalls, stats: STATS });
    return { message: { role: "assistant", content: "" }, toolCalls };
  });
});

it("one trace, a span per agent, and every step under its own agent", async () => {
  const people = [{ id: String(new Types.ObjectId()), name: "Me" }, { id: String(new Types.ObjectId()), name: "Dana" }];
  const result = await startNight({ approach: "supervisor-code", request: "fun", organizer: people[0], people, maxMinutes: 120 });
  await provider.forceFlush();
  const spans = exporter.getFinishedSpans();

  const root = spans.find((span) => span.name === "movie-night-supervisor-code")!;
  expect(result.traceUrl).toBe(`http://langfuse.test/traces/${root.spanContext().traceId}`);
  expect(root.attributes["session.id"]).toBe(result.id);
  expect(new Set(spans.map((span) => span.spanContext().traceId)).size).toBe(1);

  const agents = spans.filter((span) => attr(span, "type") === "agent");
  expect(agents.map((span) => span.name).sort()).toEqual(
    ["candidates", "evaluator", "invite", "supervisor", "supervisor", "supervisor", "taste (Dana)", "taste (Me)"].sort()
  );
  for (const agent of agents) expect(agent.parentSpanContext?.spanId).toBe(root.spanContext().spanId);

  // The two taste agents ran at the same time, and still each brief is under its own agent.
  const parentOf = (span: ReadableSpan) => agents.find((agent) => agent.spanContext().spanId === span.parentSpanContext?.spanId)?.name;
  expect(spans.filter((span) => span.name === "write_brief").map(parentOf).sort()).toEqual(["taste (Dana)", "taste (Me)"]);
  expect(parentOf(spans.find((span) => span.name === "search_movies")!)).toBe("candidates");
  expect(parentOf(spans.find((span) => span.name === "judge")!)).toBe("evaluator");
});
