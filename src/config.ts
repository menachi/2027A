import type { SignOptions } from "jsonwebtoken";

const isProduction = process.env.NODE_ENV === "production";

const secret = (name: string, devDefault: string): string => {
  const value = process.env[name];
  if (value) return value;
  if (isProduction) throw new Error(`Missing required environment variable ${name}`);
  return devDefault;
};

// Positive number from env, or the default. Throws on garbage so misconfiguration fails fast.
const positiveNumber = (name: string, fallback: number): number => {
  const raw = process.env[name];
  if (!raw) return fallback;
  const value = Number(raw);
  if (!Number.isFinite(value) || value <= 0) {
    throw new Error(`Environment variable ${name} must be a positive number`);
  }
  return value;
};

type ExpiresIn = NonNullable<SignOptions["expiresIn"]>;

const config = {
  accessSecret: secret("JWT_ACCESS_SECRET", "dev-access-secret-change-me"),
  refreshSecret: secret("JWT_REFRESH_SECRET", "dev-refresh-secret-change-me"),
  // Values like "15m" / "7d" (parsed by the `ms` package inside jsonwebtoken).
  accessExpiresIn: (process.env.JWT_ACCESS_EXPIRES_IN || "15m") as ExpiresIn,
  refreshExpiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || "7d") as ExpiresIn,

  // Local LLM (Ollama) used for review summaries.
  ollamaUrl: (process.env.OLLAMA_URL || "http://localhost:11434").replace(/\/+$/, ""),
  ollamaModel: process.env.OLLAMA_MODEL || "llama3.1:8b",
  // Always sent as options.num_ctx: Ollama's default context is small (2k-8k) and it
  // silently truncates prompts that don't fit.
  ollamaNumCtx: positiveNumber("OLLAMA_NUM_CTX", 16384),
  ollamaTimeoutMs: positiveNumber("OLLAMA_TIMEOUT_MS", 120_000),

  // Review summaries.
  summaryMaxReviews: positiveNumber("SUMMARY_MAX_REVIEWS", 50),
  summaryMaxPromptChars: positiveNumber("SUMMARY_MAX_PROMPT_CHARS", 24_000),
  summaryRefreshCooldownMs: positiveNumber("SUMMARY_REFRESH_COOLDOWN_MS", 5 * 60_000),
};

export default config;
