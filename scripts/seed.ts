/**
 * Seeds the dev database with the data set used by the e2e tests, so it can be browsed
 * in the demo page (/app/). Additive and idempotent: it only inserts what is missing and
 * never deletes or overwrites existing users, movies or reviews.
 *
 *   npm run seed                                   (MONGO_URI or the default dev DB)
 *   MONGO_URI=mongodb://localhost:27017/other npm run seed
 */
import mongoose from "mongoose";
import Movie from "../src/models/movie.model";
import Review from "../src/models/review.model";
import User from "../src/models/user.model";
import { hashPassword } from "../src/utils/password";

const MONGO_URI = process.env.MONGO_URI || "mongodb://localhost:27017/movie-reviews";

// Same password as the e2e tests (tests/e2e/*.e2e.test.ts). Dev data only.
const PASSWORD = "secret123";

const USERS = [
  { email: "alice@example.com", displayName: "Alice" },
  { email: "bob@example.com", displayName: "Bob" },
  { email: "carol@example.com", displayName: "Carol" },
];

const MOVIES = [
  {
    title: "Inception",
    year: 2010,
    director: "Christopher Nolan",
    genre: "Sci-Fi",
    reviews: [
      { by: "alice@example.com", rating: 5, text: "Mind-bending." },
      { by: "bob@example.com", rating: 3, text: "Drags a bit." },
      { by: "carol@example.com", rating: 4, text: "Great film." },
    ],
  },
  { title: "Toy Story 3", year: 2010, reviews: [] }, // no reviews: shows the empty summary state
  {
    title: "Heat",
    year: 1995,
    reviews: [
      { by: "alice@example.com", rating: 5, text: "Incredible heist sequences." },
      { by: "bob@example.com", rating: 4, text: "Great cast, a bit long." },
      { by: "carol@example.com", rating: 1, text: "Boring." },
    ],
  },
];

const main = async () => {
  await mongoose.connect(MONGO_URI);
  await mongoose.connection.syncIndexes();
  const created = { users: 0, movies: 0, reviews: 0 };
  const skipped = { users: 0, movies: 0, reviews: 0 };

  const userIds = new Map<string, mongoose.Types.ObjectId>();
  for (const { email, displayName } of USERS) {
    let user = await User.findOne({ email });
    if (user) skipped.users++;
    else {
      user = await User.create({ email, displayName, password: await hashPassword(PASSWORD) });
      created.users++;
    }
    userIds.set(email, user._id);
  }

  for (const { reviews, ...fields } of MOVIES) {
    let movie = await Movie.findOne({ title: fields.title, year: fields.year });
    if (movie) skipped.movies++;
    else {
      movie = await Movie.create(fields);
      created.movies++;
    }
    for (const { by, rating, text } of reviews) {
      const author = userIds.get(by)!;
      // One review per user per movie (unique index): keep an existing one as it is.
      if (await Review.exists({ movie: movie._id, author })) skipped.reviews++;
      else {
        await Review.create({ movie: movie._id, author, rating, text });
        created.reviews++;
      }
    }
  }

  console.log(`Seeded ${MONGO_URI}`);
  console.log(`  created: ${JSON.stringify(created)}`);
  console.log(`  already there (left unchanged): ${JSON.stringify(skipped)}`);
  console.log(`  log in as ${USERS.map((u) => u.email).join(", ")} (password from the e2e tests)`);
};

main()
  .catch((err) => {
    console.error("Seeding failed:", err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
