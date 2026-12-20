import request from "supertest";
import type { Types } from "mongoose";
import app from "../../src/app";
import Movie, { type IMovie } from "../../src/models/movie.model";
import User from "../../src/models/user.model";
import { connectTestDb, disconnectTestDb } from "./db";

// Embedding runs fire-and-forget after create/update; it needs Ollama, so it is mocked here.
jest.mock("../../src/services/movieEmbedding.service", () => ({ syncMovieEmbedding: jest.fn() }));

const NONEXISTENT_ID = "64b7f0c2a1b2c3d4e5f60718";

let auth: [string, string]; // ["Authorization", "Bearer <token>"]
beforeAll(async () => {
  await connectTestDb();
  await User.deleteMany({});
  const res = await request(app)
    .post("/auth/register")
    .send({ email: "movies-e2e@example.com", password: "secret123" });
  auth = ["Authorization", `Bearer ${res.body.accessToken}`];
});

beforeEach(async () => {
  await Movie.deleteMany({});
});

afterAll(async () => {
  await disconnectTestDb();
});

describe("GET /", () => {
  it("returns the hello text", async () => {
    const res = await request(app).get("/");
    expect(res.status).toBe(200);
    expect(res.text).toMatch(/Hello, World!/);
  });
});

describe("Movies CRUD flow", () => {
  it("creates, reads, updates and deletes a movie", async () => {
    // Create
    const createRes = await request(app).post("/movies").set(...auth).send({
      title: "  Inception  ",
      year: 2010,
      director: "Christopher Nolan",
      genre: "Sci-Fi",
    });
    expect(createRes.status).toBe(201);
    expect(createRes.body._id).toBeDefined();
    expect(createRes.body.createdAt).toBeDefined();
    expect(createRes.body.title).toBe("Inception"); // trimmed by schema
    const id = createRes.body._id;

    // List
    const listRes = await request(app).get("/movies");
    expect(listRes.status).toBe(200);
    expect(listRes.body).toHaveLength(1);
    expect(listRes.body[0]._id).toBe(id);

    // Get by id
    const getRes = await request(app).get(`/movies/${id}`);
    expect(getRes.status).toBe(200);
    expect(getRes.body.title).toBe("Inception");

    // Update (full replacement: omitted fields are removed)
    const putRes = await request(app)
      .put(`/movies/${id}`)
      .set(...auth)
      .send({ title: "Inception (Director's Cut)", year: 2011 });
    expect(putRes.status).toBe(200);
    expect(putRes.body.title).toBe("Inception (Director's Cut)");
    expect(putRes.body.year).toBe(2011);
    expect(putRes.body.director).toBeUndefined();
    expect(putRes.body.genre).toBeUndefined();
    expect(putRes.body.createdAt).toBe(createRes.body.createdAt);

    // Delete
    const delRes = await request(app).delete(`/movies/${id}`).set(...auth);
    expect(delRes.status).toBe(204);

    const afterDel = await request(app).get(`/movies/${id}`);
    expect(afterDel.status).toBe(404);
  });
});

describe("Plot", () => {
  it("stores and returns a plot, and PUT without it removes it", async () => {
    const plot = "Dom Cobb steals secrets from dreams.\n\nHe is offered one last job.";
    const created = await request(app)
      .post("/movies")
      .set(...auth)
      .send({ title: "Inception", description: "Dream heist.", plot: `  ${plot}  ` });
    expect(created.status).toBe(201);
    expect(created.body.plot).toBe(plot); // trimmed, paragraphs kept

    const fetched = await request(app).get(`/movies/${created.body._id}`);
    expect(fetched.body.plot).toBe(plot);

    const put = await request(app)
      .put(`/movies/${created.body._id}`)
      .set(...auth)
      .send({ title: "Inception" });
    expect(put.body.plot).toBeUndefined();
  });

  it("rejects a plot longer than 10000 characters", async () => {
    const res = await request(app)
      .post("/movies")
      .set(...auth)
      .send({ title: "Long", plot: "x".repeat(10001) });
    expect(res.status).toBe(400);
  });
});

describe("Cast", () => {
  const cast = [
    { actor: "Leonardo DiCaprio", role: "Dom Cobb" },
    { actor: " Elliot Page ", role: "Ariadne" },
  ];

  it("stores the cast in order (trimmed) and returns it", async () => {
    const created = await request(app).post("/movies").set(...auth).send({ title: "Inception", cast });
    expect(created.status).toBe(201);
    expect(created.body.cast).toEqual([
      { actor: "Leonardo DiCaprio", role: "Dom Cobb" },
      { actor: "Elliot Page", role: "Ariadne" },
    ]);
  });

  it("omits cast on movies without one", async () => {
    const created = await request(app).post("/movies").set(...auth).send({ title: "No cast" });
    expect(created.body.cast).toBeUndefined();
  });

  it("rejects a cast member without an actor (400)", async () => {
    const res = await request(app).post("/movies").set(...auth).send({ title: "X", cast: [{ role: "Nobody" }] });
    expect(res.status).toBe(400);
  });

  it("rejects a cast of the wrong type on update with 400, not 500", async () => {
    const movie = await Movie.create({ title: "Heat" });
    const res = await request(app)
      .put(`/movies/${movie._id}`)
      .set(...auth)
      .send({ title: "Heat", cast: "Al Pacino" });
    expect(res.status).toBe(400);
  });
});

describe("Validation", () => {
  it("POST without title returns 400", async () => {
    const res = await request(app).post("/movies").set(...auth).send({ year: 2000 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/title/);
  });

  it("PUT without title returns 400", async () => {
    const movie = await Movie.create({ title: "Heat" });
    const res = await request(app).put(`/movies/${movie._id}`).set(...auth).send({ year: 1995 });
    expect(res.status).toBe(400);
    expect(res.body.error).toMatch(/title/);
  });
});

describe("Filtering by year", () => {
  beforeEach(async () => {
    await Movie.create([
      { title: "Inception", year: 2010 },
      { title: "Toy Story 3", year: 2010 },
      { title: "Heat", year: 1995 },
    ]);
  });

  it("returns only movies from the given year", async () => {
    const res = await request(app).get("/movies?year=2010");
    expect(res.status).toBe(200);
    expect(res.body).toHaveLength(2);
    expect(res.body.every((m: IMovie) => m.year === 2010)).toBe(true);
  });

  it("returns 400 for a non-numeric year", async () => {
    const res = await request(app).get("/movies?year=abc");
    expect(res.status).toBe(400);
  });
});

describe("Ids", () => {
  it.each([
    ["get", "/movies/not-an-id"],
    ["put", "/movies/not-an-id"],
    ["delete", "/movies/not-an-id"],
  ] as const)("%s with an invalid ObjectId returns 404", async (method, url) => {
    const res = await request(app)[method](url).set(...auth).send({ title: "X" });
    expect(res.status).toBe(404);
  });

  it.each([["get"], ["put"], ["delete"]] as const)(
    "%s with a valid but nonexistent id returns 404",
    async (method) => {
      const res = await request(app)[method](`/movies/${NONEXISTENT_ID}`).set(...auth).send({ title: "X" });
      expect(res.status).toBe(404);
    }
  );
});

describe("Authorization on movie routes", () => {
  let movieId: Types.ObjectId;
  beforeEach(async () => {
    movieId = (await Movie.create({ title: "Heat" }))._id;
  });

  it("POST without a token returns 401", async () => {
    const res = await request(app).post("/movies").send({ title: "X" });
    expect(res.status).toBe(401);
    expect(await Movie.countDocuments()).toBe(1);
  });

  it("PUT without a token returns 401", async () => {
    const res = await request(app).put(`/movies/${movieId}`).send({ title: "X" });
    expect(res.status).toBe(401);
    expect((await Movie.findById(movieId))!.title).toBe("Heat");
  });

  it("DELETE without a token returns 401", async () => {
    const res = await request(app).delete(`/movies/${movieId}`);
    expect(res.status).toBe(401);
    expect(await Movie.findById(movieId)).not.toBeNull();
  });

  it("POST with an invalid token returns 401", async () => {
    const res = await request(app)
      .post("/movies")
      .set("Authorization", "Bearer not.a.jwt")
      .send({ title: "X" });
    expect(res.status).toBe(401);
  });

  it("GET routes stay public", async () => {
    expect((await request(app).get("/movies")).status).toBe(200);
    expect((await request(app).get(`/movies/${movieId}`)).status).toBe(200);
  });
});
