/**
 * "What should I watch tonight?": runs one of the three strategies (src/agent/) over the same
 * tools, writes the answer, and saves and traces the whole trajectory.
 *
 * To read the code, start here and then:
 *   1. src/agent/workflow.ts, react.ts, plan.ts   the three strategies: who decides the next step
 *   2. src/agent/tools/                           the four tools, one file each
 *   3. src/agent/state.ts                         what was found, seen and filtered out
 *   4. src/agent/answer.ts                        the last step: choosing up to three movies
 *   5. src/agent/run.ts, prompts.ts               recording every step; all the texts for the model
 */
import { propagateAttributes, type LangfuseSpan } from "@langfuse/tracing";
import { composeAnswer } from "../agent/answer";
import { runPlan } from "../agent/plan";
import { TONIGHT_PROMPT_VERSION } from "../agent/prompts";
import { runReact } from "../agent/react";
import { TonightRun } from "../agent/run";
import type { Strategy, StrategyResult, TonightResult } from "../agent/types";
import { runWorkflow } from "../agent/workflow";
import config from "../config";
import AgentRun from "../models/agentRun.model";
import { isTracing, traceUrl } from "../tracing";
import { embedMissingMovies } from "./movieEmbedding.service";
import { traced } from "./searchTrace";

const RUNNERS: Record<Strategy, (run: TonightRun) => Promise<StrategyResult>> = {
  workflow: runWorkflow,
  react: runReact,
  plan: runPlan,
};

interface TonightParams {
  // Empty: recommend by the user's taste alone.
  request: string;
  strategy: Strategy;
  userId: string;
}

/** Runs the recommendation as one Langfuse trace (a no-op when tracing is off). */
export const recommendTonight = (params: TonightParams): Promise<TonightResult> => {
  const { strategy, userId } = params;
  const name = `tonight-${strategy}`;
  // Langfuse draws an "agent" and a "chain" differently: the workflow isn't an agent.
  const type = strategy === "workflow" ? "chain" : "agent";
  return propagateAttributes({ userId, traceName: name, tags: ["tonight", strategy] }, () =>
    traced(name, type, (root) => recommend(params, root))
  );
};

const recommend = async ({ request, strategy, userId }: TonightParams, root: LangfuseSpan): Promise<TonightResult> => {
  root.update({ input: { request, strategy }, metadata: { promptVersion: TONIGHT_PROMPT_VERSION } });
  await embedMissingMovies(20);

  // The strategy collects candidates in the run's state; the answer picks from them.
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
  };
  if (isTracing()) {
    result.traceId = root.traceId;
    result.traceUrl = traceUrl(root.traceId);
  }

  const { outcome, message, picks } = result;
  root.update({
    output: { outcome, message, picks, question: result.question },
    metadata: { stopReason, ...result.usage, trajectory: run.steps.map((step) => step.name).join(" -> ") },
  });
  const saved = await AgentRun.create({ ...result, user: userId, promptVersion: TONIGHT_PROMPT_VERSION });
  return { id: String(saved._id), createdAt: saved.createdAt, ...result };
};
