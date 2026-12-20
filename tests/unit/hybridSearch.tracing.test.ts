// Tracing of the hybrid search: runs hybridSearchMovies with a real OpenTelemetry provider and an
// in-memory exporter, and checks the Langfuse observations (both retrievers, the fusion, the LLM).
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
jest.mock("../../src/search/textSearch", () => ({
  ...jest.requireActual("../../src/search/textSearch"),
  textSearchMovies: jest.fn(),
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
import { embed, generateJson, type GenerateJsonRequest } from "../../src/llm/ollama.client";
import { SEARCH_SYSTEM_PROMPT } from "../../src/llm/searchPrompts";
import { RRF_K } from "../../src/search/rankFusion";
import { textSearchMovies } from "../../src/search/textSearch";
import { vectorSearchMovies } from "../../src/search/vectorSearch";
import { hybridSearchMovies } from "../../src/services/hybridSearch.service";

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
const textSearch = textSearchMovies as jest.Mock;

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
  textSearch.mockResolvedValue([]);
  generate.mockImplementation(answerWith(JSON.stringify(MODEL_OUTPUT)));
});

describe("hybridSearchMovies tracing", () => {
  it("records both retrievers, the fusion and the LLM call in one trace", async () => {
    const inception = hit("Inception", 0.86);
    const interstellar = hit("Interstellar", 0.8);
    const offTopic = hit("Toy Story 3", config.searchMinScore - 0.05);
    const memento = hit("Memento", 7.5); // BM25 score
    vectorSearch.mockResolvedValue([inception, interstellar, offTopic]);
    // The keyword list finds Memento, and Inception second (same _id as the vector hit).
    textSearch.mockResolvedValue([memento, { ...inception, score: 4.2 }]);

    const result = await hybridSearchMovies({ q: "a heist inside dreams", limit: 2, answer: true }, { userId: "user-1" });
    const spans = await finishedSpans();

    expect(spans.map((s) => s.name).sort()).toEqual(
      ["catch-up-embeddings", "hybrid-search", "llm-answer", "query-embedding", "rank-fusion", "text-search", "vector-search"].sort()
    );
    const root = byName(spans, "hybrid-search");
    expect(new Set(spans.map((s) => s.spanContext().traceId)).size).toBe(1);
    for (const span of spans.filter((s) => s !== root)) expect(parentId(span)).toBe(root.spanContext().spanId);
    expect(root.attributes["user.id"]).toBe("user-1");
    expect(root.attributes["langfuse.trace.name"]).toBe("movie-hybrid-search");
    expect(root.attributes["langfuse.trace.tags"]).toEqual(["search", "hybrid"]);
    expect(result.traceUrl).toBe(`http://langfuse.test/traces/${root.spanContext().traceId}`);
    expect(json(root, "output").mode).toBe("hybrid");

    // Each list is asked for more candidates than the final limit.
    const vector = byName(spans, "vector-search");
    expect(json(vector, "input").pipeline[0].$vectorSearch).toMatchObject({ queryVector: "<768 numbers>", limit: 20 });
    expect(json(vector, "output").map((h: { kept: boolean }) => h.kept)).toEqual([true, true, false]);

    const text = byName(spans, "text-search");
    expect(attr(text, "type")).toBe("retriever");
    expect(json(text, "input").pipeline[0].$search.index).toBe("movie_text_index");
    expect(json(text, "output")).toEqual([
      { title: "Memento", year: 2010, genre: "Sci-Fi", score: 7.5 },
      { title: "Inception", year: 2010, genre: "Sci-Fi", score: 4.2 },
    ]);

    // Inception (vector #1, text #2) beats Memento (text #1 only); the off-topic hit never enters.
    const fusion = byName(spans, "rank-fusion");
    expect(json(fusion, "input")).toMatchObject({ k: RRF_K, weights: { vector: 1, text: 1 }, limit: 2 });
    expect(json(fusion, "output")).toEqual([
      { title: "Inception", rrf: expect.any(Number), vectorRank: 1, textRank: 2, kept: true },
      { title: "Memento", rrf: expect.any(Number), vectorRank: null, textRank: 1, kept: true },
      { title: "Interstellar", rrf: expect.any(Number), vectorRank: 2, textRank: null, kept: false },
    ]);
    expect(json(fusion, "metadata.inBoth")).toBe(1);

    // Only the fused top `limit` reach the prompt.
    const llm = byName(spans, "llm-answer");
    expect(json(llm, "input")[0]).toEqual({ role: "system", content: SEARCH_SYSTEM_PROMPT });
    expect(json(llm, "input")[1].content).toContain("Memento");
    expect(json(llm, "input")[1].content).not.toContain("Interstellar");
    expect(json(llm, "metadata.citedTitles")).toEqual(["Inception"]);

    expect(result.results).toEqual([
      expect.objectContaining({
        title: "Inception",
        cited: true,
        vector: { rank: 1, score: 0.86 },
        text: { rank: 2, score: 4.2 },
        score: Math.round((1 / (RRF_K + 1) + 1 / (RRF_K + 2)) * 100_000) / 100_000,
      }),
      expect.objectContaining({ title: "Memento", cited: false, text: { rank: 1, score: 7.5 } }),
    ]);
    expect(result.results[1]).not.toHaveProperty("vector");
    expect(result.fusion).toEqual({
      method: "rrf",
      k: RRF_K,
      weights: { vector: 1, text: 1 },
      candidatesPerList: 20,
      minVectorScore: config.searchMinScore,
    });
  });

  it("records no LLM call when neither list finds anything", async () => {
    vectorSearch.mockResolvedValue([hit("Toy Story 3", config.searchMinScore - 0.1)]);

    const result = await hybridSearchMovies({ q: "sourdough bread", limit: 5, answer: true });
    const spans = await finishedSpans();

    expect(result.results).toEqual([]);
    expect(result.answer).toBeNull();
    expect(spans.map((s) => s.name)).not.toContain("llm-answer");
  });

  it("marks a failing retriever and the root as ERROR and rethrows", async () => {
    vectorSearch.mockResolvedValue([]);
    textSearch.mockRejectedValue(new Error("index not found"));

    await expect(hybridSearchMovies({ q: "dreams", limit: 5, answer: true })).rejects.toThrow("index not found");
    const spans = await finishedSpans();
    expect(attr(byName(spans, "text-search"), "level")).toBe("ERROR");
    expect(attr(byName(spans, "hybrid-search"), "level")).toBe("ERROR");
  });
});
