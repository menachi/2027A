import os from "os";
import mongoose from "mongoose";

const MONGO_URI_TEST =
  process.env.MONGO_URI_TEST || "mongodb://localhost:27017/movie-reviews-test";

export const connectTestDb = async (): Promise<void> => {
  // The MongoDB driver (v7.8+) loads `os` via dynamic import(), which Jest's VM sandbox
  // doesn't support; the error is swallowed and the handshake fails with
  // "Missing required sub-document 'driver'". Passing `os` explicitly avoids that path.
  await mongoose.connect(MONGO_URI_TEST, { runtimeAdapters: { os } });
  // Make sure indexes (e.g. unique users.email) exist before tests rely on them.
  await mongoose.connection.syncIndexes();
};

export const disconnectTestDb = async (): Promise<void> => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
};
