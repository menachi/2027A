/**
 * 2. Candidates agent: a ReAct loop with lecture 7's search tools. It knows the briefs and the
 * evaluator's feedback, not who has seen what.
 * 3. Then plain code drops the movies that somebody has seen.
 */
import { listGenres } from "../../agent/tools";
import config from "../../config";
import { CANDIDATES_PROMPT, buildCandidatesPrompt } from "../prompts";
import { reactLoop } from "../reactLoop";
import { runAgent } from "../runAgent";
import type { NightState } from "../state";
import { CANDIDATE_TOOLS, candidateToolSpecs, filterUnseen, toNightMovie } from "../tools";

export const MAX_PICKS = 4;

export const candidatesAgent = (s: NightState) =>
  runAgent({ agent: "candidates", request: s.request, userId: s.organizer.id, tools: CANDIDATE_TOOLS }, async (run) => {
    // 2. The model searches.
    await reactLoop(run, {
      system: CANDIDATES_PROMPT,
      user: buildCandidatesPrompt(s),
      tools: candidateToolSpecs(await listGenres()),
      maxSteps: config.nightCandidateSteps,
    });
    const found = run.state.candidates();

    // 3. The code drops what somebody has seen, and what already failed.
    const unseen = await filterUnseen(found, s.people);
    const picks = unseen
      .map(toNightMovie)
      .filter((movie) => !s.rejectedIds.includes(movie.id))
      .slice(0, MAX_PICKS);

    const titles = picks.map((movie) => movie.title);
    const summary = `${found.length} found, ${found.length - unseen.length} already seen by somebody: ${titles.join(", ") || "nothing"} left to judge`;
    await run.guard("filter_unseen", summary, { picks: titles });

    // New picks: whatever was decided about the last ones no longer counts.
    const feedback = picks.length > 0 ? "" : "Nothing was left: search for something different, with a broader query.";
    return { picks, feedback, verdict: "none" as const, choice: null };
  });
