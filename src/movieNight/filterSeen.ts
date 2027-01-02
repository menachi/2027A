/**
 * 3. filter_unseen: drops the picks that somebody in the group has seen. A tool that the code
 * calls, never the model, so no watch history enters a prompt. The supervisor calls it before it
 * sends the picks to the evaluator; the sequential chain, which has no supervisor, has a node for it.
 */
import type { TonightRun } from "../agent/run";
import type { Tool } from "../agent/tools";
import { runAgent } from "./runAgent";
import type { NightState } from "./state";
import { filterUnseen } from "./tools";
import type { NightMovie } from "./types";

// The evaluator judges only the best of what is left.
export const MAX_PICKS = 4;

/** The tool for one state of the night. */
export const filterTool = (s: NightState): Record<string, Tool> => ({
  filter_unseen: async () => {
    const unseen = await filterUnseen(s.picks, s.people);
    const picks = unseen.slice(0, MAX_PICKS);
    const titles = picks.map((movie) => movie.title).join(", ") || "nothing";
    const summary = `${s.picks.length} found, ${s.picks.length - unseen.length} already seen by somebody: ${titles} left to judge`;
    return { output: { picks }, summary };
  },
});

export const callFilter = async (run: TonightRun): Promise<NightMovie[]> => {
  const { output } = await run.tool("filter_unseen", {}, "code", "Drop what somebody has seen, before the evaluator");
  return output.picks as NightMovie[];
};

/** The filter as a node of its own, for the sequential chain. */
export const filterNode = (s: NightState) =>
  runAgent({ agent: "code", request: s.request, userId: s.organizer.id, tools: filterTool(s) }, async (run) => ({ picks: await callFilter(run) }));
