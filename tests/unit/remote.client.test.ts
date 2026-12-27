import http from "node:http";
import type { AddressInfo } from "node:net";
import config from "../../src/config";
import { LlmBadResponseError, LlmUnavailableError } from "../../src/llm/errors";
import { chatWithTools, generateJson, type ToolSpec } from "../../src/llm/ollama.client";

// A small local server plays the remote one, so the real HTTP code runs.
type Received = { path?: string; headers: http.IncomingHttpHeaders; body: any };
let received: Received[] = [];
let reply: { status: number; body: string } | "never";

const server = http.createServer((req, res) => {
  let text = "";
  req.on("data", (chunk) => (text += chunk));
  req.on("end", () => {
    received.push({ path: req.url, headers: req.headers, body: JSON.parse(text) });
    if (reply === "never") return;
    res.writeHead(reply.status).end(reply.body);
  });
});

const original = { ...config };
const fetchMock = jest.spyOn(global, "fetch");

const answerWith = (...output: object[]) => {
  // The model's reasoning comes first, and is never part of the answer.
  const reasoning = { type: "reasoning", content: [{ type: "reasoning_text", text: "Hmm." }] };
  reply = { status: 200, body: JSON.stringify({ output: [reasoning, ...output], usage: { input_tokens: 12, output_tokens: 5 } }) };
};
const text = (value: string) => ({ type: "message", role: "assistant", content: [{ type: "output_text", text: value }] });

const question = {
  model: "gpt-oss-120b",
  system: "SYSTEM",
  user: "USER",
  schema: { type: "object" },
  validate: (value: unknown) => value as { ok: boolean },
};
const tools: ToolSpec[] = [{ type: "function", function: { name: "search", description: "d", parameters: { type: "object" } } }];

beforeAll(() => new Promise<void>((done) => server.listen(0, "127.0.0.1", done)));
afterAll(() => {
  fetchMock.mockRestore();
  server.closeAllConnections();
  return new Promise((done) => server.close(done));
});
beforeEach(() => {
  received = [];
  Object.assign(config, original, {
    remoteLlmUrl: `http://127.0.0.1:${(server.address() as AddressInfo).port}/v1`,
    remoteLlmHostname: "model.example.com",
    remoteLlmModel: "gpt-oss-120b",
    remoteLlmApiKey: "",
  });
  fetchMock.mockReset();
});

describe("the remote model", () => {
  it("gets generateJson calls in the OpenAI format, under its host name", async () => {
    answerWith(text('{"ok":true}'));
    const onExchange = jest.fn();
    await expect(generateJson({ ...question, onExchange })).resolves.toEqual({ ok: true });

    expect(fetchMock).not.toHaveBeenCalled();
    const [{ path, headers, body }] = received;
    expect(path).toBe("/v1/responses");
    expect(headers.host).toBe("model.example.com");
    expect(headers.authorization).toBeUndefined();
    expect(body).toEqual({
      model: "gpt-oss-120b",
      input: [
        { role: "system", content: "SYSTEM" },
        { role: "user", content: "USER" },
      ],
      temperature: 0.2,
      stream: false,
      store: false,
      text: { format: { type: "json_schema", name: "answer", schema: { type: "object" }, strict: true } },
    });
    const { request, stats } = onExchange.mock.calls[0][0];
    expect(request.options).toEqual({ temperature: 0.2 });
    expect(stats).toMatchObject({ prompt_eval_count: 12, eval_count: 5 });
  });

  it("sends the API key when there is one", async () => {
    config.remoteLlmApiKey = "test-key";
    answerWith(text("{}"));
    await generateJson(question);
    expect(received[0].headers.authorization).toBe("Bearer test-key");
  });

  it("translates tool calls and their results both ways", async () => {
    answerWith({ type: "function_call", call_id: "x", name: "search", arguments: '{"q":"b"}' });
    const call = (q: string) => ({ function: { name: "search", arguments: { q } } });
    const { toolCalls, message } = await chatWithTools({
      model: "gpt-oss-120b",
      tools,
      messages: [
        { role: "user", content: "hi" },
        { role: "assistant", content: "", tool_calls: [call("1"), call("2")] },
        { role: "tool", tool_name: "search", content: "one" },
        { role: "tool", tool_name: "search", content: "two" },
        { role: "assistant", content: "", tool_calls: [call("3")] },
        { role: "tool", tool_name: "search", content: "three" },
      ],
    });
    expect(toolCalls).toEqual([{ name: "search", arguments: { q: "b" } }]);
    expect(message.content).toBe("");

    const { input, tools: sentTools } = received[0].body;
    expect(sentTools).toEqual([{ type: "function", name: "search", description: "d", parameters: { type: "object" } }]);
    expect(input).toEqual([
      { role: "user", content: "hi" },
      { type: "function_call", call_id: "call_1", name: "search", arguments: '{"q":"1"}' },
      { type: "function_call", call_id: "call_2", name: "search", arguments: '{"q":"2"}' },
      { type: "function_call_output", call_id: "call_1", output: "one" },
      { type: "function_call_output", call_id: "call_2", output: "two" },
      { type: "function_call", call_id: "call_3", name: "search", arguments: '{"q":"3"}' },
      { type: "function_call_output", call_id: "call_3", output: "three" },
    ]);
  });

  it("maps the server's failures to our errors", async () => {
    reply = { status: 401, body: "{}" };
    await expect(generateJson(question)).rejects.toThrow(/REMOTE_LLM_API_KEY/);
    reply = { status: 400, body: JSON.stringify({ error: { message: "context too long" } }) };
    await expect(generateJson(question)).rejects.toThrow(/HTTP 400 context too long/);
    reply = { status: 502, body: "<html>Bad gateway</html>" };
    await expect(generateJson(question)).rejects.toThrow(/HTTP 502$/);
    reply = { status: 504, body: "activator request timeout" };
    await expect(generateJson(question)).rejects.toThrow(/asleep/);
    reply = { status: 200, body: "{}" };
    await expect(generateJson(question)).rejects.toThrow(LlmBadResponseError);
  });

  it("gives up after the time limit, and when nothing listens", async () => {
    reply = "never";
    config.remoteLlmTimeoutMs = 50;
    await expect(generateJson(question)).rejects.toThrow(/did not respond within 50 ms/);
    config.remoteLlmTimeoutMs = 5000;
    config.remoteLlmUrl = "http://127.0.0.1:1/v1";
    const err = await generateJson(question).catch((e: unknown) => e);
    expect(err).toBeInstanceOf(LlmUnavailableError);
    expect((err as Error).message).not.toContain("127.0.0.1");
  });

  it("says within seconds that the VPN may be off, when connecting hangs", async () => {
    config.remoteLlmUrl = "http://192.0.2.1/v1"; // reserved for documentation: never answers
    const startedAt = Date.now();
    await expect(generateJson(question)).rejects.toThrow(/VPN/);
    expect(Date.now() - startedAt).toBeLessThan(8000);
  }, 10_000);

  it("isn't used for other models, or when no address is set", async () => {
    fetchMock.mockImplementation(async () => new Response(JSON.stringify({ message: { content: "{}" } })));
    await generateJson({ ...question, model: "llama3.1:8b" });
    config.remoteLlmUrl = "";
    await generateJson(question);
    expect(fetchMock).toHaveBeenCalledTimes(2);
    expect(received).toHaveLength(0);
  });
});
