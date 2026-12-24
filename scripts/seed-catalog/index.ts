/**
 * Extended seed catalog: 89 more well-known films across genres, so the dev DB has ~100 movies
 * for browsing and for the RAG search. Same format and sourcing rules as scripts/seed-data.ts:
 * facts from each film's English Wikipedia article (`source`), descriptions and plots written
 * for this project in our own words, fictional reviews by the seed users.
 * The MovieLens movies are separate: see scripts/seed-movielens.ts.
 */
import { CRIME_HORROR_WESTERN_MOVIES } from "./crime-horror-western";
import { DRAMA_WAR_MOVIES } from "./drama-war";
import { FAMILY_COMEDY_ROMANCE_MOVIES } from "./family-comedy-romance";
import { SCIFI_ADVENTURE_MOVIES } from "./scifi-adventure";

export const CATALOG_MOVIES = [
  ...DRAMA_WAR_MOVIES,
  ...SCIFI_ADVENTURE_MOVIES,
  ...CRIME_HORROR_WESTERN_MOVIES,
  ...FAMILY_COMEDY_ROMANCE_MOVIES,
];
