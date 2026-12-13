import config from "../config";
import { LlmBadResponseError, LlmUnavailableError } from "./errors";

export interface GenerateJsonRequest<T> {
  system: string;
  user: string;
  // JSON schema passed as Ollama's `format` (structured outputs).
  schema: object;
  // Checks the parsed output and returns it typed; throws LlmBadResponseError if unusable.
  validate: (value: unknown) => T;
}

interface OllamaChatResponse {
  message?: { content?: unknown };
  error?: unknown;
}

const MAX_ERROR_LENGTH = 300;

/** Sends one non-streaming chat request to Ollama and returns the validated JSON output. */
export const generateJson = async <T>(request: GenerateJsonRequest<T>): Promise<T> => {
  const model = config.ollamaModel;

  let response: Response;
  try {
    response = await fetch(`${config.ollamaUrl}/api/chat`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        model,
        stream: false,
        format: request.schema,
        options: { temperature: 0.2, num_ctx: config.ollamaNumCtx },
        messages: [
          { role: "system", content: request.system },
          { role: "user", content: request.user },
        ],
      }),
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

  const body = (await response.json().catch(() => null)) as OllamaChatResponse | null;

  if (!response.ok || body?.error) {
    const detail = typeof body?.error === "string" ? body.error : `HTTP ${response.status}`;
    if (/model .* not found/i.test(detail)) {
      throw new LlmUnavailableError(`Model "${model}" is not available; run: ollama pull ${model}`);
    }
    throw new LlmUnavailableError(`Ollama error: ${detail.slice(0, MAX_ERROR_LENGTH)}`);
  }

  const content = body?.message?.content;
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
