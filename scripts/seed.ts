/**
 * Seeds the dev database with the seed data set (scripts/seed-data.ts): the e2e test users and
 * reviews plus a catalog of movies with descriptions and detailed plots, so the data can be
 * browsed in the demo page (/app/).
 *
 * Additive and idempotent: it inserts what is missing and fills movie fields that are empty,
 * but never deletes anything or overwrites a value that is already set, unless --refresh is
 * given: then the seed movies' director, genre, runtime, description, plot and cast are overwritten
 * with the data set's values (reviews and other movies are still never touched).
 *
 * The MovieLens part (scripts/seed-movielens.ts) adds ~400 movies and 100 viewers with their real
 * ratings and dates. All seed reviews are fictional and marked with `sample: true`.
 *
 * It also gives one movie ~1000 synthetic reviews (scripts/seed-bulk.ts).
 *
 *   npm run seed                                   (MONGO_URI or the default dev DB)
 *   npm run seed -- --refresh                      (also update the seed movies' fields)
 *   MONGO_URI=mongodb://localhost:27017/other npm run seed   (any other DB)
 */
import mongoose from "mongoose";
import config from "../src/config";
import Movie, { type IMovie } from "../src/models/movie.model";
import Review from "../src/models/review.model";
import User from "../src/models/user.model";
import WatchEntry from "../src/models/watchEntry.model";
import { hashPassword } from "../src/utils/password";
import { BULK_MOVIE_TITLE, BULK_TOTAL_REVIEWS, generateBulkReviews } from "./seed-bulk";
import { MOVIELENS_MOVIES, MOVIELENS_VIEWERS } from "./seed-movielens";
import RUNTIMES_FILE from "./seed-catalog/runtimes.json";
import { SEED_DIARIES, SEED_MOVIES, SEED_PASSWORD, SEED_USERS } from "./seed-data";

const MONGO_URI = config.mongoUri;

// Wikipedia article -> length in minutes (Wikidata, see scripts/movielens/runtimes.py).
const RUNTIMES: Record<string, number | undefined> = RUNTIMES_FILE;

// Movie fields the seed may fill in on an existing movie when they are empty.
const FILLABLE_FIELDS = ["director", "genre", "runtime", "description", "plot", "cast"] as const;
const REFRESH = process.argv.includes("--refresh");

const ALL_MOVIES = [...SEED_MOVIES, ...MOVIELENS_MOVIES.map((m) => ({ ...m, reviews: [] }))].map((m) => ({ ...m, runtime: RUNTIMES[m.source] }));

const isEmpty = (value: unknown) => value == null || value === "" || (Array.isArray(value) && value.length === 0);

const main = async () => {
  await mongoose.connect(MONGO_URI);
  await mongoose.connection.syncIndexes();
  const stats = { usersCreated: 0, moviesCreated: 0, moviesUpdated: 0, reviewsCreated: 0, diaryEntriesCreated: 0 };

  const userIds = new Map<string, mongoose.Types.ObjectId>();
  for (const { email, displayName } of SEED_USERS) {
    let user = await User.findOne({ email });
    if (!user) {
      user = await User.create({ email, displayName, password: await hashPassword(SEED_PASSWORD) });
      stats.usersCreated++;
    }
    userIds.set(email, user._id);
  }

  for (const { reviews, source: _source, ...fields } of ALL_MOVIES) {
    let movie = await Movie.findOne({ title: fields.title, year: fields.year });
    if (!movie) {
      movie = await Movie.create(fields);
      stats.moviesCreated++;
    } else {
      // Only fill what is empty (edits made in the app are kept), unless --refresh.
      const update: Partial<IMovie> = {};
      for (const key of FILLABLE_FIELDS) {
        const wanted = fields[key];
        if (isEmpty(wanted)) continue;
        if (REFRESH ? JSON.stringify(movie.toObject()[key]) !== JSON.stringify(wanted) : isEmpty(movie[key])) {
          (update as Record<string, unknown>)[key] = wanted;
        }
      }
      if (Object.keys(update).length > 0) {
        await Movie.updateOne({ _id: movie._id }, { $set: update }, { runValidators: true });
        stats.moviesUpdated++;
      }
    }

    for (const { by, rating, text } of reviews) {
      const author = userIds.get(by)!;
      // One review per user per movie (unique index): keep an existing one as it is.
      if (!(await Review.exists({ movie: movie._id, author }))) {
        await Review.create({ movie: movie._id, author, rating, text, sample: true });
        stats.reviewsCreated++;
      } else {
        // Seeded before the flag existed. A review edited in the app has another text and stays unmarked.
        await Review.updateOne({ movie: movie._id, author, text, sample: null }, { $set: { sample: true } }, { timestamps: false });
      }
    }
  }

  for (const [email, entries] of Object.entries(SEED_DIARIES)) {
    const user = userIds.get(email)!;
    for (const { title, year, daysAgo, ...entry } of entries) {
      const movie = await Movie.findOne({ title, year });
      // One entry per user per movie: keep an existing one as it is.
      if (!movie || (await WatchEntry.exists({ user, movie: movie._id }))) continue;
      await WatchEntry.create({ user, movie: movie._id, watchedAt: new Date(Date.now() - daysAgo * 24 * 60 * 60_000), ...entry });
      stats.diaryEntriesCreated++;
    }
  }

  const viewers = await seedViewers();
  const bulk = await seedBulkReviews();

  console.log(`Seeded ${MONGO_URI}: ${JSON.stringify({ ...stats, ...viewers, ...bulk })}`);
  console.log(
    `  ${ALL_MOVIES.length} movies in the data set; ` +
      (REFRESH ? "their fields were refreshed from the data set." : "existing values were kept (use --refresh to update).")
  );
  console.log(`  Log in as ${SEED_USERS.map((u) => u.email).join(", ")} or viewer001…viewer${MOVIELENS_VIEWERS.length}@example.com (password from the e2e tests).`);
};

/** The MovieLens viewers: their ratings become diary entries, or reviews where a sample text exists. */
async function seedViewers() {
  const known = new Set((await User.find({ email: { $in: MOVIELENS_VIEWERS.map((v) => v.email) } }, "email")).map((u) => u.email));
  const missing = MOVIELENS_VIEWERS.filter((v) => !known.has(v.email));
  if (missing.length > 0) {
    const password = await hashPassword(SEED_PASSWORD); // one hash for all, like the bulk reviewers
    await User.insertMany(missing.map(({ email, displayName }) => ({ email, displayName, password })));
  }
  const users = new Map((await User.find({ email: { $in: MOVIELENS_VIEWERS.map((v) => v.email) } }, "email")).map((u) => [u.email, u._id]));
  const movies = new Map((await Movie.find({}, "title year")).map((m) => [`${m.title}|${m.year}`, m._id]));

  const diary = [];
  const reviews = [];
  for (const { email, entries } of MOVIELENS_VIEWERS) {
    const user = users.get(email)!;
    for (const { title, year, rating, at, text } of entries) {
      const movie = movies.get(`${title}|${year}`);
      if (!movie) continue;
      if (text) reviews.push({ movie, author: user, rating, text, sample: true, createdAt: at, updatedAt: at });
      else diary.push({ movie, user, rating, watchedAt: at });
    }
  }
  // Existing entries and reviews are kept as they are.
  const [diaryResult, reviewResult] = await Promise.all([
    WatchEntry.bulkWrite(diary.map((d) => ({ updateOne: { filter: { user: d.user, movie: d.movie }, update: { $setOnInsert: d }, upsert: true } }))),
    Review.bulkWrite(
      reviews.map((r) => ({ updateOne: { filter: { author: r.author, movie: r.movie }, update: { $setOnInsert: r }, upsert: true, timestamps: false } }))
    ),
  ]);
  return {
    viewersCreated: missing.length,
    viewerDiaryEntriesCreated: diaryResult.upsertedCount,
    viewerReviewsCreated: reviewResult.upsertedCount,
  };
}

/** Tops the bulk movie up to BULK_TOTAL_REVIEWS reviews by synthetic users (see seed-bulk.ts). */
async function seedBulkReviews() {
  const movie = await Movie.findOne({ title: BULK_MOVIE_TITLE });
  if (!movie) return { bulkUsersCreated: 0, bulkReviewsCreated: 0 };
  const handWritten = SEED_MOVIES.find((m) => m.title === BULK_MOVIE_TITLE)?.reviews.length ?? 0;
  const generated = generateBulkReviews(BULK_TOTAL_REVIEWS - handWritten);

  // Users: one bcrypt hash shared by all synthetic users (hashing ~1000 passwords takes minutes).
  const emails = generated.map((r) => r.email);
  const existing = new Map((await User.find({ email: { $in: emails } }, "_id email")).map((u) => [u.email, u._id]));
  const newUsers = generated.filter((r) => !existing.has(r.email));
  if (newUsers.length > 0) {
    const password = await hashPassword(SEED_PASSWORD);
    const created = await User.insertMany(newUsers.map(({ email, displayName }) => ({ email, displayName, password })));
    for (const u of created) existing.set(u.email, u._id);
  }

  // Reviews: skip users who already reviewed the movie; keep the generated (older) dates.
  const reviewed = new Set(
    (await Review.find({ movie: movie._id, author: { $in: [...existing.values()] } }, "author")).map((r) => String(r.author))
  );
  const newReviews = generated
    .map((r) => ({ ...r, author: existing.get(r.email)! }))
    .filter((r) => !reviewed.has(String(r.author)))
    .map(({ author, rating, text, createdAt }) => ({ movie: movie._id, author, rating, text, sample: true, createdAt, updatedAt: createdAt }));
  if (newReviews.length > 0) await Review.insertMany(newReviews, { timestamps: false });

  const texts = new Map(generated.map((r) => [String(existing.get(r.email)), r.text]));
  await Review.bulkWrite(
    [...texts].map(([author, text]) => ({
      updateOne: {
        filter: { movie: movie._id, author: new mongoose.Types.ObjectId(author), text, sample: null },
        update: { $set: { sample: true } },
        timestamps: false,
      },
    }))
  );

  return { bulkUsersCreated: newUsers.length, bulkReviewsCreated: newReviews.length };
}

main()
  .catch((err) => {
    console.error("Seeding failed:", err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
