import config from "../config";
import { LlmBadResponseError, LlmUnavailableError } from "./errors";
import { isRemoteModel, remoteChat } from "./remote.client";

export interface GenerateJsonRequest<T> {
  // Defaults to config.ollamaModel.
  model?: string;
  system: string;
  user: string;
  // JSON schema passed as Ollama's `format` (structured outputs).
  schema: object;
  // Checks the parsed output and returns it typed; throws LlmBadResponseError if unusable.
  validate: (value: unknown) => T;
  // Optional observer (tracing): called with what was sent and what came back, BEFORE the
  // content is parsed and validated, so a response that fails validation is seen too.
  onExchange?: (exchange: LlmExchange) => void;
}

/** Ollama's timing and token stats for one chat call (durations in nanoseconds). */
export interface LlmStats {
  prompt_eval_count?: number;
  eval_count?: number;
  total_duration?: number;
  load_duration?: number;
  prompt_eval_duration?: number;
  eval_duration?: number;
}

/** num_ctx is Ollama's; a remote model's context is set on its server. */
type ChatOptions = { temperature: number } | { temperature: number; num_ctx: number };

export interface LlmExchange {
  request: {
    model: string;
    options: ChatOptions;
    messages: { role: "system" | "user"; content: string }[];
    format: object;
  };
  // The raw message content (null if the response had none).
  content: string | null;
  stats: LlmStats;
}

const STAT_KEYS = [
  "prompt_eval_count",
  "eval_count",
  "total_duration",
  "load_duration",
  "prompt_eval_duration",
  "eval_duration",
] as const;

interface OllamaChatResponse extends Partial<Record<(typeof STAT_KEYS)[number], unknown>> {
  message?: { content?: unknown; tool_calls?: unknown };
  error?: unknown;
}

interface OllamaEmbedResponse {
  embeddings?: unknown;
  error?: unknown;
}

const MAX_ERROR_LENGTH = 300;

/**
 * POSTs to an Ollama endpoint and returns the parsed body. Maps network errors, timeouts,
 * Ollama errors and missing models to LlmUnavailableError (503).
 */
const postOllama = async <B extends { error?: unknown }>(
  path: string,
  model: string,
  payload: object
): Promise<B | null> => {
  let response: Response;
  try {
    response = await fetch(`${config.ollamaUrl}${path}`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ model, ...payload }),
      signal: AbortSignal.timeout(config.ollamaTimeoutMs),
    });
  } catch (err) {
    // AbortSignal.timeout rejects with a DOMException named "TimeoutError" (checked by name,
    // since DOMException isn't always `instanceof Error` across realms, e.g. under Jest).
    if ((err as { name?: unknown } | null)?.name === "TimeoutError") {
      throw new LlmUnavailableError(`LLM did not respond within ${config.ollamaTimeoutMs} ms`);
    }
    throw new LlmUnavailableError(`Cannot reach Ollama at ${config.ollamaUrl}`);
  }

  const body = (await response.json().catch(() => null)) as B | null;

  if (!response.ok || body?.error) {
    const detail = typeof body?.error === "string" ? body.error : `HTTP ${response.status}`;
    if (/model .* not found/i.test(detail)) {
      throw new LlmUnavailableError(`Model "${model}" is not available; run: ollama pull ${model}`);
    }
    throw new LlmUnavailableError(`Ollama error: ${detail.slice(0, MAX_ERROR_LENGTH)}`);
  }
  return body;
};

const readStats = (body: OllamaChatResponse | null): LlmStats => {
  const stats: LlmStats = {};
  for (const key of STAT_KEYS) {
    const value = body?.[key];
    if (typeof value === "number") stats[key] = value;
  }
  return stats;
};

/** Calls an exchange observer (tracing). An observer must never break the LLM call. */
const notify = <E>(observer: ((exchange: E) => void) | undefined, exchange: E): void => {
  try {
    observer?.(exchange);
  } catch (err) {
    console.warn("LLM onExchange observer failed:", err);
  }
};

const chatOptions = (model: string): ChatOptions =>
  isRemoteModel(model) ? { temperature: 0.2 } : { temperature: 0.2, num_ctx: config.ollamaNumCtx };

/** One non-streaming chat call, to Ollama or, for REMOTE_LLM_MODEL, to the remote server. */
const chat = (
  model: string,
  payload: { messages: ChatMessage[]; options: ChatOptions; format?: object; tools?: ToolSpec[] }
): Promise<OllamaChatResponse | null> => {
  if (isRemoteModel(model)) {
    const { options, ...rest } = payload;
    return remoteChat({ model, temperature: options.temperature, ...rest });
  }
  return postOllama<OllamaChatResponse>("/api/chat", model, { stream: false, ...payload });
};

/** Sends one non-streaming chat request to the model and returns the validated JSON output. */
export const generateJson = async <T>(request: GenerateJsonRequest<T>): Promise<T> => {
  const model = request.model ?? config.ollamaModel;
  const sent: LlmExchange["request"] = {
    model,
    options: chatOptions(model),
    messages: [
      { role: "system", content: request.system },
      { role: "user", content: request.user },
    ],
    format: request.schema,
  };
  const body = await chat(model, {
    format: sent.format,
    options: sent.options,
    messages: sent.messages,
  });

  const content = body?.message?.content;
  notify(request.onExchange, {
    request: sent,
    content: typeof content === "string" ? content : null,
    stats: readStats(body),
  });
  if (typeof content !== "string") {
    throw new LlmBadResponseError("LLM response had no message content");
  }

  let parsed: unknown;
  try {
    parsed = JSON.parse(content);
  } catch {
    throw new LlmBadResponseError("LLM returned invalid JSON");
  }
  return request.validate(parsed);
};

// ---------- tool calling ----------

/** A tool as Ollama's `tools` expects it: a name, a description (a prompt!) and a JSON schema. */
export interface ToolSpec {
  type: "function";
  function: { name: string; description: string; parameters: object };
}

export interface ToolCallRequest {
  name: string;
  arguments: Record<string, unknown>;
}

export type ChatMessage =
  | { role: "system" | "user"; content: string }
  | { role: "assistant"; content: string; tool_calls?: { function: ToolCallRequest }[] }
  | { role: "tool"; tool_name: string; content: string };

export interface ToolChatExchange {
  request: {
    model: string;
    options: ChatOptions;
    messages: ChatMessage[];
    tools: ToolSpec[];
  };
  content: string;
  toolCalls: ToolCallRequest[];
  stats: LlmStats;
}

/**
 * One chat turn with tools. The model answers with text, or asks for tool calls: it never runs
 * anything itself, the caller does. A model without tool support is an LlmUnavailableError (503).
 */
export const chatWithTools = async (request: {
  model: string;
  messages: ChatMessage[];
  tools: ToolSpec[];
  onExchange?: (exchange: ToolChatExchange) => void;
}): Promise<{ message: Extract<ChatMessage, { role: "assistant" }>; toolCalls: ToolCallRequest[] }> => {
  const { model } = request;
  const sent: ToolChatExchange["request"] = {
    model,
    options: chatOptions(model),
    // A copy: the caller keeps appending to its history, the trace must show this call's input.
    messages: [...request.messages],
    tools: request.tools,
  };
  const { messages, tools, options } = sent;
  const body = await chat(model, { messages, tools, options });
  if (!body?.message) throw new LlmBadResponseError("LLM response had no message");

  const content = typeof body.message.content === "string" ? body.message.content : "";
  const toolCalls: ToolCallRequest[] = [];
  for (const call of Array.isArray(body.message.tool_calls) ? body.message.tool_calls : []) {
    const fn = (call as { function?: { name?: unknown; arguments?: unknown } } | null)?.function;
    if (typeof fn?.name !== "string") continue;
    const args = fn.arguments;
    toolCalls.push({
      name: fn.name,
      arguments: typeof args === "object" && args !== null && !Array.isArray(args) ? (args as Record<string, unknown>) : {},
    });
  }
  notify(request.onExchange, { request: sent, content, toolCalls, stats: readStats(body) });
  return {
    message: {
      role: "assistant",
      content,
      ...(toolCalls.length ? { tool_calls: toolCalls.map((call) => ({ function: call })) } : {}),
    },
    toolCalls,
  };
};

/**
 * Embeds each text with the embedding model (one vector per input, in order).
 * Checks the count and the dimension, since the vector index has a fixed numDimensions.
 */
export const embed = async (texts: string[]): Promise<number[][]> => {
  if (texts.length === 0) return [];
  const body = await postOllama<OllamaEmbedResponse>("/api/embed", config.ollamaEmbedModel, {
    input: texts,
    truncate: true,
  });

  const embeddings = body?.embeddings;
  if (!Array.isArray(embeddings) || embeddings.length !== texts.length) {
    throw new LlmBadResponseError("Embedding response had the wrong number of vectors");
  }
  for (const vector of embeddings) {
    if (
      !Array.isArray(vector) ||
      vector.length !== config.embedDimensions ||
      !vector.every((x) => typeof x === "number" && Number.isFinite(x))
    ) {
      throw new LlmBadResponseError(
        `Embedding model "${config.ollamaEmbedModel}" must return ${config.embedDimensions}-dimension vectors (set EMBED_DIMENSIONS to match)`
      );
    }
  }
  return embeddings as number[][];
};
