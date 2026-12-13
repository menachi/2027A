import config from "../../src/config";
import { LlmBadResponseError, LlmUnavailableError } from "../../src/llm/errors";
import { generateJson } from "../../src/llm/ollama.client";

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
