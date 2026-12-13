/**
 * Bulk review generator for the seed: gives one movie (Inception) about 1000 reviews, to demo
 * pagination and an LLM summary over far more reviews than fit in the prompt
 * (reviewCount 1000 vs summarizedCount ≤ SUMMARY_MAX_REVIEWS).
 *
 * The reviews are synthetic, written by a generator from hand-written phrases about the film,
 * and posted by synthetic users reviewer0001@example.com … (one review per user per movie).
 * A seeded PRNG makes the output deterministic, so re-running the seed is idempotent.
 */

export const BULK_MOVIE_TITLE = "Inception";
export const BULK_TOTAL_REVIEWS = 1000; // including the hand-written seed reviews

/** mulberry32: small deterministic PRNG. */
function prng(seed: number) {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const FIRST = ["Maya", "Liam", "Noa", "Ethan", "Sofia", "Omar", "Yael", "Lucas", "Amira", "Daniel", "Hana", "Mateo", "Chloe", "Ravi", "Ella", "Kenji", "Zoe", "Ari", "Leah", "Tom", "Ines", "Max", "Priya", "Jonah", "Lea", "Sam", "Nina", "Oren", "Mia", "Ben"];
const LAST_INITIAL = "ABCDEFGHIJKLMNOPRSTVWZ";

// Opening line by rating (1–5).
const OPENERS: Record<number, string[]> = {
  5: ["An absolute masterpiece.", "One of my all-time favorites.", "Blew me away, again.", "Pure cinema.", "Ten out of ten, no notes."],
  4: ["Really, really good.", "A great watch.", "Smart and entertaining.", "Very impressive film.", "Well worth your time."],
  3: ["Good, not great.", "Mixed feelings.", "I liked parts of it.", "Decent, but overhyped.", "Solid but uneven."],
  2: ["Not for me.", "Disappointing.", "I wanted to like it more.", "Too pleased with itself.", "Mostly a miss for me."],
  1: ["Could not get into it at all.", "A slog.", "Style over substance.", "I walked out confused and bored.", "Way overrated."],
};

// [praise, complaint] per aspect of the film.
const ASPECTS: [string, string][] = [
  ["The rotating hallway fight is incredible practical filmmaking.", "The action scenes felt cold and weightless to me."],
  ["Hans Zimmer's score makes every scene feel enormous.", "The score is so loud it drowns out the dialogue."],
  ["The dream-within-a-dream structure is clever and easy to follow.", "Keeping track of the dream levels was exhausting."],
  ["DiCaprio carries the film with real emotion.", "I never connected with Cobb as a character."],
  ["Tom Hardy steals every scene as Eames.", "The supporting characters are thin, mostly there to explain things."],
  ["The ending with the spinning top is perfect.", "The ambiguous ending felt like a cheap trick."],
  ["Mal is a haunting presence and the emotional core of the story.", "The romance subplot slowed everything down."],
  ["The folding Paris street is one of the best visual effects I have seen.", "The visuals are great but the snow fortress level dragged."],
  ["It rewards a second viewing; I noticed new details every time.", "Too much exposition; half the dialogue explains the rules."],
  ["The way time slows down at each level makes the finale gripping.", "At almost two and a half hours it is too long."],
  ["Original ideas in a blockbuster are rare, and this has plenty.", "For all its ideas it never made me feel much."],
  ["The van falling in slow motion while everyone floats is brilliant.", "The slow-motion van gag was stretched way too far."],
];

const CLOSERS = ["Highly recommended.", "Watch it on the biggest screen you can.", "Would watch again.", "Worth seeing once.", "Bring your full attention.", "Your mileage may vary.", "Skip it unless you love puzzles.", ""];

export interface BulkReview {
  index: number; // 1-based, used for the user's email
  email: string;
  displayName: string;
  rating: number;
  text: string;
  createdAt: Date;
}

/**
 * Generates `count` reviews. Ratings skew positive (mean ≈ 4), dates are spread over the
 * two years before `now` so the hand-written seed reviews stay the newest.
 */
export function generateBulkReviews(count: number, now = new Date("2026-12-01T12:00:00Z")): BulkReview[] {
  const rand = prng(20100716); // Inception's release date
  const pick = <T>(list: T[]) => list[Math.floor(rand() * list.length)];
  const TWO_YEARS = 2 * 365 * 24 * 3600 * 1000;
  const reviews: BulkReview[] = [];

  for (let i = 1; i <= count; i++) {
    const r = rand();
    const rating = r < 0.42 ? 5 : r < 0.74 ? 4 : r < 0.88 ? 3 : r < 0.96 ? 2 : 1;
    // Higher ratings lean on praise, lower ones on complaints; most reviews mention both.
    const praiseChance = (rating - 1) / 4;
    const aspects = new Set<number>();
    const wanted = 1 + Math.floor(rand() * 3);
    while (aspects.size < wanted) aspects.add(Math.floor(rand() * ASPECTS.length));
    const sentences = [pick(OPENERS[rating])];
    for (const a of aspects) sentences.push(ASPECTS[a][rand() < praiseChance * 0.9 + 0.05 ? 0 : 1]);
    const closer = pick(CLOSERS);
    if (closer) sentences.push(closer);

    const id = String(i).padStart(4, "0");
    reviews.push({
      index: i,
      email: `reviewer${id}@example.com`,
      displayName: `${pick(FIRST)} ${LAST_INITIAL[Math.floor(rand() * LAST_INITIAL.length)]}.`,
      rating,
      text: sentences.join(" "),
      createdAt: new Date(now.getTime() - Math.floor(rand() * TWO_YEARS)),
    });
  }
  return reviews;
}
