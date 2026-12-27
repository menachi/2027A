/**
 * A chat model on a remote server that speaks the OpenAI API (`/v1/chat/completions`), such as
 * gpt-oss-120b on the college's GPU server. `ollama.client.ts` sends a call here when the model's
 * name is REMOTE_LLM_MODEL; everything above that file doesn't know which server answered.
 *
 * The request and the reply are translated from and to Ollama's format:
 *   format (a JSON schema)     -> response_format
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

interface CompletionBody {
  choices?: { message?: { content?: unknown; tool_calls?: unknown } }[];
  usage?: { prompt_tokens?: unknown; completion_tokens?: unknown };
}

const MAX_ERROR_LENGTH = 300;
const NS_PER_MS = 1_000_000;

export const isRemoteModel = (model: string): boolean => config.remoteLlmUrl !== "" && model === config.remoteLlmModel;

/** Sends one non-streaming chat request to the remote server. */
export const remoteChat = async (request: RemoteChatRequest): Promise<RemoteChatReply> => {
  const startedAt = Date.now();
  const { status, text } = await post("/chat/completions", {
    model: request.model,
    messages: toOpenAiMessages(request.messages),
    temperature: request.temperature,
    stream: false,
    ...(request.format
      ? { response_format: { type: "json_schema", json_schema: { name: "answer", schema: request.format, strict: true } } }
      : {}),
    ...(request.tools?.length ? { tools: request.tools } : {}),
  });

  if (status === 401 || status === 403) {
    throw new LlmUnavailableError(`The remote model server refused the request (HTTP ${status}); check REMOTE_LLM_API_KEY`);
  }
  if (status < 200 || status >= 300) {
    throw new LlmUnavailableError(`Remote model error: HTTP ${status} ${errorDetail(text)}`.trim());
  }

  const body = parseJson(text) as CompletionBody | null;
  const message = body?.choices?.[0]?.message;
  if (!message) throw new LlmBadResponseError("The remote model's response had no message");

  const { prompt_tokens: input, completion_tokens: output } = body?.usage ?? {};
  return {
    message: { content: message.content, tool_calls: toOllamaToolCalls(message.tool_calls) },
    ...(typeof input === "number" ? { prompt_eval_count: input } : {}),
    ...(typeof output === "number" ? { eval_count: output } : {}),
    total_duration: (Date.now() - startedAt) * NS_PER_MS,
  };
};

// ---------- translation ----------

/** Gives every tool call an id, and each tool result the id of the call it answers (same order). */
const toOpenAiMessages = (messages: ChatMessage[]): object[] => {
  let calls = 0;
  let unanswered: string[] = [];
  return messages.map((message) => {
    if (message.role === "tool") {
      return { role: "tool", tool_call_id: unanswered.shift() ?? "call_0", content: message.content };
    }
    if (message.role !== "assistant" || !message.tool_calls?.length) return message;

    const toolCalls = message.tool_calls.map(({ function: call }) => ({
      id: `call_${++calls}`,
      type: "function",
      function: { name: call.name, arguments: JSON.stringify(call.arguments) },
    }));
    unanswered = toolCalls.map((call) => call.id);
    return { role: "assistant", content: message.content, tool_calls: toolCalls };
  });
};

/** Parses the arguments of each call. Unreadable ones become {}, which the tool then rejects. */
const toOllamaToolCalls = (toolCalls: unknown): unknown[] =>
  (Array.isArray(toolCalls) ? toolCalls : []).map((call) => {
    const fn = (call as { function?: { name?: unknown; arguments?: unknown } } | null)?.function;
    const args = typeof fn?.arguments === "string" ? parseJson(fn.arguments) : fn?.arguments;
    return { function: { name: fn?.name, arguments: args ?? {} } };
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
    req.on("error", fail);
    req.end(body);
  });
};
