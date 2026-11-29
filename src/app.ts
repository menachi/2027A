import express, { type ErrorRequestHandler } from "express";
import swaggerUi from "swagger-ui-express";
import moviesRouter from "./routes/movies.routes";
import authRouter from "./routes/auth.routes";
import swaggerSpec from "./swagger";

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.send("Hello, World! 3333");
});

// API docs: interactive UI at /api-docs, raw OpenAPI JSON at /api-docs.json
app.get("/api-docs.json", (req, res) => res.json(swaggerSpec));
app.use("/api-docs", swaggerUi.serve, swaggerUi.setup(swaggerSpec));

app.use("/auth", authRouter);
app.use("/movies", moviesRouter);

// Error handler (Express 5 forwards rejected async handlers here)
const errorHandler: ErrorRequestHandler = (err, req, res, next) => {
  if (err.name === "ValidationError") {
    return res.status(400).json({ error: err.message });
  }
  if (err.code === 11000) {
    // Duplicate key; the only unique index today is users.email.
    return res.status(409).json({ error: "Email already registered" });
  }
  console.error(err);
  res.status(500).json({ error: "Internal server error" });
};
app.use(errorHandler);

export default app;
