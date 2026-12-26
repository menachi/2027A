import config from "../../src/config";
import { LlmBadResponseError, LlmUnavailableError } from "../../src/llm/errors";
import { chatWithTools, embed, generateJson } from "../../src/llm/ollama.client";

const fetchMock = jest.spyOn(global, "fetch");

const jsonResponse = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });

const request = {
  system: "SYSTEM",
  user: "USER",
  schema: { type: "object" },
  validate: (value: unknown) => value as { ok: boolean },
};

afterEach(() => fetchMock.mockReset());
afterAll(() => fetchMock.mockRestore());

describe("generateJson", () => {
  it("sends a non-streaming chat request with the schema and num_ctx, and returns the parsed JSON", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: { content: '{"ok":true}' } }));

    await expect(generateJson(request)).resolves.toEqual({ ok: true });

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${config.ollamaUrl}/api/chat`);
    expect(init!.method).toBe("POST");
    expect(init!.signal).toBeInstanceOf(AbortSignal);
    const body = JSON.parse(String(init!.body));
    expect(body).toMatchObject({
      model: config.ollamaModel,
      stream: false,
      format: { type: "object" },
      options: { num_ctx: config.ollamaNumCtx },
      messages: [
        { role: "system", content: "SYSTEM" },
        { role: "user", content: "USER" },
      ],
    });
  });

  it("uses the requested model instead of the default", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: { content: "{}" } }));
    await generateJson({ ...request, model: "other-model" });
    expect(JSON.parse(String(fetchMock.mock.calls[0][1]!.body)).model).toBe("other-model");
  });

  it("runs the validator on the parsed output", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: { content: '{"ok":false}' } }));
    const validate = jest.fn(() => {
      throw new LlmBadResponseError("bad shape");
    });
    await expect(generateJson({ ...request, validate })).rejects.toThrow("bad shape");
    expect(validate).toHaveBeenCalledWith({ ok: false });
  });

  it("maps a connection failure to LlmUnavailableError", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expect(generateJson(request)).rejects.toThrow(LlmUnavailableError);
  });

  it("maps a timeout to LlmUnavailableError", async () => {
    fetchMock.mockRejectedValue(new DOMException("timed out", "TimeoutError"));
    await expect(generateJson(request)).rejects.toThrow(/did not respond/);
  });

  it("maps a missing model to a 503 with an `ollama pull` hint", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: "model 'x' not found" }, 404));
    const err = await generateJson(request).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(LlmUnavailableError);
    expect((err as LlmUnavailableError).status).toBe(503);
    expect((err as Error).message).toMatch(`ollama pull ${config.ollamaModel}`);
  });

  it("maps an Ollama error body (even with HTTP 200) to LlmUnavailableError", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: "failed to initialize the Metal library" }));
    await expect(generateJson(request)).rejects.toThrow(/Metal/);
  });

  it("maps a non-2xx response without a body to LlmUnavailableError", async () => {
    fetchMock.mockResolvedValue(new Response("oops", { status: 500 }));
    await expect(generateJson(request)).rejects.toThrow(LlmUnavailableError);
  });

  it("maps content that isn't JSON to LlmBadResponseError (502)", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: { content: "Sure! Here is..." } }));
    const err = await generateJson(request).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(LlmBadResponseError);
    expect((err as LlmBadResponseError).status).toBe(502);
  });

  it("maps a response without message content to LlmBadResponseError", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ done: true }));
    await expect(generateJson(request)).rejects.toThrow(LlmBadResponseError);
  });
});

describe("chatWithTools", () => {
  const tools = [{ type: "function" as const, function: { name: "search", description: "Finds", parameters: { type: "object" } } }];
  const messages = [{ role: "user" as const, content: "Hi" }];

  it("sends the tools and num_ctx, and returns the tool calls the model asked for", async () => {
    const call = { function: { name: "search", arguments: { q: "x" } } };
    // Unusable calls: no name, and arguments that aren't an object.
    fetchMock.mockResolvedValue(
      jsonResponse({ message: { content: "", tool_calls: [call, { function: {} }, { function: { name: "list", arguments: "x" } }] }, eval_count: 7 })
    );
    const onExchange = jest.fn();

    const result = await chatWithTools({ model: "agent-model", messages, tools, onExchange });

    expect(JSON.parse(String(fetchMock.mock.calls[0][1]!.body))).toMatchObject({
      model: "agent-model", stream: false, messages, tools, options: { num_ctx: config.ollamaNumCtx },
    });
    const toolCalls = [{ name: "search", arguments: { q: "x" } }, { name: "list", arguments: {} }];
    expect(result).toEqual({
      message: { role: "assistant", content: "", tool_calls: toolCalls.map((c) => ({ function: c })) },
      toolCalls,
    });
    expect(onExchange).toHaveBeenCalledWith(expect.objectContaining({ toolCalls, stats: { eval_count: 7 } }));
  });

  it("returns a text reply without tool calls", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: { content: "Done." } }));
    await expect(chatWithTools({ model: "m", messages, tools })).resolves.toEqual({
      message: { role: "assistant", content: "Done." }, toolCalls: [],
    });
  });

  it("maps a model without tool support to a 503, and a reply without a message to a 502", async () => {
    fetchMock.mockResolvedValueOnce(jsonResponse({ error: '"m" does not support tools' }, 400));
    await expect(chatWithTools({ model: "m", messages, tools })).rejects.toBeInstanceOf(LlmUnavailableError);
    fetchMock.mockResolvedValueOnce(jsonResponse({}));
    await expect(chatWithTools({ model: "m", messages, tools })).rejects.toBeInstanceOf(LlmBadResponseError);
  });
});

describe("generateJson onExchange", () => {
  it("reports the request as sent, the raw content and Ollama's stats", async () => {
    fetchMock.mockResolvedValue(
      jsonResponse({ message: { content: '{"ok":true}' }, prompt_eval_count: 12, eval_count: 5, total_duration: 1e9, done: true })
    );
    const onExchange = jest.fn();

    await generateJson({ ...request, onExchange });

    expect(onExchange).toHaveBeenCalledWith({
      request: {
        model: config.ollamaModel,
        options: { temperature: 0.2, num_ctx: config.ollamaNumCtx },
        messages: [
          { role: "system", content: "SYSTEM" },
          { role: "user", content: "USER" },
        ],
        format: { type: "object" },
      },
      content: '{"ok":true}',
      stats: { prompt_eval_count: 12, eval_count: 5, total_duration: 1e9 },
    });
  });

  it("reports the exchange before validation, so a rejected reply is still seen", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: { content: "not json" } }));
    const onExchange = jest.fn();

    await expect(generateJson({ ...request, onExchange })).rejects.toThrow(LlmBadResponseError);
    expect(onExchange).toHaveBeenCalledWith(expect.objectContaining({ content: "not json", stats: {} }));
  });

  it("ignores an observer that throws", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ message: { content: '{"ok":true}' } }));
    const warn = jest.spyOn(console, "warn").mockImplementation(() => {});
    const onExchange = () => {
      throw new Error("observer bug");
    };

    await expect(generateJson({ ...request, onExchange })).resolves.toEqual({ ok: true });
    expect(warn).toHaveBeenCalled();
    warn.mockRestore();
  });
});

describe("embed", () => {
  const vector = (n = config.embedDimensions) => Array.from({ length: n }, (_, i) => i / n);

  it("posts all inputs to /api/embed with the embedding model and returns one vector each", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ embeddings: [vector(), vector()] }));

    await expect(embed(["a", "b"])).resolves.toHaveLength(2);

    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${config.ollamaUrl}/api/embed`);
    expect(JSON.parse(String(init!.body))).toEqual({
      model: config.ollamaEmbedModel,
      input: ["a", "b"],
      truncate: true,
    });
  });

  it("makes no request for an empty input", async () => {
    await expect(embed([])).resolves.toEqual([]);
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects vectors of the wrong dimension with LlmBadResponseError", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ embeddings: [vector(10)] }));
    await expect(embed(["a"])).rejects.toThrow(/EMBED_DIMENSIONS/);
  });

  it("rejects the wrong number of vectors", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ embeddings: [vector()] }));
    await expect(embed(["a", "b"])).rejects.toThrow(LlmBadResponseError);
  });

  it("maps a missing embedding model to a 503 with an `ollama pull` hint", async () => {
    fetchMock.mockResolvedValue(jsonResponse({ error: "model 'x' not found" }, 404));
    await expect(embed(["a"])).rejects.toThrow(`ollama pull ${config.ollamaEmbedModel}`);
  });

  it("maps a connection failure to LlmUnavailableError", async () => {
    fetchMock.mockRejectedValue(new TypeError("fetch failed"));
    await expect(embed(["a"])).rejects.toThrow(LlmUnavailableError);
  });
});
