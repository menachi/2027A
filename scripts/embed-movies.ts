/**
 * Builds or refreshes the movies' embeddings for the RAG search (Ollama embedding model).
 * Only movies whose text or model changed are embedded, unless --force is given.
 *
 *   npm run embed                                  (MONGO_URI or the default: the search container)
 *   npm run embed -- --force                       (re-embed every movie)
 */
import mongoose from "mongoose";
import config from "../src/config";
import { embedMovies } from "../src/services/movieEmbedding.service";

const MONGO_URI = config.mongoUri;
const FORCE = process.argv.includes("--force");

const main = async () => {
  await mongoose.connect(MONGO_URI);
  const started = Date.now();
  const { embedded, skipped } = await embedMovies({}, { force: FORCE });
  console.log(
    `Embedded ${embedded} movie(s) with ${config.ollamaEmbedModel}, ${skipped} already up to date (${Date.now() - started} ms)`
  );
};

main()
  .catch((err: unknown) => {
    console.error(err);
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
