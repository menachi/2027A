/**
 * The ReAct loop of lecture 7, for the agents of the movie night that choose their own tools:
 * the model picks a tool, reads the result and picks again, until it stops or a limit is reached.
 */
import { withReason } from "../agent/react";
import { callKey, type TonightRun } from "../agent/run";
import type { StopReason } from "../agent/types";
import type { ChatMessage, ToolSpec } from "../llm/ollama.client";

interface LoopSettings {
  system: string;
  user: string;
  tools: ToolSpec[];
  maxSteps: number;
  /** Checked after every tool call: is the job done, even if the model would go on? */
  isDone?: () => boolean;
}

export const reactLoop = async (run: TonightRun, settings: LoopSettings): Promise<StopReason> => {
  const { system, user, maxSteps, isDone = () => false } = settings;
  const tools = withReason(settings.tools);
  const messages: ChatMessage[] = [
    { role: "system", content: system },
    { role: "user", content: user },
  ];
  const callsMade = new Set<string>();

  for (let step = 1; step <= maxSteps; step++) {
    const limit = run.limitHit();
    if (limit) {
      await run.guard(limit, "Budget used up: stopping here");
      return limit;
    }

    // Reason: the model decides the next step.
    const { message, toolCalls } = await run.askWithTools({
      name: "decide",
      reason: `Step ${step} of at most ${maxSteps}`,
      messages,
      tools,
      describe: ({ message, toolCalls }) =>
        toolCalls.length === 0
          ? { summary: `Finish: ${message.content.trim().slice(0, 200)}`, output: message.content }
          : { summary: `Next: ${toolCalls.map((call) => call.name).join(", ")}`, output: toolCalls },
    });
    messages.push(message);
    if (toolCalls.length === 0) return "completed";

    for (const call of toolCalls) {
      const { reason, ...args } = call.arguments;
      const key = callKey(call.name, args);

      // Act: run the tool, unless this exact call was already made.
      let output: Record<string, unknown>;
      if (callsMade.has(key)) {
        await run.guard("repeated-call", `Refused a repeated ${call.name} call`, { name: call.name, args });
        output = { error: "You already made this exact call. Use its result, change the arguments, or finish." };
      } else {
        callsMade.add(key);
        const result = await run.tool(call.name, args, "model", typeof reason === "string" ? reason : undefined);
        output = result.output;
      }
      if (isDone()) return "completed";

      // Observe: the model reads the result on the next step.
      messages.push({ role: "tool", tool_name: call.name, content: JSON.stringify(output) });
    }
  }

  await run.guard("step_limit", `Step limit (${maxSteps}) reached`);
  return "step_limit";
};
