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
  // Dev default: the Atlas Local container (mongod + mongot, docker-compose.yml), which is
  // needed for $vectorSearch. Start it with `npm run db:search:up`.
  mongoUri: process.env.MONGO_URI || "mongodb://localhost:27018/movie-reviews?directConnection=true",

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

  // A second chat model, on a remote server with the OpenAI API (src/llm/remote.client.ts). Off
  // unless REMOTE_LLM_URL is set (e.g. https://<server>/v1). It is used wherever OLLAMA_MODEL or
  // AGENT_MODEL names it; embeddings always stay on Ollama. Settings: .env.remote (not in git).
  remoteLlmUrl: (process.env.REMOTE_LLM_URL || "").replace(/\/+$/, ""),
  // Sent as the Host header and the TLS server name, when the URL holds only an IP address.
  remoteLlmHostname: process.env.REMOTE_LLM_HOSTNAME || "",
  remoteLlmModel: process.env.REMOTE_LLM_MODEL || "gpt-oss-120b",
  remoteLlmApiKey: process.env.REMOTE_LLM_API_KEY || "",
  remoteLlmTimeoutMs: positiveNumber("REMOTE_LLM_TIMEOUT_MS", 120_000),

  // Review summaries.
  summaryMaxReviews: positiveNumber("SUMMARY_MAX_REVIEWS", 50),
  summaryMaxPromptChars: positiveNumber("SUMMARY_MAX_PROMPT_CHARS", 24_000),
  summaryRefreshCooldownMs: positiveNumber("SUMMARY_REFRESH_COOLDOWN_MS", 5 * 60_000),

  // Embeddings + vector search (RAG movie search). EMBED_DIMENSIONS must match the model
  // (nomic-embed-text: 768) and the vector index's numDimensions.
  ollamaEmbedModel: process.env.OLLAMA_EMBED_MODEL || "nomic-embed-text",
  embedDimensions: positiveNumber("EMBED_DIMENSIONS", 768),
  searchDefaultLimit: positiveNumber("SEARCH_DEFAULT_LIMIT", 5),
  searchMaxLimit: positiveNumber("SEARCH_MAX_LIMIT", 20),
  // Results scoring below this are dropped (vectorSearchScore for cosine is (1 + cos) / 2, 0..1).
  // Tuned for nomic-embed-text on the seed movies: correct top hits ~0.83+, off-topic queries <= ~0.76.
  searchMinScore: positiveNumber("SEARCH_MIN_SCORE", 0.76),

  // "What should I watch tonight?" recommender (src/agent/). The model must support tool calling
  // (`ollama show <model>` lists "tools"). Limits are enforced by code, not by the prompt.
  agentModel: process.env.AGENT_MODEL || "qwen2.5",
  agentMaxSteps: positiveNumber("AGENT_MAX_STEPS", 8),
  agentMaxTokens: positiveNumber("AGENT_MAX_TOKENS", 60_000),
  agentTimeLimitMs: positiveNumber("AGENT_TIME_LIMIT_MS", 180_000),

  // Search tracing (OpenTelemetry -> self-hosted Langfuse, docker-compose.tracing.yml). Off unless
  // SEARCH_TRACE=true (npm run dev:trace); keys come from .env.tracing (npm run tracing:env).
  searchTrace: process.env.SEARCH_TRACE === "true",
  langfuseBaseUrl: (process.env.LANGFUSE_BASE_URL || "http://localhost:3001").replace(/\/+$/, ""),
  langfuseProjectId: process.env.LANGFUSE_PROJECT_ID || "movie-reviews",
};

export default config;
