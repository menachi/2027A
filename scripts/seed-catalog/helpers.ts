/**
 * Compact builders for the extended seed catalog (scripts/seed-catalog/*), so each movie stays
 * readable: cast as [actor, role] pairs and reviews as [user, rating, text] triples.
 */
import type { CastMember } from "../../src/models/movie.model";
import type { SeedMovie, SeedReview } from "../seed-data";

/** Seed users by short name (see SEED_USERS in seed-data.ts). */
export type SeedUser = "alice" | "bob" | "carol" | "dave" | "erin" | "frank";

export const cast = (...members: [actor: string, role: string][]): CastMember[] =>
  members.map(([actor, role]) => ({ actor, role }));

export const reviews = (...items: [user: SeedUser, rating: number, text: string][]): SeedReview[] =>
  items.map(([user, rating, text]) => ({ by: `${user}@example.com`, rating, text }));

export const wiki = (article: string) => `https://en.wikipedia.org/wiki/${article}`;

export type { SeedMovie };
