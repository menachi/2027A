/**
 * 5. Invite agent: gets the final pick only, and writes the invite.
 * 6. Then the graph pauses until the user answers. The invite is sent only after a yes.
 *
 * Two nodes and not one, because LangGraph runs a paused node again from its first line when the
 * user answers. With the model call in the same node, the text that is sent could be a different
 * one from the text the user approved.
 */
import { interrupt, type LangGraphRunnableConfig } from "@langchain/langgraph";
import { LlmBadResponseError } from "../../llm/errors";
import { MAX_INVITE_CHARS } from "../../models/invite.model";
import { INVITE_PROMPT, INVITE_SCHEMA, buildInvitePrompt } from "../prompts";
import { runAgent } from "../runAgent";
import type { NightState } from "../state";
import { sendInvite } from "../tools";

export const inviteAgent = (s: NightState) =>
  runAgent({ agent: "invite", request: s.request, userId: s.organizer.id, tools: {} }, async (run) => {
    const draft = await run.askJson({
      name: "write_invite",
      reason: "Write the invite for the final pick",
      system: INVITE_PROMPT,
      user: buildInvitePrompt(s.choice!.movie, s.organizer, s.people),
      schema: INVITE_SCHEMA,
      validate: validateInvite,
      describe: (message) => ({ summary: message, output: message }),
    });
    return { draft };
  });

const validateInvite = (value: unknown): string => {
  const { message } = (value ?? {}) as Record<string, unknown>;
  if (typeof message !== "string" || !message.trim()) throw new LlmBadResponseError("LLM returned an empty invite");
  return message.trim().slice(0, MAX_INVITE_CHARS);
};

export const askAndSend = async (s: NightState, config: LangGraphRunnableConfig) => {
  // The first time, this line stops the graph. When the user answers, it returns the answer.
  const answer = interrupt<string, "yes" | "no">("Send this invite?");
  if (answer !== "yes") return { answer };

  const runId = String(config.configurable!.thread_id);
  const send = async () => {
    await sendInvite({ runId, organizer: s.organizer, people: s.people, choice: s.choice!, message: s.draft! });
    return { output: { sent: true }, summary: "Sent" };
  };
  return runAgent({ agent: "invite", request: s.request, userId: s.organizer.id, tools: { send_invite: send } }, async (run) => {
    await run.tool("send_invite", { movie: s.choice!.movie.title }, "user", "The user said yes");
    return { answer };
  });
};
