import path from "path";
import express, { type ErrorRequestHandler } from "express";
import swaggerUi from "swagger-ui-express";
import moviesRouter from "./routes/movies.routes";
import authRouter from "./routes/auth.routes";
import agentRouter from "./routes/agent.routes";
import movieNightRouter from "./routes/movieNight.routes";
import watchHistoryRouter from "./routes/watchHistory.routes";
import swaggerSpec from "./swagger";
import { LlmError } from "./llm/errors";
import { SearchUnavailableError } from "./search/errors";

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.send("Hello, World! 3333");
});

// Demo frontend (plain HTML/JS in public/). `..` works from both src/ and dist/.
app.use("/app", express.static(path.join(__dirname, "..", "public")));

// API docs: interactive UI at /api-docs, raw OpenAPI JSON at /api-docs.json
app.get("/api-docs.json", (req, res) => res.json(swaggerSpec));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use("/auth", authRouter);
app.use("/movies", moviesRouter);
app.use("/watch-history", watchHistoryRouter);
app.use("/agent", agentRouter);
app.use("/movie-night", movieNightRouter);

// Error handler (Express 5 forwards rejected async handlers here)
const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (err.name === "ValidationError") {
    return res.status(400).json({ error: err.message });
  }
  if (err.name === "CastError") {
    // A body value of the wrong type (e.g. `cast` sent as a string) in an update.
    return res.status(400).json({ error: `Invalid value for ${err.path}` });
  }
  if (err instanceof SearchUnavailableError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err instanceof LlmError) {
    // 503: Ollama unreachable / model missing; 502: unusable model output.
    return res.status(err.status).json({ error: err.message });
  }
  if (err.code === 11000) {
    // Duplicate key: pick the message from the unique index that was hit.
    const keys = Object.keys(err.keyPattern ?? {});
    const message = keys.includes("email")
      ? "Email already registered"
      : keys.includes("movie") && keys.includes("author")
        ? "You already reviewed this movie"
        : "Duplicate key";
    return res.status(409).json({ error: message });
  }
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
};
app.use(errorHandler);

export default app;
