/**
 * Movie night for a group (lecture 8): finds one movie for several people and invites them, in
 * four approaches, from one agent to a team of agents. Built with LangGraph.
 *
 * To read the code, start here and then:
 *   1. src/movieNight/approaches/   the four graphs, one file each: who decides the next step
 *   2. src/movieNight/agents/       the specialists: taste, candidates, evaluator, invite
 *   3. src/movieNight/state.ts      what the agents share (and what they don't)
 *   4. src/movieNight/tools.ts      each agent's tools, and the only write
 *   5. src/movieNight/runAgent.ts, reactLoop.ts, prompts.ts
 *
 * A run has two halves. startNight runs the graph until it pauses with an invite to approve; the
 * checkpointer keeps the paused state in MongoDB. answerNight continues it with the user's answer.
 */
import { Command, type BaseCheckpointSaver } from "@langchain/langgraph";
import { MongoDBSaver } from "@langchain/langgraph-checkpoint-mongodb";
import { propagateAttributes, type LangfuseSpan } from "@langfuse/tracing";
import mongoose from "mongoose";
import NightRun from "../models/nightRun.model";
import { sequentialGraph } from "../movieNight/approaches/sequential";
import { singleGraph } from "../movieNight/approaches/single";
import { supervisorCodeGraph } from "../movieNight/approaches/supervisorCode";
import { supervisorLlmGraph } from "../movieNight/approaches/supervisorLlm";
import { NIGHT_PROMPT_VERSION } from "../movieNight/prompts";
import { toResult } from "../movieNight/result";
import type { NightState } from "../movieNight/state";
import type { Approach, NightResult, Person } from "../movieNight/types";
import { isTracing, traceUrl } from "../tracing";
import { embedMissingMovies } from "./movieEmbedding.service";
import { traced } from "./searchTrace";

const GRAPHS = {
  single: singleGraph,
  sequential: sequentialGraph,
  "supervisor-code": supervisorCodeGraph,
  "supervisor-llm": supervisorLlmGraph,
} satisfies Record<Approach, (checkpointer: BaseCheckpointSaver) => unknown>;

interface NightRequest {
  approach: Approach;
  // Empty: choose by the tastes alone.
  request: string;
  organizer: Person;
  // The organizer included.
  people: Person[];
  maxMinutes: number | null;
}

type SavedNight = NightResult & { id: string; createdAt: Date };

/** Runs the graph until it needs the user's OK, or ends without a movie. */
export const startNight = async (night: NightRequest): Promise<SavedNight> => {
  const { approach, ...task } = night;
  await embedMissingMovies(20);

  // The run's id is also the graph's thread: that is how answerNight finds the paused graph.
  const id = new mongoose.Types.ObjectId();
  const result = await runGraph(approach, String(id), task.organizer.id, { ...task, startedAt: Date.now() });

  const user = task.organizer.id;
  const saved = await NightRun.create({ _id: id, ...result, user, promptVersion: NIGHT_PROMPT_VERSION });
  return { id: String(id), createdAt: saved.createdAt, ...result };
};

/** Continues a paused run with the user's answer. null: the user has no such run waiting. */
export const answerNight = async (id: string, userId: string, answer: "yes" | "no"): Promise<SavedNight | null> => {
  // Claims the run in one step, so two clicks can't both send.
  const run = await NightRun.findOneAndUpdate({ _id: id, user: userId, status: "waiting_for_ok" }, { status: "answering" }).lean();
  if (!run) return null;

  try {
    const result = await runGraph(run.approach, id, userId, new Command({ resume: answer }));
    // The time the user took to answer isn't the agents' time.
    result.usage.ms += run.usage.ms;
    // The link stays on the first half, where the agents worked.
    if (run.traceId) Object.assign(result, { traceId: run.traceId, traceUrl: run.traceUrl });
    await NightRun.updateOne({ _id: id }, result);
    return { id, createdAt: run.createdAt, ...result };
  } catch (err) {
    // Not answered after all: the user can try again. The invite itself is never sent twice.
    await NightRun.updateOne({ _id: id }, { status: "waiting_for_ok" });
    throw err;
  }
};

type GraphInput = Pick<NightState, "organizer" | "people" | "request" | "maxMinutes" | "startedAt"> | Command;

/** One half of a run, as one Langfuse trace. The session joins the two halves. */
const runGraph = (approach: Approach, id: string, userId: string, input: GraphInput): Promise<NightResult> => {
  const name = `movie-night-${approach}`;
  return propagateAttributes({ userId, sessionId: id, traceName: name, tags: ["movie-night", approach] }, () =>
    traced(name, "chain", async (root: LangfuseSpan) => {
      const startedAt = Date.now();
      const checkpointer = await openCheckpointer();
      const graph = GRAPHS[approach](checkpointer);
      const state = (await graph.invoke(input as never, { configurable: { thread_id: id } })) as unknown as NightState;

      const result = toResult(approach, state, Date.now() - startedAt);
      // A finished graph has nothing left to continue.
      if (result.status !== "waiting_for_ok") await checkpointer.deleteThread(id);

      if (isTracing()) {
        result.traceId = root.traceId;
        result.traceUrl = traceUrl(root.traceId);
      }
      const { request, people, maxMinutes, status, message, choice, invite, stopReason, usage } = result;
      root.update({
        input: { request, people, maxMinutes, approach },
        output: { status, message, movie: choice?.movie.title, reasons: choice?.reasons, invite },
        metadata: { promptVersion: NIGHT_PROMPT_VERSION, stopReason, rounds: state.rounds, tokens: usage.tokens },
      });
      return result;
    })
  );
};

const ONE_WEEK_SECONDS = 7 * 24 * 60 * 60;

/** Keeps paused graphs in our database for a week, so they also survive a restart of the server. */
const openCheckpointer = async (): Promise<MongoDBSaver> => {
  const { connection } = mongoose;
  const checkpointer = new MongoDBSaver({
    client: connection.getClient(),
    dbName: connection.name,
    checkpointCollectionName: "nightcheckpoints",
    checkpointWritesCollectionName: "nightcheckpointwrites",
    ttl: ONE_WEEK_SECONDS,
  });
  const [error] = await checkpointer.setup(); // creates the indexes when they are missing
  if (error) throw error;
  return checkpointer;
};
