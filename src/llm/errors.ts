// Errors from the LLM layer. The central error handler in app.ts maps `status` to the response.
export class LlmError extends Error {
  constructor(
    message: string,
    readonly status: number
  ) {
    super(message);
    this.name = new.target.name;
  }
}

// Ollama is down, timed out, returned an error, or the model isn't pulled -> 503.
export class LlmUnavailableError extends LlmError {
  constructor(message: string) {
    super(message, 503);
  }
}

// Ollama answered, but the output isn't usable (bad JSON or wrong shape) -> 502.
export class LlmBadResponseError extends LlmError {
  constructor(message: string) {
    super(message, 502);
  }
}
