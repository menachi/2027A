import type { Request, Response } from "express";
import User from "../models/user.model";
import { hashPassword, comparePassword } from "../utils/password";
import { issueTokens, verifyRefreshToken, type TokenPayload } from "../utils/tokens";

const MIN_PASSWORD_LENGTH = 6;

// Uses the given displayName, or falls back to the part of the email before "@".
const resolveDisplayName = (displayName: unknown, email: unknown): string | undefined => {
  if (typeof displayName === "string" && displayName.trim()) return displayName.trim();
  if (typeof email === "string") return email.trim().split("@")[0] || undefined;
  return undefined;
};

const invalidCredentials = (res: Response) =>
  res.status(401).json({ error: "Invalid email or password" });

const invalidRefreshToken = (res: Response) =>
  res.status(401).json({ error: "Invalid refresh token" });

// Returns the token payload, or null if the token is missing/invalid/expired.
const decodeRefreshToken = (token: unknown): TokenPayload | null => {
  if (typeof token !== "string" || !token) return null;
  try {
    return verifyRefreshToken(token);
  } catch {
    return null;
  }
};

export const register = async (req: Request, res: Response) => {
  const { email, password, displayName } = req.body || {};
  // Length is checked here (not in the schema) because the model only ever sees the hash.
  if (typeof password !== "string" || password.length < MIN_PASSWORD_LENGTH) {
    return res
      .status(400)
      .json({ error: `password must be at least ${MIN_PASSWORD_LENGTH} characters` });
  }
  // Duplicate email -> Mongo error 11000 -> 409 in the central error handler.
  const user = await User.create({
    email,
    displayName: resolveDisplayName(displayName, email),
    password: await hashPassword(password),
  });
  const tokens = await issueTokens(user);
  res.status(201).json({ user, ...tokens });
};

export const login = async (req: Request, res: Response) => {
  const { email, password } = req.body || {};
  if (typeof email !== "string" || typeof password !== "string") {
    return res.status(400).json({ error: "email and password are required" });
  }
  const user = await User.findOne({ email: email.trim().toLowerCase() }).select(
    "+password +refreshTokens"
  );
  if (!user || !(await comparePassword(password, user.password))) {
    return invalidCredentials(res);
  }
  const tokens = await issueTokens(user);
  res.json({ user, ...tokens });
};

export const refresh = async (req: Request, res: Response) => {
  const { refreshToken } = req.body || {};
  const payload = decodeRefreshToken(refreshToken);
  if (!payload) return invalidRefreshToken(res);

  const user = await User.findById(payload.sub).select("+refreshTokens");
  if (!user) return invalidRefreshToken(res);

  if (!user.refreshTokens.includes(refreshToken)) {
    // A validly signed token that is no longer stored was already used (or logged out):
    // treat it as theft and revoke every session for this user.
    user.refreshTokens = [];
    await user.save();
    return invalidRefreshToken(res);
  }

  // Rotate: the old token is consumed and a new pair is issued.
  user.refreshTokens = user.refreshTokens.filter((t) => t !== refreshToken);
  const tokens = await issueTokens(user);
  res.json(tokens);
};

export const logout = async (req: Request, res: Response) => {
  const { refreshToken } = req.body || {};
  const payload = decodeRefreshToken(refreshToken);
  if (!payload) return invalidRefreshToken(res);

  await User.updateOne({ _id: payload.sub }, { $pull: { refreshTokens: refreshToken } });
  res.status(204).send();
};

// Mounted behind requireAuth, so req.user is always set here.
export const me = async (req: Request, res: Response) => {
  const user = await User.findById(req.user!.id);
  if (!user) return res.status(404).json({ error: "User not found" });
  res.json(user);
};
