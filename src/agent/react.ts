/**
 * Strategy 2: a ReAct agent. Before every step the model reads the whole history and decides:
 * call a tool, or finish (reason -> act -> observe). The loop is the one from lecture 7; around
 * it are the limits, which live in code: steps, repeated calls, tokens and time.
 */
import config from "../config";
import type { ChatMessage, ToolSpec } from "../llm/ollama.client";
import { REACT_TASTE_ONLY_NOTE, reactSystemPrompt, requestBlock } from "./prompts";
import { callKey, type TonightRun } from "./run";
import { listGenres, toolSpecs } from "./tools";
import type { StrategyResult } from "./types";

export const runReact = async (run: TonightRun): Promise<StrategyResult> => {
  const tools = withReason(toolSpecs(await listGenres()));
  // The message history: everything the model knows. It grows with every step.
  const messages = firstMessages(run);
  const timesCalled = new Map<string, number>();

  for (let turn = 1; turn <= config.agentMaxSteps; turn++) {
    const limit = run.limitHit();
    if (limit) {
      await run.guard(limit, "Budget used up: answering with what was found so far");
      return { stopReason: limit, question: null };
    }

    // Reason: the model decides the next step.
    const { message, toolCalls } = await decideNextStep(run, messages, tools, turn);
    messages.push(message);
    const isFinished = toolCalls.length === 0;
    if (isFinished) return { stopReason: "completed", question: questionIn(message.content) };

    for (const call of toolCalls) {
      const { reason, ...args } = call.arguments;
      const key = callKey(call.name, args);
      const times = (timesCalled.get(key) ?? 0) + 1;
      timesCalled.set(key, times);

      // The same call for the third time: the model is stuck.
      if (times > 2) {
        await run.guard("repetition", `${call.name} was called ${times} times with the same arguments: stopping`);
        return { stopReason: "repetition", question: null };
      }

      // Act: run the tool. A second identical call is refused, and the model is told why.
      let output: Record<string, unknown>;
      if (times === 2) {
        await run.guard("repeated-call", `Refused a repeated ${call.name} call`, { name: call.name, args });
        output = { error: "You already made this exact call. Use its result, change the arguments, or finish." };
      } else {
        const result = await run.tool(call.name, args, "model", typeof reason === "string" ? reason : undefined);
        output = result.output;
      }

      // Observe: the result joins the history, so the model reads it on the next turn.
      messages.push({ role: "tool", tool_name: call.name, content: JSON.stringify(output) });
    }
  }

  await run.guard("step_limit", `Step limit (${config.agentMaxSteps}) reached: answering with what was found so far`);
  return { stopReason: "step_limit", question: null };
};

const firstMessages = (run: TonightRun): ChatMessage[] => {
  const request = requestBlock(run.request);
  return [
    { role: "system", content: reactSystemPrompt(new Date().getFullYear()) },
    { role: "user", content: run.tasteOnly ? `${request}\n${REACT_TASTE_ONLY_NOTE}` : request },
  ];
};

const decideNextStep = (run: TonightRun, messages: ChatMessage[], tools: ToolSpec[], turn: number) =>
  run.askWithTools({
    name: "decide",
    reason: `Turn ${turn} of at most ${config.agentMaxSteps}`,
    messages,
    tools,
    describe: ({ message, toolCalls }) => {
      if (toolCalls.length === 0) {
        return { summary: `Finish: ${message.content.trim().slice(0, 200)}`, output: message.content };
      }
      return { summary: `Next: ${toolCalls.map((call) => call.name).join(", ")}`, output: toolCalls };
    },
  });

/** The model may finish with a question to the user instead of a statement. */
const questionIn = (content: string): string | null => {
  const text = content.trim();
  return text.endsWith("?") ? text.slice(0, 300) : null;
};

/**
 * Every tool gets a `reason` argument for the loop: small models return tool calls without any
 * text, so this is where the "Reason" of ReAct becomes visible. It is removed before the call.
 */
export const withReason = (specs: ToolSpec[]): ToolSpec[] =>
  specs.map((spec) => {
    const original = spec.function.parameters as { properties: object; required: string[] };
    const parameters = {
      ...original,
      properties: { reason: { type: "string", description: "Why this step, in a few words" }, ...original.properties },
      required: ["reason", ...original.required],
    };
    return { ...spec, function: { ...spec.function, parameters } };
  });
