/**
 * The shared state of the graph. Every node reads it and returns only the fields it changes.
 * What is NOT here matters as much: watch histories, messages and tool results stay inside the
 * agent that read them.
 */
import { ReducedValue, StateSchema } from "@langchain/langgraph";
import { z } from "zod";
import type { Choice, NightMovie, NightStep, Person, TasteBrief } from "./types";

/** A list that several nodes add to: what a node returns is appended, not written over. */
const listOf = <T>() =>
  new ReducedValue(z.array(z.custom<T>()).default(() => []), {
    reducer: (all: T[], added: T[]) => all.concat(added),
  });

export const Night = new StateSchema({
  // The task. Written once, at the start.
  organizer: z.custom<Person>(),
  people: z.array(z.custom<Person>()), // the organizer included
  request: z.string(), // may be empty
  maxMinutes: z.number().nullable(),
  startedAt: z.number(),

  // 1. One brief per person. The taste agents write it in parallel.
  briefs: listOf<TasteBrief>(),
  // 2. What candidates found. 3. filter_unseen then leaves only what nobody has seen.
  picks: z.array(z.custom<NightMovie>()).default(() => []),
  // 4. The evaluator's judgement of the picks.
  verdict: z.enum(["none", "pass", "fail"]).default("none"),
  feedback: z.string().default(""), // goes back to the candidates agent
  rejectedIds: listOf<string>(), // movies that failed, so they aren't offered again
  choice: z.custom<Choice>().nullable().default(null),
  // 5-6. The invite, and what the user answered.
  draft: z.string().nullable().default(null),
  answer: z.enum(["none", "yes", "no"]).default("none"),

  // How many times the supervisor decided.
  rounds: z.number().default(0),
  // The trajectory, for the app and the evals. No agent reads it.
  steps: listOf<NightStep>(),
});

export type NightState = typeof Night.State;
export type NightUpdate = typeof Night.Update;
