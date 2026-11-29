import type { Request, Response } from "express";
import jwt from "jsonwebtoken";
import config from "../../src/config";
import { requireAuth } from "../../src/middleware/auth.middleware";
import { signAccessToken, signRefreshToken } from "../../src/utils/tokens";

const USER_ID = "64b7f0c2a1b2c3d4e5f60718";

const mockRes = () => {
  const res = {} as Response;
  res.status = jest.fn().mockReturnValue(res);
  res.json = jest.fn().mockReturnValue(res);
  return res;
};

const run = (authorization: string | undefined) => {
  const req = { headers: authorization === undefined ? {} : { authorization } } as Request;
  const res = mockRes();
  const next = jest.fn();
  requireAuth(req, res, next);
  return { req, res, next };
};

const expectRejected = ({ res, next }: ReturnType<typeof run>) => {
  expect(res.status).toHaveBeenCalledWith(401);
  expect(next).not.toHaveBeenCalled();
};
describe("requireAuth", () => {
  it("calls next and sets req.user for a valid token", () => {
    const { req, res, next } = run(`Bearer ${signAccessToken(USER_ID)}`);
    expect(next).toHaveBeenCalledWith();
    expect(res.status).not.toHaveBeenCalled();
    expect(req.user).toEqual({ id: USER_ID });
  });

  it("rejects a missing header", () => {
    expectRejected(run(undefined));
  });

  it("rejects a non-Bearer scheme", () => {
    expectRejected(run(`Basic ${signAccessToken(USER_ID)}`));
  });

  it("rejects 'Bearer' with no token", () => {
    expectRejected(run("Bearer"));
  });

  it("rejects a token with a bad signature", () => {
    const forged = jwt.sign({ sub: USER_ID }, "some-other-secret");
    expectRejected(run(`Bearer ${forged}`));
  });

  it("rejects an expired token", () => {
    const expired = jwt.sign({ sub: USER_ID }, config.accessSecret, { expiresIn: -1 });
    expectRejected(run(`Bearer ${expired}`));
  });

  it("rejects a refresh token", () => {
    expectRejected(run(`Bearer ${signRefreshToken(USER_ID)}`));
  });
});
