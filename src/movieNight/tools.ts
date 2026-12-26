/**
 * The tools of the movie night: three of lecture 7's tools for the candidates agent, plus what a
 * group needs. `filterUnseen` is plain code and no model ever calls it: this way no watch history
 * enters a prompt. `sendInvite` is the only write.
 */
import { TOOLS, toolSpecs, type Tool } from "../agent/tools";
import type { AgentMovie } from "../agent/types";
import type { ToolSpec } from "../llm/ollama.client";
import Invite from "../models/invite.model";
import { getWatchHistory } from "../services/watchHistory.service";
import type { Choice, NightMovie, Person } from "./types";

// ---------- the candidates agent's tools ----------

export const CANDIDATE_TOOLS: Record<string, Tool> = {
  search_movies: TOOLS.search_movies,
  filter_movies: TOOLS.filter_movies,
  summarize_reviews: TOOLS.summarize_reviews,
};

/** What the model reads about them: as in lecture 7, and filter_movies can also limit the length. */
export const candidateToolSpecs = (genres: string[]): ToolSpec[] =>
  toolSpecs(genres)
    .filter((spec) => spec.function.name in CANDIDATE_TOOLS)
    .map((spec) => (spec.function.name === "filter_movies" ? withMaxMinutes(spec) : spec));

const withMaxMinutes = (spec: ToolSpec): ToolSpec => {
  const parameters = spec.function.parameters as { properties: object };
  const properties = { ...parameters.properties, max_minutes: { type: "integer", description: "Maximum length in minutes" } };
  const description = spec.function.description.replace("release years or", "release years, maximum length or");
  return { ...spec, function: { ...spec.function, description, parameters: { ...parameters, properties } } };
};

// ---------- code, not an agent ----------

/** Drops every movie that somebody in the group has seen. */
export const filterUnseen = async <Movie extends { _id: unknown }>(movies: Movie[], people: Person[]): Promise<Movie[]> => {
  const histories = await Promise.all(people.map((person) => getWatchHistory(person.id)));
  const seen = new Set(histories.flat().map((item) => item.movie._id));
  return movies.filter((movie) => !seen.has(String(movie._id)));
};

/** A movie of unknown length doesn't pass a limit. */
export const isShortEnough = (movie: { runtime?: number }, maxMinutes: number | null): boolean =>
  maxMinutes === null || (movie.runtime !== undefined && movie.runtime <= maxMinutes);

export const toNightMovie = ({ _id, ...details }: AgentMovie): NightMovie => ({ id: String(_id), ...details });

// ---------- the only write ----------

interface InviteToSend {
  runId: string;
  organizer: Person;
  people: Person[];
  choice: Choice;
  message: string;
}

/** Puts the invite in the app of everybody in the group. One per run, however often it is called. */
export const sendInvite = async ({ runId, organizer, people, choice, message }: InviteToSend): Promise<void> => {
  const friends = people.filter((person) => person.id !== organizer.id);
  const invite = { from: organizer.id, to: friends.map((friend) => friend.id), movie: choice.movie.id, message };
  await Invite.updateOne({ run: runId }, { $setOnInsert: invite }, { upsert: true });
};
