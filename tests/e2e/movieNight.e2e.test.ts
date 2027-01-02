// The four movie night approaches end to end over HTTP, with a real DB, real LangGraph graphs and
// real checkpoints. The model is scripted and the search returns fixed movies (no mongot here).
import mongoose from "mongoose";
import request from "supertest";

jest.mock("../../src/llm/ollama.client", () => ({ embed: jest.fn(), generateJson: jest.fn(), chatWithTools: jest.fn() }));
jest.mock("../../src/services/hybridSearch.service", () => ({ hybridSearchMovies: jest.fn(), runHybridSearch: jest.fn() }));
jest.mock("../../src/services/movieEmbedding.service", () => ({ syncMovieEmbedding: jest.fn(), embedMissingMovies: jest.fn() }));

import app from "../../src/app";
import config from "../../src/config";
import { LlmUnavailableError } from "../../src/llm/errors";
import { chatWithTools, generateJson, type ChatMessage, type GenerateJsonRequest } from "../../src/llm/ollama.client";
import Invite from "../../src/models/invite.model";
import Movie from "../../src/models/movie.model";
import type { NightStep } from "../../src/movieNight/types";
import { runHybridSearch } from "../../src/services/hybridSearch.service";
import { connectTestDb, disconnectTestDb } from "./db";
import { registerUser } from "./helpers";

type Json = Record<string, unknown>;
type User = Awaited<ReturnType<typeof registerUser>>;

const chat = chatWithTools as jest.Mock;
const generate = generateJson as jest.Mock;
const search = runHybridSearch as jest.Mock;
const STATS = { prompt_eval_count: 100, eval_count: 10 };
const TEAM = ["sequential", "supervisor-code", "supervisor-llm"];

beforeAll(connectTestDb);
afterAll(disconnectTestDb);

let me: User, dana: User, yossi: User, stranger: User;
let ids: Record<string, string>;

// ---------- the scripted model ----------

// Everything the model was sent, to check what each agent sees.
let prompts: { kind: string; text: string }[];
// What the evaluator says about a movie, by title. Default: everybody loves it.
let fitOf: (title: string) => number;
// What the supervisor with a model chooses. Default: the first allowed move.
let route: (allowed: string[]) => string;
// The turns of an agent with tools: tool calls, or a text that ends the loop.
let turns: { name: string; arguments: Json }[][];

const call = (name: string, args: Json = {}) => ({ name, arguments: { reason: "because", ...args } });
const searchOnce = [[call("search_movies", { query: "fun" })], []];

const answerJson = (req: GenerateJsonRequest<unknown>): { kind: string; reply: Json } => {
  const { properties } = req.schema as { properties: Record<string, { enum?: string[]; items?: { properties: Json } }> };
  if (properties.likes) return { kind: "taste", reply: { likes: "Comedy.", avoids: "Violence." } };
  if (properties.next) return { kind: "supervisor", reply: { reason: "makes sense", next: route(properties.next.enum!) } };
  if (properties.message) return { kind: "invite", reply: { message: `Join us! (draft ${prompts.length})` } };
  const people = Object.keys(properties.decisions.items!.properties).filter((key) => key !== "movie");
  const decisions = [...req.user.matchAll(/^\[(\d+)\] (.+?)( \(\d{4}\))?\. /gm)].map(([, number, title]) => ({
    movie: Number(number),
    ...Object.fromEntries(people.map((key) => [key, { reason: `${title} for ${key}`, fit: fitOf(title) }])),
  }));
  return { kind: "evaluator", reply: { decisions, feedback: "Try something funnier." } };
};

beforeEach(async () => {
  await Promise.all(Object.values(mongoose.connection.models).map((model) => model.deleteMany({})));
  jest.clearAllMocks();
  [me, dana, yossi, stranger] = await Promise.all(
    ["Me", "Dana", "Yossi", "Stranger"].map((name) => registerUser(`${name.toLowerCase()}@example.com`, name))
  );
  const movies = await Movie.create([
    { title: "Alien", year: 1979, genre: "Horror", runtime: 117, description: "In space." },
    { title: "Coco", year: 2017, genre: "Animation", runtime: 105, description: "Music." },
    { title: "Titanic", year: 1997, genre: "Romance", runtime: 194, description: "A ship." },
    { title: "Up", year: 2009, genre: "Animation", runtime: 96, description: "Balloons." },
    { title: "Shrek", year: 2001, genre: "Animation", runtime: 90, description: "An ogre." },
    { title: "Paddington", year: 2014, genre: "Comedy", runtime: 95, description: "A bear." },
    { title: "Clue", year: 1985, genre: "Comedy", runtime: 94, description: "A mansion." },
  ]);
  ids = Object.fromEntries(movies.map((movie) => [movie.title, String(movie._id)]));
  // Dana has seen Alien, Yossi has seen Coco. Notes are private too.
  await request(app).put(`/watch-history/${ids.Alien}`).set(...dana.auth).send({ rating: 1, note: "far too violent" });
  await request(app).put(`/watch-history/${ids.Coco}`).set(...yossi.auth).send({ rating: 5 });
  search.mockResolvedValue({ results: movies.map((movie) => ({ _id: String(movie._id) })) });

  prompts = [];
  fitOf = () => 4;
  route = (allowed) => allowed[0];
  turns = searchOnce;
  generate.mockImplementation(async (req: GenerateJsonRequest<unknown>) => {
    const { kind, reply } = answerJson(req);
    prompts.push({ kind, text: req.system + req.user });
    req.onExchange?.({ request: { model: "m", options: {}, messages: [], format: {} }, content: "", stats: STATS } as never);
    return req.validate(reply);
  });
  chat.mockImplementation(async ({ messages, onExchange }: { messages: ChatMessage[]; onExchange?: (exchange: unknown) => void }) => {
    const turnNumber = messages.filter((message) => message.role === "assistant").length;
    const toolCalls = turns[Math.min(turnNumber, turns.length - 1)];
    prompts.push({ kind: "tools agent", text: JSON.stringify(messages) });
    onExchange?.({ request: { model: "m", options: {}, messages, tools: [] }, content: "", toolCalls, stats: STATS });
    return { message: { role: "assistant", content: "Done." }, toolCalls };
  });
});

const plan = (approach: string, extra: Json = {}, user = me) =>
  request(app)
    .post("/movie-night")
    .set(...user.auth)
    .send({ approach, friendIds: [dana.id, yossi.id], request: "Something fun", maxMinutes: 120, ...extra });
const answer = (id: string, value: string, user = me) =>
  request(app).post(`/movie-night/runs/${id}/answer`).set(...user.auth).send({ answer: value });

/** The agents in the order they worked, without repeats in a row. */
const path = (steps: NightStep[]) => steps.map((step) => step.agent).filter((agent, i, all) => agent !== all[i - 1]);
const afterTaste = (steps: NightStep[]) => path(steps).filter((agent) => !agent.startsWith("taste"));

// ---------- the approaches ----------

describe("the team approaches", () => {
  it.each(TEAM)("%s: finds an unseen, short enough movie, and waits for the OK", async (approach) => {
    const res = await plan(approach);
    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ approach, status: "waiting_for_ok", people: ["Me", "Dana", "Yossi"], stopReason: "completed" });
    expect(["Up", "Shrek"]).toContain(res.body.choice.movie.title);
    expect(res.body.choice.reasons.map((reason: { name: string }) => reason.name)).toEqual(["Me", "Dana", "Yossi"]);
    expect(res.body.briefs).toHaveLength(3);
    expect(await Invite.countDocuments()).toBe(0);
  });

  it.each(TEAM)("%s: no history leaves a taste agent", async (approach) => {
    const { body } = await plan(approach);
    const tastePrompts = prompts.filter((prompt) => prompt.kind === "taste");
    expect(tastePrompts.some((prompt) => prompt.text.includes("far too violent"))).toBe(true);
    expect(tastePrompts.some((prompt) => prompt.text.includes("Alien"))).toBe(false);
    // The evaluator, the invite agent and the supervisor never read a title that somebody has seen.
    for (const { kind, text } of prompts.filter((prompt) => !["taste", "tools agent"].includes(prompt.kind))) {
      expect({ kind, leaks: /Alien|Coco|far too violent/.test(text) }).toEqual({ kind, leaks: false });
    }
    // The organizer doesn't get the histories either.
    const historySteps = body.steps.filter((step: NightStep) => step.name === "get_watch_history");
    expect(historySteps).toHaveLength(3);
    expect(JSON.stringify(historySteps)).not.toMatch(/Alien|Coco|violent/);
  });

  it("the chain has a fixed order", async () => {
    const { body } = await plan("sequential");
    expect(afterTaste(body.steps)).toEqual(["candidates", "code", "evaluator", "invite"]);
  });

  it.each(["supervisor-code", "supervisor-llm"])("%s: every agent returns to the supervisor", async (approach) => {
    const { body } = await plan(approach);
    expect(afterTaste(body.steps)).toEqual(["supervisor", "candidates", "supervisor", "evaluator", "supervisor", "invite"]);
  });

  it.each(["supervisor-code", "supervisor-llm"])("%s: the supervisor drops the seen movies, right before the evaluator", async (approach) => {
    const { body } = await plan(approach);
    const names = body.steps.map((step: NightStep) => step.name);
    const filter = body.steps[names.indexOf("filter_unseen")];
    expect(filter.agent).toBe("supervisor");
    expect(filter.output.picks.map((movie: { title: string }) => movie.title)).toEqual(["Titanic", "Up", "Shrek", "Paddington"]);
    expect(body.steps[filter.index].agent).toBe("evaluator");
  });

  it.each(["supervisor-code", "supervisor-llm"])("%s: searches again when everything was seen", async (approach) => {
    search.mockResolvedValue({ results: [{ _id: ids.Alien }] });
    const { body } = await plan(approach);
    expect(body).toMatchObject({ status: "no_match", stopReason: "round_limit" });
    expect(afterTaste(body.steps)).not.toContain("evaluator");
    expect(prompts.filter((prompt) => prompt.kind === "tools agent").at(-1)!.text).toContain("Nothing was left");
  });

  it("only the supervisor with a model costs model calls", async () => {
    const callsOf = (body: { usage: { agents: { agent: string; llmCalls: number }[] } }) =>
      body.usage.agents.find((agent) => agent.agent === "supervisor")!.llmCalls;
    expect(callsOf((await plan("supervisor-code")).body)).toBe(0);
    expect(callsOf((await plan("supervisor-llm")).body)).toBe(3);
  });
});

describe("when the evaluator rejects the picks", () => {
  // Everything unseen fails, except Clue: the first four picks don't include it.
  beforeEach(() => {
    fitOf = (title) => (title === "Clue" ? 4 : 2);
  });

  it("the chain can't go back", async () => {
    const { body } = await plan("sequential");
    expect(body).toMatchObject({ status: "no_match", choice: null, invite: null });
    expect(await answer(body.id, "yes").then((res) => res.status)).toBe(409);
  });

  it.each(["supervisor-code", "supervisor-llm"])("%s goes back with the feedback, and finds another movie", async (approach) => {
    const { body } = await plan(approach);
    expect(body.choice.movie.title).toBe("Clue");
    expect(afterTaste(body.steps).filter((agent) => agent === "candidates")).toHaveLength(2);
    const candidatePrompts = prompts.filter((prompt) => prompt.kind === "tools agent");
    expect(candidatePrompts[0].text).not.toContain("Try something funnier.");
    expect(candidatePrompts.at(-1)!.text).toContain("Try something funnier.");
    expect(candidatePrompts.at(-1)!.text).toContain("Too long");
  });

  it.each(["supervisor-code", "supervisor-llm"])("%s stops at the round limit", async (approach) => {
    fitOf = () => 1;
    const { body } = await plan(approach);
    expect(body).toMatchObject({ status: "no_match", stopReason: "round_limit" });
    expect(body.steps.filter((step: NightStep) => step.name === "route")).toHaveLength(config.nightMaxRounds);
  });

  it("one unhappy person is enough to reject a movie", async () => {
    generate.mockImplementation(async (req: GenerateJsonRequest<unknown>) => {
      const { reply } = answerJson(req);
      if (Array.isArray(reply.decisions)) for (const d of reply.decisions) Object.assign(d, { p1: { reason: "x", fit: 5 }, p2: { reason: "x", fit: 2 } });
      return req.validate(reply);
    });
    expect((await plan("sequential")).body.status).toBe("no_match");
  });
});

describe("supervisor with a model", () => {
  it("can choose to search again, but only among the allowed moves", async () => {
    const offered: string[][] = [];
    route = (allowed) => {
      offered.push(allowed);
      // The first time there are picks, it asks for others.
      return offered.length === 2 ? "candidates" : allowed[0];
    };
    const { body } = await plan("supervisor-llm");
    expect(body.status).toBe("waiting_for_ok");
    expect(offered).toEqual([["candidates"], ["evaluator", "candidates"], ["evaluator", "candidates"], ["invite", "candidates"]]);
  });

  it("new picks after a pass are judged again before an invite", async () => {
    let passes = 0;
    route = (allowed) => (allowed[0] === "invite" && passes++ === 0 ? "candidates" : allowed[0]);
    const { body } = await plan("supervisor-llm");
    expect(afterTaste(body.steps).filter((agent) => agent !== "supervisor")).toEqual(["candidates", "evaluator", "candidates", "evaluator", "invite"]);
  });

  it("a move that isn't allowed is an error, never followed", async () => {
    route = () => "invite";
    expect((await plan("supervisor-llm")).status).toBe(502);
  });
});

describe("one agent", () => {
  const invite = (movie: string) => call("send_invite", { movie, reasons: { Me: "Fun", Dana: "Calm" }, message: "Come over!" });
  const goodRun = [
    [call("get_watch_history", { person: "Me" })],
    [call("get_watch_history", { person: "Dana" })],
    [call("get_watch_history", { person: "Yossi" })],
    [call("search_movies", { query: "fun" })],
    [invite("Up")],
  ];

  it("does it all in one context, and also waits for the OK", async () => {
    turns = goodRun;
    const { body } = await plan("single");
    expect(body).toMatchObject({ status: "waiting_for_ok", invite: "Come over!" });
    expect(body.choice.reasons).toEqual([
      { name: "Me", reason: "Fun", fit: null },
      { name: "Dana", reason: "Calm", fit: null },
      { name: "Yossi", reason: "The agent gave no reason.", fit: null },
    ]);
    // The problem the lecture shows: both histories are in the same prompt.
    expect(prompts.at(-1)!.text).toMatch(/Alien.*Coco/s);
    expect(await Invite.countDocuments()).toBe(0);
    expect((await answer(body.id, "yes")).body.status).toBe("sent");
  });

  it("send_invite refuses a seen, too long or unknown movie", async () => {
    turns = [goodRun[3], [invite("Alien")], [invite("Titanic")], [invite("Heat")], [invite("Up")]];
    const { body } = await plan("single");
    const errors = body.steps.filter((step: NightStep) => step.error).map((step: NightStep) => step.error);
    expect(errors).toEqual([
      expect.stringMatching(/Somebody in the group has seen Alien/),
      expect.stringMatching(/Titanic is 194 minutes/),
      expect.stringMatching(/"Heat" is not one of the movies you found/),
    ]);
    expect(body.choice.movie.title).toBe("Up");
  });

  it("can use up its steps without a movie", async () => {
    let query = 0;
    chat.mockImplementation(async () => ({ message: { role: "assistant", content: "" }, toolCalls: [call("search_movies", { query: `try ${query++}` })] }));
    const { body } = await plan("single");
    expect(body).toMatchObject({ status: "no_match", stopReason: "step_limit" });
    expect(chat).toHaveBeenCalledTimes(config.nightAgentSteps);
  });
});

// ---------- the user's OK ----------

describe("the answer", () => {
  it("yes sends exactly the text that was approved, to the friends only", async () => {
    const { body: waiting } = await plan("supervisor-code");
    const res = await answer(waiting.id, "yes");
    expect(res.body).toMatchObject({ id: waiting.id, status: "sent", invite: waiting.invite });
    expect(prompts.filter((prompt) => prompt.kind === "invite")).toHaveLength(1);
    expect(res.body.steps.at(-1)).toMatchObject({ agent: "invite", name: "send_invite", decidedBy: "user" });

    const invitesOf = async (user: User) => (await request(app).get("/movie-night/invites").set(...user.auth)).body;
    expect(await invitesOf(dana)).toEqual([
      expect.objectContaining({ sentByMe: false, from: "Me", to: ["Dana", "Yossi"], message: waiting.invite, movie: expect.objectContaining({ title: waiting.choice.movie.title }) }),
    ]);
    expect(await invitesOf(me)).toEqual([expect.objectContaining({ sentByMe: true })]);
    expect(await invitesOf(stranger)).toEqual([]);
  });

  it("no sends nothing", async () => {
    const { body } = await plan("supervisor-code");
    expect((await answer(body.id, "no")).body.status).toBe("declined");
    expect(await Invite.countDocuments()).toBe(0);
    expect((await answer(body.id, "yes")).status).toBe(409);
    expect(await Invite.countDocuments()).toBe(0);
  });

  it("two clicks send one invite", async () => {
    const { body } = await plan("supervisor-code");
    const results = await Promise.all([answer(body.id, "yes"), answer(body.id, "yes")]);
    expect(results.map((res) => res.status).sort()).toEqual([200, 409]);
    expect(await Invite.countDocuments()).toBe(1);
  });

  it("only the organizer can answer, and only yes or no", async () => {
    const { body } = await plan("supervisor-code");
    expect((await answer(body.id, "yes", dana)).status).toBe(404);
    expect((await answer("nonsense", "yes")).status).toBe(404);
    expect((await answer(body.id, "sure")).status).toBe(400);
    expect(await Invite.countDocuments()).toBe(0);
  });

  it("leaves no checkpoints behind when the run is over", async () => {
    const { body } = await plan("supervisor-code");
    const checkpoints = mongoose.connection.collection("nightcheckpoints");
    expect(await checkpoints.countDocuments({ thread_id: body.id })).toBeGreaterThan(0);
    await answer(body.id, "yes");
    expect(await checkpoints.countDocuments({ thread_id: body.id })).toBe(0);
  });
});

// ---------- the API ----------

describe("the API", () => {
  it("checks the input", async () => {
    for (const bad of [
      { approach: "magic" },
      { friendIds: [] },
      { friendIds: [me.id] },
      { friendIds: ["nonsense"] },
      { friendIds: [String(new mongoose.Types.ObjectId())] },
      { friendIds: "x" },
      { maxMinutes: "120" },
      { maxMinutes: 5 },
      { request: 7 },
    ]) {
      expect({ bad, status: (await plan("sequential", bad)).status }).toEqual({ bad, status: 400 });
    }
    expect(generate).not.toHaveBeenCalled();
  });

  it("needs a login for everything but the description", async () => {
    expect((await request(app).get("/movie-night")).body.approaches.map((a: { id: string }) => a.id)).toEqual(["single", ...TEAM]);
    for (const url of ["/movie-night/people?q=a", "/movie-night/invites", "/movie-night/runs"]) expect((await request(app).get(url)).status).toBe(401);
    expect((await request(app).post("/movie-night").send({})).status).toBe(401);
  });

  it("finds people by their public name, without emails or myself", async () => {
    const find = async (q: string) => (await request(app).get("/movie-night/people").query({ q }).set(...me.auth)).body;
    expect(await find("DAN")).toEqual([{ id: dana.id, name: "Dana" }]);
    expect(await find("me")).toEqual([]);
    expect(await find("")).toEqual([]);
    expect(await find(".*")).toEqual([]);
  });

  it("tells people with the same name apart", async () => {
    const other = await registerUser("dana2@example.com", "Dana");
    const { body } = await plan("sequential", { friendIds: [dana.id, other.id] });
    expect(body.people).toEqual(["Me", "Dana", "Dana (2)"]);
  });

  it("saves the run for its owner only", async () => {
    const { body } = await plan("sequential");
    const get = (user: User) => request(app).get(`/movie-night/runs/${body.id}`).set(...user.auth);
    expect((await get(me)).body.steps).toHaveLength(body.steps.length);
    expect((await get(dana)).status).toBe(404);
    expect((await request(app).get("/movie-night/runs").set(...me.auth)).body[0]).toMatchObject({ id: body.id, status: "waiting_for_ok" });
  });

  it("answers 503 when Ollama is down, and can be tried again", async () => {
    generate.mockRejectedValueOnce(new LlmUnavailableError("down"));
    expect((await plan("supervisor-code")).status).toBe(503);
    expect((await plan("supervisor-code")).status).toBe(200);
  });

  it("no wish and no limit are fine", async () => {
    const { body } = await plan("sequential", { request: "", maxMinutes: null });
    expect(body.status).toBe("waiting_for_ok");
  });
});
