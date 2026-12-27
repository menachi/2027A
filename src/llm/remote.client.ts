/**
 * A chat model on a remote server that speaks the OpenAI API, such as gpt-oss-120b on the college's
 * GPU server. `ollama.client.ts` sends a call here when the model's name is REMOTE_LLM_MODEL;
 * everything above that file doesn't know which server answered.
 *
 * It uses `/v1/responses` and not the older `/v1/chat/completions`: our vLLM server runs without a
 * tool parser, so there it silently drops the model's tool calls and returns an empty message.
 *
 * The request and the reply are translated from and to Ollama's format:
 *   messages                   -> `input`: messages, tool calls and tool results are separate items
 *   format (a JSON schema)     -> text.format
 *   tool call arguments        an object in Ollama, a JSON string in the OpenAI API
 *   tool results               matched by name in Ollama, by the call's id in the OpenAI API
 */
import http from "node:http";
import https from "node:https";
import config from "../config";
import { LlmBadResponseError, LlmUnavailableError } from "./errors";
import type { ChatMessage, LlmStats, ToolSpec } from "./ollama.client";

export interface RemoteChatRequest {
  model: string;
  messages: ChatMessage[];
  temperature: number;
  // JSON schema of the answer (structured outputs).
  format?: object;
  tools?: ToolSpec[];
}

/** The reply in the shape of Ollama's `/api/chat`. */
export interface RemoteChatReply extends LlmStats {
  message?: { content?: unknown; tool_calls?: unknown };
}

/** One part of the model's output: a message, a tool call, or its reasoning (which we skip). */
interface OutputItem {
  type?: unknown;
  // message
  content?: { type?: unknown; text?: unknown }[];
  // function_call
  name?: unknown;
  arguments?: unknown;
}

interface ResponseBody {
  output?: OutputItem[];
  usage?: { input_tokens?: unknown; output_tokens?: unknown };
}

const MAX_ERROR_LENGTH = 300;
const NS_PER_MS = 1_000_000;
// With the VPN off nothing answers at all: say so after seconds, not after the whole time limit.
const CONNECT_TIMEOUT_MS = 5_000;

export const isRemoteModel = (model: string): boolean => config.remoteLlmUrl !== "" && model === config.remoteLlmModel;

/** Sends one non-streaming chat request to the remote server. */
export const remoteChat = async (request: RemoteChatRequest): Promise<RemoteChatReply> => {
  const startedAt = Date.now();
  const { status, text } = await post("/responses", {
    model: request.model,
    input: toInputItems(request.messages),
    temperature: request.temperature,
    stream: false,
    store: false,
    ...(request.format
      ? { text: { format: { type: "json_schema", name: "answer", schema: request.format, strict: true } } }
      : {}),
    ...(request.tools?.length ? { tools: request.tools.map((tool) => ({ type: "function", ...tool.function })) } : {}),
  });

  if (status === 401 || status === 403) {
    throw new LlmUnavailableError(`The remote model server refused the request (HTTP ${status}); check REMOTE_LLM_API_KEY`);
  }
  if (status === 504) {
    throw new LlmUnavailableError("The remote model is asleep and didn't wake up in time; try again in a few minutes");
  }
  if (status < 200 || status >= 300) {
    throw new LlmUnavailableError(`Remote model error: HTTP ${status} ${errorDetail(text)}`.trim());
  }

  const body = parseJson(text) as ResponseBody | null;
  const items = Array.isArray(body?.output) ? body.output : [];
  const messages = items.filter((item) => item.type === "message");
  const calls = items.filter((item) => item.type === "function_call");
  if (messages.length === 0 && calls.length === 0) {
    throw new LlmBadResponseError("The remote model's response had no message and no tool call");
  }

  const { input_tokens: input, output_tokens: output } = body?.usage ?? {};
  return {
    message: { content: messages.map(textOf).join(""), tool_calls: calls.map(toOllamaToolCall) },
    ...(typeof input === "number" ? { prompt_eval_count: input } : {}),
    ...(typeof output === "number" ? { eval_count: output } : {}),
    total_duration: (Date.now() - startedAt) * NS_PER_MS,
  };
};

// ---------- translation ----------

/** Gives every tool call an id, and each tool result the id of the call it answers (same order). */
const toInputItems = (messages: ChatMessage[]): object[] => {
  let calls = 0;
  let unanswered: string[] = [];
  return messages.flatMap((message): object[] => {
    if (message.role === "tool") {
      return [{ type: "function_call_output", call_id: unanswered.shift() ?? "call_0", output: message.content }];
    }
    const { role, content } = message;
    if (role !== "assistant" || !message.tool_calls?.length) return [{ role, content }];

    const toolCalls = message.tool_calls.map(({ function: call }) => ({
      type: "function_call",
      call_id: `call_${++calls}`,
      name: call.name,
      arguments: JSON.stringify(call.arguments),
    }));
    unanswered = toolCalls.map((call) => call.call_id);
    return content ? [{ role, content }, ...toolCalls] : toolCalls;
  });
};

const textOf = (message: OutputItem): string =>
  (message.content ?? []).map((part) => (part.type === "output_text" && typeof part.text === "string" ? part.text : "")).join("");

/** Parses a call's arguments. Unreadable ones become {}, which the tool then rejects. */
const toOllamaToolCall = ({ name, arguments: args }: OutputItem): object => ({
  function: { name, arguments: (typeof args === "string" ? parseJson(args) : args) ?? {} },
});

const parseJson = (text: string): unknown => {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
};

/** The server's own error message. An HTML page (a proxy's 404 or 502) says nothing useful. */
const errorDetail = (text: string): string => {
  const body = parseJson(text) as { error?: { message?: unknown } | string; message?: unknown } | null;
  const detail = typeof body?.error === "object" ? body.error?.message : (body?.error ?? body?.message);
  return typeof detail === "string" ? detail.slice(0, MAX_ERROR_LENGTH) : "";
};

// ---------- HTTP ----------

/**
 * POSTs JSON to the server. Not with fetch: the server is reached by its IP address (its name isn't
 * in the DNS), and picks the model by the host name. So the name goes in the Host header, and in
 * `servername` for TLS, which also keeps the certificate check on.
 */
const post = (path: string, payload: object): Promise<{ status: number; text: string }> => {
  const url = new URL(config.remoteLlmUrl + path);
  const { request } = url.protocol === "https:" ? https : http;
  const body = JSON.stringify(payload);
  const signal = AbortSignal.timeout(config.remoteLlmTimeoutMs);

  return new Promise((resolve, reject) => {
    // The message reaches the API's clients, so it doesn't name the internal address.
    const fail = () =>
      reject(
        new LlmUnavailableError(
          signal.aborted
            ? `The remote model did not respond within ${config.remoteLlmTimeoutMs} ms`
            : "Cannot reach the remote model server (is the VPN on?)"
        )
      );
    const req = request(
      url,
      {
        method: "POST",
        signal,
        ...(config.remoteLlmHostname ? { servername: config.remoteLlmHostname } : {}),
        headers: {
          Host: config.remoteLlmHostname || url.host,
          "Content-Type": "application/json",
          "Content-Length": Buffer.byteLength(body),
          ...(config.remoteLlmApiKey ? { Authorization: `Bearer ${config.remoteLlmApiKey}` } : {}),
        },
      },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (chunk: Buffer) => chunks.push(chunk));
        res.on("end", () => resolve({ status: res.statusCode ?? 0, text: Buffer.concat(chunks).toString("utf8") }));
        res.on("error", fail);
      }
    );
    const connectTimer = setTimeout(() => req.destroy(new Error("connect timeout")), CONNECT_TIMEOUT_MS);
    req.on("socket", (socket) => {
      const connected = () => clearTimeout(connectTimer);
      if (socket.connecting) socket.once("connect", connected);
      else connected(); // a kept-alive connection from an earlier call
    });
    req.on("close", () => clearTimeout(connectTimer));
    req.on("error", fail);
    req.end(body);
  });
};
