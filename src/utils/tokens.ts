import crypto from "crypto";
import jwt, { type JwtPayload } from "jsonwebtoken";
import type { Types } from "mongoose";
import config from "../config";
import type { UserDocument } from "../models/user.model";

export type TokenPayload = JwtPayload & { sub: string };

export interface TokenPair {
  accessToken: string;
  refreshToken: string;
}

type UserId = string | Types.ObjectId;

export const signAccessToken = (userId: UserId): string =>
  jwt.sign({ sub: String(userId) }, config.accessSecret, {
    expiresIn: config.accessExpiresIn,
  });

// jti makes every refresh token unique, even two issued in the same second.
export const signRefreshToken = (userId: UserId): string =>
  jwt.sign({ sub: String(userId), jti: crypto.randomUUID() }, config.refreshSecret, {
    expiresIn: config.refreshExpiresIn,
  });

// We only ever sign object payloads with a `sub`, so a verified token always has that shape.
export const verifyAccessToken = (token: string): TokenPayload =>
  jwt.verify(token, config.accessSecret) as TokenPayload;

export const verifyRefreshToken = (token: string): TokenPayload =>
  jwt.verify(token, config.refreshSecret) as TokenPayload;

// Signs a new token pair and records the refresh token on the user.
// `user` must have been loaded with "+refreshTokens".
export const issueTokens = async (user: UserDocument): Promise<TokenPair> => {
  const accessToken = signAccessToken(user._id);
  const refreshToken = signRefreshToken(user._id);
  user.refreshTokens.push(refreshToken);
  await user.save();
  return { accessToken, refreshToken };
};
