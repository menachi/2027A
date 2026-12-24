/**
 * Strategy 2: a ReAct agent. Before every step the model reads the whole history and decides:
 * call a tool, or finish (reason -> act -> observe). The loop is the one from lecture 7; around
 * it are the limits, which live in code: steps, repeated calls, tokens and time.
 */
import config from "../config";
import { chatWithTools, type ChatMessage, type ToolChatExchange, type ToolSpec } from "../llm/ollama.client";
import { chatAttributes } from "../services/searchTrace";
import { REACT_TASTE_ONLY_NOTE, reactSystemPrompt, requestBlock } from "./prompts";
import { callKey, type TonightRun } from "./run";
import { listGenres, toolSpecs } from "./tools";
import type { StopReason } from "./types";

/**
 * Every tool gets a `reason` argument for the loop: small models return tool calls without any
 * text, so this is where the "Reason" of ReAct becomes visible. It is removed before the call.
 */
export const withReason = (specs: ToolSpec[]): ToolSpec[] =>
  specs.map((spec) => {
    const parameters = spec.function.parameters as { properties: object; required: string[] };
    return {
      ...spec,
      function: {
        ...spec.function,
        parameters: {
          ...parameters,
          properties: { reason: { type: "string", description: "Why this step, in a few words" }, ...parameters.properties },
          required: ["reason", ...parameters.required],
        },
      },
    };
  });

export const runReact = async (run: TonightRun): Promise<{ stopReason: StopReason; question: string | null }> => {
  const tools = withReason(toolSpecs(await listGenres()));
  const messages: ChatMessage[] = [
    { role: "system", content: reactSystemPrompt(new Date().getFullYear()) },
    { role: "user", content: run.tasteOnly ? `${requestBlock(run.request)}\n${REACT_TASTE_ONLY_NOTE}` : requestBlock(run.request) },
  ];
  const calls = new Map<string, number>();

  for (let step = 1; step <= config.agentMaxSteps; step++) {
    const limit = run.limitHit();
    if (limit) {
      await run.guard(limit, "Budget used up: answering with what was found so far");
      return { stopReason: limit, question: null };
    }

    // Reason: the model decides the next step.
    const { message, toolCalls } = await run.llm<Awaited<ReturnType<typeof chatWithTools>>, ToolChatExchange>(
      { name: "decide", decidedBy: "code", reason: `Turn ${step} of at most ${config.agentMaxSteps}` },
      chatAttributes,
      (onExchange) => chatWithTools({ model: config.agentModel, messages, tools, onExchange }),
      (r) => ({
        summary: r.toolCalls.length ? `Next: ${r.toolCalls.map((c) => c.name).join(", ")}` : `Finish: ${r.message.content.trim().slice(0, 200)}`,
        output: r.toolCalls.length ? r.toolCalls : r.message.content,
      })
    );
    messages.push(message);
    if (toolCalls.length === 0) {
      const text = message.content.trim();
      return { stopReason: "completed", question: text.endsWith("?") ? text.slice(0, 300) : null };
    }

    // Act and observe.
    for (const call of toolCalls) {
      const { reason, ...args } = call.arguments;
      const key = callKey(call.name, args);
      const times = (calls.get(key) ?? 0) + 1;
      calls.set(key, times);
      if (times > 2) {
        await run.guard("repetition", `${call.name} was called ${times} times with the same arguments: stopping`);
        return { stopReason: "repetition", question: null };
      }
      let output: Record<string, unknown>;
      if (times === 2) {
        output = { error: "You already made this exact call. Use its result, change the arguments, or finish." };
        await run.guard("repeated-call", `Refused a repeated ${call.name} call`, { name: call.name, args });
      } else {
        ({ output } = await run.tool(call.name, args, "model", typeof reason === "string" ? reason : undefined));
      }
      messages.push({ role: "tool", tool_name: call.name, content: JSON.stringify(output) });
    }
  }
  await run.guard("step_limit", `Step limit (${config.agentMaxSteps}) reached: answering with what was found so far`);
  return { stopReason: "step_limit", question: null };
};
