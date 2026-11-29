import {
  signAccessToken,
  signRefreshToken,
  verifyAccessToken,
  verifyRefreshToken,
} from "../../src/utils/tokens";

const USER_ID = "64b7f0c2a1b2c3d4e5f60718";

describe("tokens", () => {
  it("access tokens carry the user id and verify with the access secret only", () => {
    const token = signAccessToken(USER_ID);
    expect(verifyAccessToken(token).sub).toBe(USER_ID);
    expect(() => verifyRefreshToken(token)).toThrow();
  });

  it("refresh tokens carry the user id and verify with the refresh secret only", () => {
    const token = signRefreshToken(USER_ID);
    expect(verifyRefreshToken(token).sub).toBe(USER_ID);
    expect(() => verifyAccessToken(token)).toThrow();
  });

  it("refresh tokens are unique even when issued in the same second", () => {
    const a = signRefreshToken(USER_ID);
    const b = signRefreshToken(USER_ID);
    expect(a).not.toBe(b);
    expect(verifyRefreshToken(a).jti).not.toBe(verifyRefreshToken(b).jti);
  });

  it("access tokens expire", () => {
    const { iat, exp } = verifyAccessToken(signAccessToken(USER_ID));
    expect(exp).toBeGreaterThan(iat!);
  });
});
