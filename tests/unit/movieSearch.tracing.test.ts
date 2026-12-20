// Tracing of the RAG search: runs searchMovies with a real OpenTelemetry provider and an in-memory
// exporter, and checks the Langfuse observations the search creates (names, types, nesting, data).
import { context, trace } from "@opentelemetry/api";
import { LangfuseSpanProcessor } from "@langfuse/otel";
import { InMemorySpanExporter, type ReadableSpan } from "@opentelemetry/sdk-trace-base";
import { NodeTracerProvider } from "@opentelemetry/sdk-trace-node";
import { Types } from "mongoose";

jest.mock("../../src/llm/ollama.client", () => ({ embed: jest.fn(), generateJson: jest.fn() }));
jest.mock("../../src/search/vectorSearch", () => ({
  ...jest.requireActual("../../src/search/vectorSearch"),
  vectorSearchMovies: jest.fn(),
}));
jest.mock("../../src/services/movieEmbedding.service", () => ({
  embedMissingMovies: jest.fn().mockResolvedValue({ embedded: 2, skipped: 0 }),
}));
// Tracing "on" for this file (the real startTracing needs Langfuse keys).
jest.mock("../../src/tracing", () => ({
  isTracing: () => true,
  traceUrl: (id: string) => `http://langfuse.test/traces/${id}`,
}));

import config from "../../src/config";
import { LlmBadResponseError } from "../../src/llm/errors";
import { embed, generateJson, type GenerateJsonRequest } from "../../src/llm/ollama.client";
import { SEARCH_SYSTEM_PROMPT } from "../../src/llm/searchPrompts";
import { vectorSearchMovies } from "../../src/search/vectorSearch";
import { searchMovies } from "../../src/services/movieSearch.service";

// The real Langfuse processor (it adds the propagated trace attributes such as user.id), with an
// in-memory exporter in place of the HTTP one.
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

const embedMock = embed as jest.Mock;
const generate = generateJson as jest.Mock;
const vectorSearch = vectorSearchMovies as jest.Mock;

const VECTOR = Array.from({ length: 768 }, (_, i) => (i % 10) / 100);
const MODEL_OUTPUT = {
  decisions: [
    { movie: 1, reason: "dreams", fits: true },
    { movie: 2, reason: "space", fits: false },
  ],
  answer: "Inception fits: a heist inside dreams.",
};

const hit = (title: string, score: number) => ({ _id: new Types.ObjectId(), title, year: 2010, genre: "Sci-Fi", score });

/** Fake client: reports the exchange like the real one, then validates. */
const answerWith = (content: string) => async (req: GenerateJsonRequest<unknown>) => {
  req.onExchange?.({
    request: {
      model: config.ollamaModel,
      options: { temperature: 0.2, num_ctx: config.ollamaNumCtx },
      messages: [
        { role: "system", content: req.system },
        { role: "user", content: req.user },
      ],
      format: req.schema,
    },
    content,
    stats: { prompt_eval_count: 900, eval_count: 80, total_duration: 3_000_000_000, eval_duration: 2_000_000_000 },
  });
  return req.validate(JSON.parse(content));
};

const attr = (span: ReadableSpan, key: string) => span.attributes[`langfuse.observation.${key}`];
const json = (span: ReadableSpan, key: string) => JSON.parse(String(attr(span, key)));
const byName = (spans: ReadableSpan[], name: string) => {
  const span = spans.find((s) => s.name === name);
  if (!span) throw new Error(`no span ${name}; got ${spans.map((s) => s.name).join(", ")}`);
  return span;
};
const parentId = (span: ReadableSpan) => span.parentSpanContext?.spanId;

beforeEach(() => {
  exporter.reset();
  jest.clearAllMocks();
  embedMock.mockResolvedValue([VECTOR]);
  generate.mockImplementation(answerWith(JSON.stringify(MODEL_OUTPUT)));
});

describe("searchMovies tracing", () => {
  it("records one trace with the request, embedding, retrieval and LLM call", async () => {
    const inception = hit("Inception", 0.86);
    const interstellar = hit("Interstellar", 0.8);
    const offTopic = hit("Toy Story 3", config.searchMinScore - 0.05);
    vectorSearch.mockResolvedValue([inception, interstellar, offTopic]);

    const result = await searchMovies({ q: "a heist inside dreams", limit: 5, answer: true }, { userId: "user-1" });
    const spans = await finishedSpans();

    expect(spans.map((s) => s.name).sort()).toEqual(
      ["catch-up-embeddings", "llm-answer", "movie-search", "query-embedding", "vector-search"].sort()
    );
    const root = byName(spans, "movie-search");
    // One trace; every step is a child of the root observation.
    expect(new Set(spans.map((s) => s.spanContext().traceId)).size).toBe(1);
    for (const span of spans.filter((s) => s !== root)) expect(parentId(span)).toBe(root.spanContext().spanId);

    // Trace identity, and the link returned to the client.
    expect(root.attributes["user.id"]).toBe("user-1");
    expect(root.attributes["langfuse.trace.name"]).toBe("movie-search");
    expect(result.traceId).toBe(root.spanContext().traceId);
    expect(result.traceUrl).toBe(`http://langfuse.test/traces/${root.spanContext().traceId}`);
    expect(json(root, "input")).toEqual({ q: "a heist inside dreams", limit: 5, answer: true });
    expect(json(root, "output").answer).toBe(MODEL_OUTPUT.answer);

    expect(json(byName(spans, "catch-up-embeddings"), "output")).toEqual({ embedded: 2 });

    const embedding = byName(spans, "query-embedding");
    expect(attr(embedding, "type")).toBe("embedding");
    expect(attr(embedding, "input")).toBe("search_query: a heist inside dreams");
    expect(attr(embedding, "model.name")).toBe(config.ollamaEmbedModel);
    expect(json(embedding, "output")).toMatchObject({ dimensions: 768, preview: VECTOR.slice(0, 8) });

    const retriever = byName(spans, "vector-search");
    expect(attr(retriever, "type")).toBe("retriever");
    const { pipeline, minScore } = json(retriever, "input");
    expect(minScore).toBe(config.searchMinScore);
    expect(pipeline[0].$vectorSearch).toMatchObject({ queryVector: "<768 numbers>", limit: 5, numCandidates: 100 });
    expect(json(retriever, "output")).toEqual([
      { title: "Inception", year: 2010, genre: "Sci-Fi", score: 0.86, kept: true },
      { title: "Interstellar", year: 2010, genre: "Sci-Fi", score: 0.8, kept: true },
      { title: "Toy Story 3", year: 2010, genre: "Sci-Fi", score: offTopic.score, kept: false },
    ]);

    const llm = byName(spans, "llm-answer");
    expect(attr(llm, "type")).toBe("generation");
    expect(attr(llm, "model.name")).toBe(config.ollamaModel);
    expect(json(llm, "model.parameters")).toEqual({ temperature: 0.2, num_ctx: config.ollamaNumCtx });
    const messages = json(llm, "input");
    expect(messages[0]).toEqual({ role: "system", content: SEARCH_SYSTEM_PROMPT });
    expect(messages[1].content).toContain("<request>a heist inside dreams</request>");
    // Only the kept hits reach the prompt.
    expect(messages[1].content).toContain("Interstellar");
    expect(messages[1].content).not.toContain("Toy Story 3");
    expect(json(llm, "output")).toEqual({ content: JSON.stringify(MODEL_OUTPUT), parsed: MODEL_OUTPUT });
    expect(json(llm, "usage_details")).toEqual({ input: 900, output: 80 });
    // Metadata is flattened into one attribute per key.
    expect(json(llm, "metadata.citedTitles")).toEqual(["Inception"]);
    expect(json(llm, "metadata.totalMs")).toBe(3000);
    expect(json(llm, "metadata.evalMs")).toBe(2000);
    expect(json(llm, "metadata.schema")).toHaveProperty("required", ["decisions", "answer"]);
  });

  it("records no LLM call when every hit is below the minimum score", async () => {
    vectorSearch.mockResolvedValue([hit("Toy Story 3", config.searchMinScore - 0.1)]);

    const result = await searchMovies({ q: "sourdough bread", limit: 5, answer: true });
    const spans = await finishedSpans();

    expect(result.answer).toBeNull();
    expect(spans.map((s) => s.name)).not.toContain("llm-answer");
    expect(json(byName(spans, "vector-search"), "output")[0].kept).toBe(false);
  });

  it("marks the failing step and the root as ERROR and rethrows", async () => {
    vectorSearch.mockResolvedValue([hit("Inception", 0.9)]);
    generate.mockImplementation(answerWith(JSON.stringify({ decisions: "nope" })));

    await expect(searchMovies({ q: "a heist inside dreams", limit: 5, answer: true })).rejects.toThrow(
      LlmBadResponseError
    );
    const spans = await finishedSpans();

    const llm = byName(spans, "llm-answer");
    expect(attr(llm, "level")).toBe("ERROR");
    expect(String(attr(llm, "status_message"))).toMatch(/answer|decisions/i);
    // The bad raw reply is still recorded, since onExchange runs before validation.
    expect(json(llm, "output").content).toBe(JSON.stringify({ decisions: "nope" }));
    expect(attr(byName(spans, "movie-search"), "level")).toBe("ERROR");
  });
});
