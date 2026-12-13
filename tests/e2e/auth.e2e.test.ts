import request from "supertest";
import app from "../../src/app";
import User from "../../src/models/user.model";
import { connectTestDb, disconnectTestDb } from "./db";

const EMAIL = "alice@example.com";
const PASSWORD = "secret123";

type Body = Record<string, unknown>;

const register = (body: Body = { email: EMAIL, password: PASSWORD }) =>
  request(app).post("/auth/register").send(body);
const login = (body: Body = { email: EMAIL, password: PASSWORD }) =>
  request(app).post("/auth/login").send(body);
const refresh = (refreshToken: string) =>
  request(app).post("/auth/refresh").send({ refreshToken });
beforeAll(async () => {
  await connectTestDb();
});

beforeEach(async () => {
  await User.deleteMany({});
});

afterAll(async () => {
  await disconnectTestDb();
});

describe("POST /auth/register", () => {
  it("creates a user and returns tokens without leaking secrets", async () => {
    const res = await register();
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe(EMAIL);
    expect(res.body.user._id).toBeDefined();
    expect(res.body.user.password).toBeUndefined();
    expect(res.body.user.refreshTokens).toBeUndefined();
    expect(typeof res.body.accessToken).toBe("string");
    expect(typeof res.body.refreshToken).toBe("string");
  });

  it("defaults displayName to the part of the email before @, or uses the given one", async () => {
    expect((await register()).body.user.displayName).toBe("alice");
    const res = await register({ email: "bob@example.com", password: PASSWORD, displayName: " Bob " });
    expect(res.body.user.displayName).toBe("Bob");
  });

  it("stores a bcrypt hash, not the plain password", async () => {
    await register();
    const user = await User.findOne({ email: EMAIL }).select("+password");
    expect(user!.password).not.toBe(PASSWORD);
    expect(user!.password).toMatch(/^\$2[aby]\$/);
  });

  it("normalizes email to lowercase", async () => {
    const res = await register({ email: "  Alice@Example.COM ", password: PASSWORD });
    expect(res.status).toBe(201);
    expect(res.body.user.email).toBe(EMAIL);
  });

  it("returns 409 for a duplicate email", async () => {
    await register();
    const res = await register({ email: EMAIL.toUpperCase(), password: PASSWORD });
    expect(res.status).toBe(409);
  });

  it("returns 400 for an invalid email", async () => {
    const res = await register({ email: "not-an-email", password: PASSWORD });
    expect(res.status).toBe(400);
  });

  it("returns 400 for a missing email", async () => {
    const res = await register({ password: PASSWORD });
    expect(res.status).toBe(400);
  });

  it("returns 400 for a short or missing password", async () => {
    expect((await register({ email: EMAIL, password: "123" })).status).toBe(400);
    expect((await register({ email: EMAIL })).status).toBe(400);
  });
});

describe("POST /auth/login", () => {
  beforeEach(async () => {
    await register();
  });

  it("returns the user and tokens for valid credentials", async () => {
    const res = await login();
    expect(res.status).toBe(200);
    expect(res.body.user.email).toBe(EMAIL);
    expect(res.body.accessToken).toBeDefined();
    expect(res.body.refreshToken).toBeDefined();
  });

  it("matches the email case-insensitively", async () => {
    const res = await login({ email: "ALICE@example.com", password: PASSWORD });
    expect(res.status).toBe(200);
  });

  it("returns 401 for a wrong password", async () => {
    const res = await login({ email: EMAIL, password: "wrong-password" });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("Invalid email or password");
  });

  it("returns 401 with the same message for an unknown email", async () => {
    const res = await login({ email: "bob@example.com", password: PASSWORD });
    expect(res.status).toBe(401);
    expect(res.body.error).toBe("Invalid email or password");
  });

  it("returns 400 when fields are missing", async () => {
    const res = await login({ email: EMAIL });
    expect(res.status).toBe(400);
  });
});

describe("GET /auth/me", () => {
  it("returns the current user with a valid access token", async () => {
    const { body } = await register();
    const res = await request(app)
      .get("/auth/me")
      .set("Authorization", `Bearer ${body.accessToken}`);
    expect(res.status).toBe(200);
    expect(res.body.email).toBe(EMAIL);
  });

  it("returns 401 without a token", async () => {
    expect((await request(app).get("/auth/me")).status).toBe(401);
  });

  it("returns 401 with a garbage token", async () => {
    const res = await request(app).get("/auth/me").set("Authorization", "Bearer garbage");
    expect(res.status).toBe(401);
  });

  it("rejects a refresh token used as an access token", async () => {
    const { body } = await register();
    const res = await request(app)
      .get("/auth/me")
      .set("Authorization", `Bearer ${body.refreshToken}`);
    expect(res.status).toBe(401);
  });
});

describe("POST /auth/refresh", () => {
  it("rotates the refresh token and issues a working access token", async () => {
    const { body: first } = await register();

    const res = await refresh(first.refreshToken);
    expect(res.status).toBe(200);
    expect(res.body.refreshToken).not.toBe(first.refreshToken);

    const me = await request(app)
      .get("/auth/me")
      .set("Authorization", `Bearer ${res.body.accessToken}`);
    expect(me.status).toBe(200);
  });

  it("rejects reuse of a rotated token and revokes all of the user's sessions", async () => {
    const { body: first } = await register();
    const { body: second } = await refresh(first.refreshToken);

    // Old token reused -> theft assumed.
    expect((await refresh(first.refreshToken)).status).toBe(401);
    // Even the newest legitimate token is now revoked.
    expect((await refresh(second.refreshToken)).status).toBe(401);

    const user = await User.findOne({ email: EMAIL }).select("+refreshTokens");
    expect(user!.refreshTokens).toHaveLength(0);
  });

  it("keeps other sessions working on a normal rotation", async () => {
    const { body: sessionA } = await register();
    const { body: sessionB } = await login();

    expect((await refresh(sessionA.refreshToken)).status).toBe(200);
    expect((await refresh(sessionB.refreshToken)).status).toBe(200);
  });

  it("returns 401 for a missing or invalid token", async () => {
    expect((await request(app).post("/auth/refresh").send({})).status).toBe(401);
    expect((await refresh("garbage")).status).toBe(401);
  });

  it("returns 401 for an access token sent as a refresh token", async () => {
    const { body } = await register();
    expect((await refresh(body.accessToken)).status).toBe(401);
  });
});

describe("POST /auth/logout", () => {
  it("revokes the refresh token", async () => {
    const { body } = await register();

    const res = await request(app)
      .post("/auth/logout")
      .send({ refreshToken: body.refreshToken });
    expect(res.status).toBe(204);

    expect((await refresh(body.refreshToken)).status).toBe(401);
  });

  it("only logs out the given session", async () => {
    const { body: sessionA } = await register();
    const { body: sessionB } = await login();

    await request(app).post("/auth/logout").send({ refreshToken: sessionA.refreshToken });

    expect((await refresh(sessionB.refreshToken)).status).toBe(200);
  });

  it("returns 401 for an invalid token", async () => {
    const res = await request(app).post("/auth/logout").send({ refreshToken: "garbage" });
    expect(res.status).toBe(401);
  });
});
