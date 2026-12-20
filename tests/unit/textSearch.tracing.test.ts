// Tracing of the text (keyword) search: runs keywordSearchMovies with a real OpenTelemetry provider
// and an in-memory exporter, and checks the Langfuse observations (no embedding, no vector search).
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
import { textSearchMovies } from "../../src/search/textSearch";
import { vectorSearchMovies } from "../../src/search/vectorSearch";
import { keywordSearchMovies } from "../../src/services/textSearch.service";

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

describe("keywordSearchMovies tracing", () => {
  it("records the keyword retrieval and the LLM call, without embeddings", async () => {
    textSearch.mockResolvedValue([hit("Inception", 9.25), hit("Interstellar", 3.5)]);

    const result = await keywordSearchMovies({ q: "dream heist", limit: 5, genre: "Sci-Fi", answer: true }, { userId: "user-1" });
    const spans = await finishedSpans();

    expect(spans.map((s) => s.name).sort()).toEqual(["llm-answer", "text-search", "text-search-request"]);
    const root = byName(spans, "text-search-request");
    for (const span of spans.filter((s) => s !== root)) expect(parentId(span)).toBe(root.spanContext().spanId);
    expect(root.attributes["user.id"]).toBe("user-1");
    expect(root.attributes["langfuse.trace.name"]).toBe("movie-text-search");
    expect(root.attributes["langfuse.trace.tags"]).toEqual(["search", "text"]);
    expect(result.traceUrl).toBe(`http://langfuse.test/traces/${root.spanContext().traceId}`);

    const text = byName(spans, "text-search");
    expect(attr(text, "type")).toBe("retriever");
    const { query, pipeline } = json(text, "input");
    expect(query).toBe("dream heist");
    expect(pipeline[0].$search.compound.filter).toEqual([{ equals: { path: "genre", value: "Sci-Fi" } }]);
    expect(json(text, "output")).toEqual([
      { title: "Inception", year: 2010, genre: "Sci-Fi", score: 9.25 },
      { title: "Interstellar", year: 2010, genre: "Sci-Fi", score: 3.5 },
    ]);

    const llm = byName(spans, "llm-answer");
    expect(json(llm, "input")[0]).toEqual({ role: "system", content: SEARCH_SYSTEM_PROMPT });
    expect(json(llm, "metadata.citedTitles")).toEqual(["Inception"]);

    expect(embedMock).not.toHaveBeenCalled();
    expect(vectorSearch).not.toHaveBeenCalled();
    expect(result).toMatchObject({
      mode: "text",
      answer: MODEL_OUTPUT.answer,
      model: config.ollamaModel,
      results: [
        { title: "Inception", score: 9.25, cited: true },
        { title: "Interstellar", score: 3.5, cited: false },
      ],
    });
  });

  it("records no LLM call when no word matches", async () => {
    const result = await keywordSearchMovies({ q: "sourdough", limit: 5, answer: true });
    const spans = await finishedSpans();
    expect(result).toMatchObject({ results: [], answer: null, model: null });
    expect(spans.map((s) => s.name)).not.toContain("llm-answer");
  });

  it("marks the failing retriever and the root as ERROR and rethrows", async () => {
    textSearch.mockRejectedValue(new Error("index not found"));
    await expect(keywordSearchMovies({ q: "dreams", limit: 5, answer: true })).rejects.toThrow("index not found");
    const spans = await finishedSpans();
    expect(attr(byName(spans, "text-search"), "level")).toBe("ERROR");
    expect(attr(byName(spans, "text-search-request"), "level")).toBe("ERROR");
  });
});
