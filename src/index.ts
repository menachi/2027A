import mongoose from "mongoose";
import config from "./config";
import app from "./app";
import { logMovieTextIndex } from "./search/textIndex";
import { logMovieVectorIndex } from "./search/vectorIndex";
import { shutdownTracing, startTracing } from "./tracing";

const port = process.env.PORT || 3000;
const MONGO_URI = config.mongoUri;

if (config.searchTrace) {
  startTracing();
  console.log(`Search tracing ON: traces go to Langfuse at ${config.langfuseBaseUrl}`);
  // Flush the last spans before exiting (tsx watch restarts send SIGTERM).
  for (const signal of ["SIGINT", "SIGTERM"] as const) {
    process.once(signal, () => {
      void shutdownTracing().finally(() => process.exit(0));
    });
  }
}

mongoose
  .connect(MONGO_URI)
  .then(() => {
    console.log(`Connected to MongoDB at ${MONGO_URI}`);
    // Non-fatal: creates the vector index if possible, or logs that search is unavailable.
    void logMovieVectorIndex().then(logMovieTextIndex);
    app.listen(port, () => {
      console.log(`Server listening on http://localhost:${port}`);
    });
  })
  .catch((err: unknown) => {
    console.error("Failed to connect to MongoDB:", err);
    process.exit(1);
  });
