import { LangfuseSpanProcessor } from "@langfuse/otel";
import { NodeTracerProvider } from "@opentelemetry/sdk-trace-node";
import config from "./config";

// OpenTelemetry tracing of the RAG search, exported to a self-hosted Langfuse
// (docker-compose.tracing.yml). Started only when SEARCH_TRACE=true: otherwise no tracer provider
// is registered and the @langfuse/tracing calls in the search code are no-ops.

let provider: NodeTracerProvider | null = null;

/** Langfuse UI link for a trace. */
export const traceUrl = (traceId: string): string =>
  `${config.langfuseBaseUrl}/project/${encodeURIComponent(config.langfuseProjectId)}/traces/${traceId}`;

export const isTracing = (): boolean => provider !== null;

/** Registers the global tracer provider with the Langfuse exporter. Throws if keys are missing. */
export const startTracing = (): void => {
  if (provider) return;
  const publicKey = process.env.LANGFUSE_PUBLIC_KEY;
  const secretKey = process.env.LANGFUSE_SECRET_KEY;
  if (!publicKey || !secretKey) {
    throw new Error(
      "SEARCH_TRACE=true needs LANGFUSE_PUBLIC_KEY and LANGFUSE_SECRET_KEY: run `npm run tracing:env` and start with `npm run dev:trace`"
    );
  }
  provider = new NodeTracerProvider({
    spanProcessors: [
      new LangfuseSpanProcessor({
        publicKey,
        secretKey,
        baseUrl: config.langfuseBaseUrl,
        environment: process.env.NODE_ENV || "development",
        // Small local volume: send each finished search promptly.
        flushInterval: 1,
      }),
    ],
  });
  // Also installs the AsyncLocalStorage context manager, so nested observations find their parent.
  provider.register();
};

/** Flushes pending spans (call before exit). */
export const shutdownTracing = async (): Promise<void> => {
  if (!provider) return;
  const current = provider;
  provider = null;
  await current.shutdown().catch((err: unknown) => console.warn("Trace flush failed:", err));
};
