import config from "../config";
import { LlmBadResponseError, LlmUnavailableError } from "./errors";

export interface GenerateJsonRequest<T> {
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

export interface LlmExchange {
  request: {
    model: string;
    options: { temperature: number; num_ctx: number };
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
  message?: { content?: unknown };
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

/** Sends one non-streaming chat request to Ollama and returns the validated JSON output. */
export const generateJson = async <T>(request: GenerateJsonRequest<T>): Promise<T> => {
  const sent: LlmExchange["request"] = {
    model: config.ollamaModel,
    options: { temperature: 0.2, num_ctx: config.ollamaNumCtx },
    messages: [
      { role: "system", content: request.system },
      { role: "user", content: request.user },
    ],
    format: request.schema,
  };
  const body = await postOllama<OllamaChatResponse>("/api/chat", sent.model, {
    stream: false,
    format: sent.format,
    options: sent.options,
    messages: sent.messages,
  });

  const content = body?.message?.content;
  if (request.onExchange) {
    const stats: LlmStats = {};
    for (const key of STAT_KEYS) {
      const value = body?.[key];
      if (typeof value === "number") stats[key] = value;
    }
    try {
      request.onExchange({ request: sent, content: typeof content === "string" ? content : null, stats });
    } catch (err) {
      // An observer must never break the call.
      console.warn("LLM onExchange observer failed:", err);
    }
  }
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
