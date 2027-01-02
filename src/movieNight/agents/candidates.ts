/**
 * 2. Candidates agent: a ReAct loop with lecture 7's search tools. It knows the briefs and the
 * evaluator's feedback, not who has seen what. Its picks may include movies that somebody has
 * seen: whoever called it drops those (filterSeen.ts).
 */
import { listGenres } from "../../agent/tools";
import config from "../../config";
import { CANDIDATES_PROMPT, buildCandidatesPrompt } from "../prompts";
import { reactLoop } from "../reactLoop";
import { runAgent } from "../runAgent";
import type { NightState } from "../state";
import { CANDIDATE_TOOLS, candidateToolSpecs, toNightMovie } from "../tools";

export const candidatesAgent = (s: NightState) =>
  runAgent({ agent: "candidates", request: s.request, userId: s.organizer.id, tools: CANDIDATE_TOOLS }, async (run) => {
    await reactLoop(run, {
      system: CANDIDATES_PROMPT,
      user: buildCandidatesPrompt(s),
      tools: candidateToolSpecs(await listGenres()),
      maxSteps: config.nightAgentSteps,
    });
    const found = run.state.candidates().map(toNightMovie);
    const picks = found.filter((movie) => !s.rejectedIds.includes(movie.id));

    // New picks: whatever was decided about the last ones no longer counts.
    const feedback = picks.length > 0 ? "" : NOTHING_LEFT;
    return { picks, feedback, verdict: "none" as const, choice: null };
  });

export const NOTHING_LEFT = "Nothing was left: search for something different, with a broader query.";
