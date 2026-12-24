/**
 * "What should I watch tonight?": runs one of the three strategies (src/agent/) over the same
 * tools, writes the answer, and saves and traces the whole trajectory.
 */
import { propagateAttributes } from "@langfuse/tracing";
import { composeAnswer } from "../agent/answer";
import { runPlan } from "../agent/plan";
import { TONIGHT_PROMPT_VERSION } from "../agent/prompts";
import { runReact } from "../agent/react";
import { TonightRun } from "../agent/run";
import type { StopReason, Strategy, TonightResult } from "../agent/types";
import { runWorkflow } from "../agent/workflow";
import config from "../config";
import AgentRun from "../models/agentRun.model";
import { isTracing, traceUrl } from "../tracing";
import { embedMissingMovies } from "./movieEmbedding.service";
import { traced } from "./searchTrace";

const RUNNERS: Record<Strategy, (run: TonightRun) => Promise<{ stopReason: StopReason; question: string | null }>> = {
  workflow: runWorkflow,
  react: runReact,
  plan: runPlan,
};

export const recommendTonight = (params: { request: string; strategy: Strategy; userId: string }): Promise<TonightResult> => {
  const { request, strategy, userId } = params;
  return propagateAttributes(
    { userId, traceName: `tonight-${strategy}`, tags: ["tonight", strategy] },
    () =>
      // Langfuse draws an "agent" and a "chain" differently: the workflow isn't an agent.
      traced(`tonight-${strategy}`, strategy === "workflow" ? "chain" : "agent", async (root) => {
        root.update({ input: { request, strategy }, metadata: { promptVersion: TONIGHT_PROMPT_VERSION } });
        await embedMissingMovies(20);
        const run = new TonightRun(request, userId);
        const { stopReason, question } = await RUNNERS[strategy](run);
        const answer = await composeAnswer(run, question);
        const result: TonightResult = {
          strategy,
          request,
          ...answer,
          steps: run.steps,
          stopReason,
          usage: run.usage(),
          model: config.agentModel,
          ...(isTracing() ? { traceId: root.traceId, traceUrl: traceUrl(root.traceId) } : {}),
        };
        root.update({
          output: { outcome: result.outcome, message: result.message, picks: result.picks, question: result.question },
          metadata: {
            stopReason,
            ...result.usage,
            trajectory: run.steps.map((s) => s.name).join(" -> "),
          },
        });
        const saved = await AgentRun.create({ ...result, user: userId, promptVersion: TONIGHT_PROMPT_VERSION });
        return { id: String(saved._id), createdAt: saved.createdAt, ...result };
      })
  );
};
