/**
 * Creates the movies vector search index (RAG + hybrid search) and the full-text index (hybrid
 * search) if they're missing and prints their status. Indexes build asynchronously; search works
 * once the status is READY.
 *
 *   npm run search:index                           (MONGO_URI or the default: the search container)
 *   ... npm run search:index -- --wait             (poll until READY, up to 2 minutes)
 */
import mongoose from "mongoose";
import config from "../src/config";
import { MOVIE_TEXT_INDEX, ensureMovieTextIndex } from "../src/search/textIndex";
import { MOVIE_VECTOR_INDEX, ensureMovieVectorIndex } from "../src/search/vectorIndex";

const MONGO_URI = config.mongoUri;
const WAIT = process.argv.includes("--wait");
const WAIT_MS = 120_000;

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const main = async () => {
  await mongoose.connect(MONGO_URI);
  const deadline = Date.now() + WAIT_MS;
  for (;;) {
    const result = await ensureMovieVectorIndex();
    if (result.state === "unsupported") {
      console.error(`Vector search is not available on ${MONGO_URI}: ${result.message}`);
      process.exitCode = 1;
      return;
    }
    if (result.state === "created") {
      console.log(`Created "${MOVIE_VECTOR_INDEX}"`);
    } else {
      console.log(
        `"${MOVIE_VECTOR_INDEX}": ${result.status}, queryable: ${result.queryable}, dimensions: ${result.numDimensions ?? "?"}`
      );
    }
    const text = await ensureMovieTextIndex();
    if (text.state === "created") console.log(`Created "${MOVIE_TEXT_INDEX}"`);
    else if (text.state === "updated") console.log(`Updated "${MOVIE_TEXT_INDEX}" (rebuilding)`);
    else if (text.state === "exists") console.log(`"${MOVIE_TEXT_INDEX}": ${text.status}, queryable: ${text.queryable}`);
    const ready = result.state === "exists" && result.queryable && text.state === "exists" && text.queryable;
    if (ready || !WAIT) return;
    if (Date.now() > deadline) {
      console.error("Timed out waiting for the indexes to become queryable");
      process.exitCode = 1;
      return;
    }
    await sleep(2000);
  }
};

main()
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
