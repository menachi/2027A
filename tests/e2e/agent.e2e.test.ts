// The three strategies end to end over HTTP with a real DB. The model is scripted (chatWithTools /
// generateJson are mocked, but its output still goes through the real validators) and the search
// returns fixed movies, because the test DB has no mongot.
import mongoose from "mongoose";
import request from "supertest";

jest.mock("../../src/llm/ollama.client", () => ({ embed: jest.fn(), generateJson: jest.fn(), chatWithTools: jest.fn() }));
jest.mock("../../src/services/hybridSearch.service", () => ({ hybridSearchMovies: jest.fn(), runHybridSearch: jest.fn() }));
jest.mock("../../src/services/movieEmbedding.service", () => ({ syncMovieEmbedding: jest.fn(), embedMissingMovies: jest.fn() }));

import type { TrajectoryStep } from "../../src/agent/types";
import app from "../../src/app";
import config from "../../src/config";
import { LlmUnavailableError } from "../../src/llm/errors";
import { chatWithTools, generateJson, type ChatMessage, type GenerateJsonRequest } from "../../src/llm/ollama.client";
import AgentRun from "../../src/models/agentRun.model";
import Movie from "../../src/models/movie.model";
import { runHybridSearch } from "../../src/services/hybridSearch.service";
import { connectTestDb, disconnectTestDb } from "./db";
import { registerUser } from "./helpers";

const chat = chatWithTools as jest.Mock;
const generate = generateJson as jest.Mock;
const search = runHybridSearch as jest.Mock;

const STATS = { prompt_eval_count: 100, eval_count: 10 };
const REQUEST = "Like Inception, but lighter, recent, and new to me.";

/** Scripted JSON replies, by what the call is for (told apart by its schema). */
type Json = Record<string, unknown>;
let replies: { extract?: Json; plan?: Json; replan?: Json[]; focus?: Json; answer?: (prompt: string) => Json };

/** A good answer: every candidate in the prompt fits, best first. */
const fitAll = (prompt: string): Json => ({
  open_request: false,
  decisions: [...prompt.matchAll(/^\[(\d+)\] (.+)$/gm)].map((m) => ({ movie: Number(m[1]), reason: `${m[2]} fits.`, request_fit: 4, taste_fit: 4 })),
  question: "",
});

const callTool = (name: string, args: Json = {}) => ({ name, arguments: { reason: "because", ...args } });
/** Scripts the ReAct model: each turn is a list of tool calls, or the final text. */
const scriptReact = (...turns: (ReturnType<typeof callTool>[] | string)[]) => {
  const seen: ChatMessage[][] = [];
  chat.mockImplementation(async ({ messages, onExchange }) => {
    const turn = turns[Math.min(seen.length, turns.length - 1)];
    seen.push([...messages]);
    const toolCalls = typeof turn === "string" ? [] : turn;
    onExchange?.({ request: { model: "m", options: {}, messages, tools: [] }, content: "", toolCalls, stats: STATS });
    return { message: { role: "assistant", content: typeof turn === "string" ? turn : "" }, toolCalls };
  });
  return seen;
};

beforeAll(connectTestDb);
afterAll(disconnectTestDb);

let auth: [string, string];
let ids: Record<string, string>;

beforeEach(async () => {
  await Promise.all(Object.values(mongoose.connection.models).map((model) => model.deleteMany({})));
  jest.clearAllMocks();
  ({ auth } = await registerUser("dana@example.com"));
  const movies = await Movie.create([
    { title: "Inception", year: 2010, genre: "Sci-Fi" },
    { title: "Knives Out", year: 2019, genre: "Mystery" },
    { title: "Arrival", year: 2016, genre: "Sci-Fi" },
    { title: "Coco", year: 2017, genre: "Animation" },
    { title: "La La Land", year: 2016, genre: "Musical" },
    { title: "Alien", year: 1979, genre: "Horror" },
  ]);
  ids = Object.fromEntries(movies.map((m) => [m.title, String(m._id)]));
  await request(app).put(`/watch-history/${ids.Inception}`).set(...auth).send({ rating: 5 });
  await request(app).put(`/watch-history/${ids["Knives Out"]}`).set(...auth).send({ rating: 5 });
  await request(app).post(`/movies/${ids.Arrival}/reviews`).set(...(await registerUser("critic@example.com")).auth).send({ rating: 4, text: "Slow." });

  search.mockResolvedValue({ results: movies.map((m) => ({ _id: String(m._id) })) });
  replies = {
    extract: { query: "like Inception but lighter", genre: null, year_min: 2016, year_max: null, min_rating: null, focus: null },
    answer: fitAll,
  };
  generate.mockImplementation(async (req: GenerateJsonRequest<unknown>) => {
    const { properties } = req.schema as { properties: Json };
    const reply =
      "decisions" in properties ? replies.answer!(req.user)
      : "year_min" in properties ? replies.extract
      : "action" in properties ? replies.replan!.shift()
      : "steps" in properties ? replies.plan
      : replies.focus;
    req.onExchange?.({ request: { model: "m", options: {}, messages: [], format: {} }, content: "", stats: STATS } as never);
    return req.validate(reply);
  });
});

const tonight = (strategy: string, text = REQUEST) => request(app).post("/agent/tonight").set(...auth).send({ request: text, strategy });
const path = (steps: TrajectoryStep[]) => steps.map((s) => s.name);
const titles = (body: { picks: { title: string }[] }) => body.picks.map((p) => p.title);
const UNSEEN_RECENT = ["Arrival", "Coco", "La La Land"];

describe("workflow", () => {
  it("adds unseen matches from the whole catalog when the search found too few", async () => {
    // Everything the search found was seen, except Arrival.
    search.mockResolvedValue({ results: ["Inception", "Knives Out", "Arrival"].map((t) => ({ _id: ids[t] })) });
    const res = await request(app).post("/agent/tonight").set(...auth).send({ request: REQUEST, strategy: "workflow" });
    expect(res.body.picks.map((p: { title: string }) => p.title).sort()).toEqual(["Arrival", "Coco", "La La Land"]);
    const filter = res.body.steps.find((s: TrajectoryStep) => s.name === "filter_movies");
    expect(filter.summary).toBe("2 of 3 match (1 already seen), 2 more from the whole catalog");
  });

  it("runs the fixed steps in order and never recommends a seen or too old movie", async () => {
    const res = await tonight("workflow");
    expect(res.status).toBe(200);
    expect(path(res.body.steps)).toEqual(["extract_filters", "get_watch_history", "search_movies", "filter_movies", "answer"]);
    expect(res.body.steps.every((s: TrajectoryStep) => s.decidedBy === "code")).toBe(true);
    expect(titles(res.body).sort()).toEqual(UNSEEN_RECENT);
    expect(res.body).toMatchObject({ outcome: "recommendations", stopReason: "completed", question: null });
    expect(res.body.usage).toMatchObject({ llmCalls: 2, toolCalls: 3, inputTokens: 200, outputTokens: 20 });
    expect(chat).not.toHaveBeenCalled();
  });

  it("checks reviews when there is a mood, and drops a movie whose reviews say no", async () => {
    replies.extract = { ...replies.extract, focus: "light" };
    replies.focus = { summary: "Viewers call it slow and heavy.", matches: "no" };
    const res = await tonight("workflow");
    expect(res.body.usage.toolCounts.summarize_reviews).toBe(3);
    // Only Arrival has a review.
    expect(titles(res.body).sort()).toEqual(["Coco", "La La Land"]);
  });

  it("does nothing else when the search comes back empty: no step was written for it", async () => {
    search.mockResolvedValue({ results: [] });
    replies.extract = { query: "submarine ballet", genre: null, year_min: null, year_max: null, min_rating: null, focus: null };
    const res = await tonight("workflow");
    expect(res.body).toMatchObject({ outcome: "none", picks: [] });
    expect(res.body.usage.toolCounts.search_movies).toBe(1);
  });

  it("searches by the user's taste when the request names no theme", async () => {
    replies.extract = { query: null, genre: null, year_min: null, year_max: null, min_rating: null, focus: null };
    await tonight("workflow", "something good");
    expect(search.mock.calls[0][0].q).toContain("Inception");
  });
});

describe("ReAct", () => {
  const goodRun = [
    [callTool("get_watch_history")],
    [callTool("search_movies", { query: "light sci-fi" })],
    [callTool("filter_movies", { year_min: 2016 })],
    "I have enough.",
  ];

  it("lets the model decide each step and shows it every result", async () => {
    const seen = scriptReact(...goodRun);
    const res = await tonight("react");
    expect(path(res.body.steps).filter((n) => n !== "decide")).toEqual(["get_watch_history", "search_movies", "filter_movies", "answer"]);
    const toolSteps = res.body.steps.filter((s: TrajectoryStep) => s.kind === "tool");
    expect(toolSteps.every((s: TrajectoryStep) => s.decidedBy === "model" && s.reason === "because")).toBe(true);
    expect(toolSteps[1].args).toEqual({ query: "light sci-fi" }); // the reason isn't an argument
    expect(titles(res.body).sort()).toEqual(UNSEEN_RECENT);
    const last = seen.at(-1)!;
    expect(last.filter((m) => m.role === "tool")).toHaveLength(3);
    expect(res.body.usage.llmCalls).toBe(5);
  });

  it("hands tool errors back to the model instead of failing", async () => {
    const seen = scriptReact([callTool("filter_movies", { genre: "Scifi" }), callTool("rm_rf")], [callTool("summarize_reviews", { movie: "Arival" })], "Done.");
    const res = await tonight("react");
    expect(res.status).toBe(200);
    const errors = seen.at(-1)!.filter((m) => m.role === "tool").map((m) => JSON.parse(m.content).error);
    expect(errors[0]).toMatch(/no genre "Scifi".*Sci-Fi/);
    expect(errors[1]).toMatch(/no tool "rm_rf"/);
    expect(errors[2]).toMatch(/no movie named "Arival"/);
  });

  it("refuses a repeated call, then stops on a third one", async () => {
    scriptReact([callTool("search_movies", { query: "same" })]);
    const res = await tonight("react");
    expect(res.body.stopReason).toBe("repetition");
    expect(res.body.usage.toolCounts.search_movies).toBe(1);
    expect(res.body.outcome).toBe("recommendations"); // still answers from what it found
  });

  it("stops at the step limit", async () => {
    let n = 0;
    scriptReact([]);
    chat.mockImplementation(async () => ({ message: { role: "assistant", content: "" }, toolCalls: [callTool("search_movies", { query: `try ${n++}` })] }));
    const res = await tonight("react");
    expect(res.body.stopReason).toBe("step_limit");
    expect(chat).toHaveBeenCalledTimes(config.agentMaxSteps);
  });

  it("stops when the token budget is spent", async () => {
    const before = config.agentMaxTokens;
    config.agentMaxTokens = 150;
    try {
      scriptReact(...goodRun);
      const res = await tonight("react");
      expect(res.body.stopReason).toBe("token_limit");
      expect(chat).toHaveBeenCalledTimes(2);
    } finally {
      config.agentMaxTokens = before;
    }
  });

  it("hides seen movies even when the model never looked at the history, and records it", async () => {
    scriptReact([callTool("search_movies", { query: "dreams" })], "Done.");
    const res = await tonight("react");
    expect(titles(res.body)).not.toContain("Inception");
    const guard = res.body.steps.find((s: TrajectoryStep) => s.name === "seen-movies-guard");
    expect(guard.output.hidden.sort()).toEqual(["Inception", "Knives Out"]);
  });

  it("passes on the model's question when it found nothing", async () => {
    scriptReact("What are you in the mood for?");
    const res = await tonight("react", "hmm");
    expect(res.body).toMatchObject({ outcome: "question", question: "What are you in the mood for?", picks: [] });
  });
});

describe("an empty request (taste alone)", () => {
  // The model scores the request low and calls it closed: neither may count, there is no request.
  const byTaste = (prompt: string) => {
    const all = fitAll(prompt) as { decisions: Json[] };
    all.decisions.forEach((d) => (d.request_fit = 1));
    return all;
  };

  it("workflow: searches by taste without asking the model for settings", async () => {
    replies.answer = byTaste;
    const res = await request(app).post("/agent/tonight").set(...auth).send({ strategy: "workflow" });
    expect(res.status).toBe(200);
    expect(path(res.body.steps)).toEqual(["get_watch_history", "search_movies", "answer"]);
    expect(res.body.steps[1].args.query).toContain("Inception");
    expect(res.body.request).toBe("");
    expect(res.body.picks).toHaveLength(3);
    expect(titles(res.body)).not.toContain("Inception");
    const saved = await request(app).get(`/agent/runs/${res.body.id}`).set(...auth);
    expect(saved.body.request).toBe("");
  });

  it("react and plan: the model reads an open request, never an empty one", async () => {
    replies.answer = byTaste;
    const seen = scriptReact([callTool("get_watch_history")], [callTool("search_movies", { query: "sci-fi" })], "Done.");
    expect((await tonight("react", "  ")).body.picks).toHaveLength(3);
    expect(seen[0][1].content).toMatch(/^<request>Something I'd like tonight<\/request>\n.*by their taste alone/);

    replies.plan = { steps: [{ tool: "get_watch_history", args: {}, reason: "r" }, { tool: "search_movies", args: { query: "$taste" }, reason: "r" }] };
    expect((await tonight("plan", "")).body.picks).toHaveLength(3);
    expect(generate.mock.calls.some(([req]) => req.user === "<request>Something I'd like tonight</request>")).toBe(true);
  });

  it("says so when the user has no taste yet", async () => {
    const { auth: fresh } = await registerUser("new@example.com");
    const res = await request(app).post("/agent/tonight").set(...fresh).send({ strategy: "workflow" });
    expect(res.body.picks).toHaveLength(3);
    expect(res.body.message).toContain("I don't know your taste yet");
  });
});

describe("Plan-and-Execute", () => {
  const step = (tool: string, args: Json = {}) => ({ tool, args, reason: "planned" });

  it("plans once and runs the plan without more model calls", async () => {
    replies.plan = { steps: [step("get_watch_history"), step("search_movies", { query: "$taste" }), step("filter_movies", { year_min: 2016, min_rating: 0 })] };
    const res = await tonight("plan");
    expect(path(res.body.steps)).toEqual(["plan", "get_watch_history", "search_movies", "filter_movies", "answer"]);
    // The recorded plan stays whole after its steps ran.
    expect(res.body.steps[0].output.map((s: { tool: string }) => s.tool)).toEqual(["get_watch_history", "search_movies", "filter_movies"]);
    expect(res.body.steps[2]).toMatchObject({ decidedBy: "plan", args: { query: expect.stringContaining("Inception") } });
    expect(res.body.steps[3].args).toEqual({ year_min: 2016 }); // the empty limit was dropped
    expect(titles(res.body).sort()).toEqual(UNSEEN_RECENT);
  });

  it("runs $top on the best candidates left at that point", async () => {
    replies.plan = { steps: [step("get_watch_history"), step("search_movies", { query: "x" }), step("summarize_reviews", { movie: "$top", focus: "light" })] };
    replies.focus = { summary: "Not said.", matches: "unknown" };
    const res = await tonight("plan");
    const checked = res.body.steps.filter((s: TrajectoryStep) => s.name === "summarize_reviews").map((s: TrajectoryStep) => s.args!.movie);
    expect(checked).toEqual(UNSEEN_RECENT);
  });

  it("replans on a surprise", async () => {
    search.mockResolvedValueOnce({ results: [{ _id: ids.Inception }] }); // everything found was seen
    replies.plan = { steps: [step("get_watch_history"), step("search_movies", { query: "dreams" }), step("filter_movies", { year_min: 2016 })] };
    replies.replan = [{ reason: "Broaden", action: "continue", steps: [step("search_movies", { query: "clever fun" })] }];
    const res = await tonight("plan");
    expect(path(res.body.steps)).toEqual(["plan", "get_watch_history", "search_movies", "replan", "search_movies", "answer"]);
    expect(res.body.steps[3].reason).toMatch(/already seen/);
    expect(res.body.steps[0].output).toHaveLength(3);
    expect(res.body.steps[3].output.steps).toHaveLength(1);
    expect(res.body.outcome).toBe("recommendations");
  });

  it("gives up after two replans", async () => {
    search.mockResolvedValue({ results: [] });
    replies.plan = { steps: [step("search_movies", { query: "a" })] };
    replies.replan = ["b", "c", "d"].map((query) => ({ reason: "", action: "continue", steps: [step("search_movies", { query })] }));
    const res = await tonight("plan");
    expect(path(res.body.steps).filter((n) => n === "replan")).toHaveLength(2);
    expect(res.body.outcome).toBe("none");
  });
});

describe("the API around it", () => {
  it("only recommends what the model judged to fit, and asks when too little is left", async () => {
    replies.answer = (prompt) => {
      const all = fitAll(prompt) as { decisions: Json[] };
      all.decisions.forEach((d, i) => (d.request_fit = i === 0 ? 5 : 2));
      return { ...all, question: "Older films too?" };
    };
    const res = await tonight("workflow");
    expect(res.body.picks).toHaveLength(1);
    expect(res.body.question).toBe("Older films too?");
  });

  it("validates the input and needs a token", async () => {
    expect((await tonight("autogpt")).status).toBe(400);
    expect((await tonight("react", "x")).status).toBe(400);
    expect((await tonight("react", "x".repeat(501))).status).toBe(400);
    expect((await request(app).post("/agent/tonight").send({ request: REQUEST })).status).toBe(401);
  });

  it("returns 503 when Ollama is down, and lets the user try again", async () => {
    generate.mockRejectedValueOnce(new LlmUnavailableError("Cannot reach Ollama"));
    expect((await tonight("workflow")).status).toBe(503);
    expect((await tonight("workflow")).status).toBe(200);
  });

  it("allows one run at a time per user", async () => {
    let release!: () => void;
    const started = new Promise<void>((resolveStarted) => {
      search.mockImplementationOnce(() => {
        resolveStarted();
        return new Promise((resolve) => (release = () => resolve({ results: [] })));
      });
    });
    const first = tonight("workflow").then((r) => r);
    await started;
    expect((await tonight("workflow")).status).toBe(429);
    release();
    expect((await first).status).toBe(200);
  });

  it("saves every run with its trajectory, for its owner only", async () => {
    const { body } = await tonight("workflow");
    const list = await request(app).get("/agent/runs").set(...auth);
    expect(list.body).toHaveLength(1);
    expect(list.body[0]).toMatchObject({ id: body.id, strategy: "workflow", model: config.agentModel });
    expect(list.body[0].steps).toBeUndefined();
    const one = await request(app).get(`/agent/runs/${body.id}`).set(...auth);
    expect(one.body.steps).toHaveLength(body.steps.length);
    const other = await registerUser("other@example.com");
    expect((await request(app).get(`/agent/runs/${body.id}`).set(...other.auth)).status).toBe(404);
    expect(await AgentRun.countDocuments()).toBe(1);
  });

  it("describes the tools and strategies publicly", async () => {
    const res = await request(app).get("/agent/tools");
    expect(res.body.tools.map((t: { name: string }) => t.name)).toEqual(["search_movies", "filter_movies", "summarize_reviews", "get_watch_history"]);
    expect(res.body.tools[1].parameters.properties.genre.enum).toContain("Sci-Fi");
    // The user's id is never something the model can pass.
    expect(JSON.stringify(res.body.tools)).not.toMatch(/user_?id/i);
    expect(res.body.strategies.map((s: { id: string }) => s.id)).toEqual(["workflow", "react", "plan"]);
  });
});
