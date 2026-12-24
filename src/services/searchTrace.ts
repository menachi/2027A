/**
 * Langfuse tracing helpers shared by the search services (RAG: movieSearch.service.ts, hybrid:
 * hybridSearch.service.ts). With tracing off (no OTel provider registered) they are no-ops.
 */
import type { LangfuseGenerationAttributes, LangfuseSpan } from "@langfuse/tracing";
import { startActiveObservation } from "@langfuse/tracing";
import type { PipelineStage } from "mongoose";
import type { LlmExchange, LlmStats, ToolChatExchange } from "../llm/ollama.client";

export const round = (n: number) => Math.round(n * 1000) / 1000;

// Trace helpers: observation inputs/outputs must be readable in Langfuse, so the 768-number
// vectors are summarised and the query vector in the pipeline is elided.
export const vectorSummary = (vector: number[]) => ({
  dimensions: vector.length,
  preview: vector.slice(0, 8).map((x) => Math.round(x * 10_000) / 10_000),
  norm: round(Math.sqrt(vector.reduce((sum, x) => sum + x * x, 0))),
});

export const pipelineForTrace = (pipeline: PipelineStage[]) =>
  pipeline.map((stage) =>
    "$vectorSearch" in stage
      ? {
          $vectorSearch: {
            ...stage.$vectorSearch,
            queryVector: `<${(stage.$vectorSearch.queryVector as number[]).length} numbers>`,
          },
        }
      : stage
  );

export const errorMessage = (err: unknown) => (err instanceof Error ? err.message : String(err));

/**
 * Runs `fn` inside a Langfuse observation. A thrown error marks the observation as ERROR (shown
 * red in Langfuse) and is rethrown unchanged. No-op wrappers when tracing is off.
 */
export const traced = <T>(
  name: string,
  asType: "span" | "embedding" | "retriever" | "generation" | "agent" | "chain" | "tool" | "guardrail",
  fn: (observation: LangfuseSpan) => Promise<T>
): Promise<T> =>
  startActiveObservation(
    name,
    async (observation: LangfuseSpan) => {
      try {
        return await fn(observation);
      } catch (err) {
        observation.update({ level: "ERROR", statusMessage: errorMessage(err) });
        throw err;
      }
    },
    // The overloads are per type; one shared wrapper keeps the search code readable.
    { asType } as { asType: "span" }
  );

const NS_PER_MS = 1_000_000;

const usageOf = (stats: LlmStats) => ({
  ...(stats.prompt_eval_count !== undefined ? { input: stats.prompt_eval_count } : {}),
  ...(stats.eval_count !== undefined ? { output: stats.eval_count } : {}),
});

const timingsOf = (stats: LlmStats) => {
  const ms = (ns?: number) => (ns === undefined ? undefined : Math.round(ns / NS_PER_MS));
  return {
    totalMs: ms(stats.total_duration),
    loadMs: ms(stats.load_duration),
    promptEvalMs: ms(stats.prompt_eval_duration),
    evalMs: ms(stats.eval_duration),
  };
};

/** What Langfuse shows for the LLM call: the messages as sent, the raw reply, tokens, timings. */
export const generationAttributes = ({ request, content, stats }: LlmExchange): LangfuseGenerationAttributes => {
  let parsed: unknown = null;
  try {
    parsed = content === null ? null : JSON.parse(content);
  } catch {
    // Invalid JSON: the raw content below shows what came back.
  }
  return {
    model: request.model,
    modelParameters: request.options,
    input: request.messages,
    output: { content, parsed },
    usageDetails: usageOf(stats),
    metadata: { schema: request.format, ...timingsOf(stats) },
  };
};

/** The same for a chat turn with tools (the ReAct loop): the tools offered and the calls asked for. */
export const chatAttributes = ({ request, content, toolCalls, stats }: ToolChatExchange): LangfuseGenerationAttributes => ({
  model: request.model,
  modelParameters: request.options,
  input: { messages: request.messages, tools: request.tools },
  output: { role: "assistant", content, ...(toolCalls.length ? { tool_calls: toolCalls } : {}) },
  usageDetails: usageOf(stats),
  metadata: timingsOf(stats),
});
