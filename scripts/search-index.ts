/**
 * Creates the movies vector search index if it's missing and prints its status.
 * The index builds asynchronously; search works once the status is READY.
 *
 *   npm run search:index                           (MONGO_URI or the default: the search container)
 *   ... npm run search:index -- --wait             (poll until READY, up to 2 minutes)
 */
import mongoose from "mongoose";
import config from "../src/config";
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
      if (result.queryable || !WAIT) return;
    }
    if (!WAIT) return;
    if (Date.now() > deadline) {
      console.error("Timed out waiting for the index to become queryable");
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
