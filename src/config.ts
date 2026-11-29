import type { SignOptions } from "jsonwebtoken";

const isProduction = process.env.NODE_ENV === "production";

const secret = (name: string, devDefault: string): string => {
  const value = process.env[name];
  if (value) return value;
  if (isProduction) throw new Error(`Missing required environment variable ${name}`);
  return devDefault;
};

type ExpiresIn = NonNullable<SignOptions["expiresIn"]>;

const config = {
  accessSecret: secret("JWT_ACCESS_SECRET", "dev-access-secret-change-me"),
  refreshSecret: secret("JWT_REFRESH_SECRET", "dev-refresh-secret-change-me"),
  // Values like "15m" / "7d" (parsed by the `ms` package inside jsonwebtoken).
  accessExpiresIn: (process.env.JWT_ACCESS_EXPIRES_IN || "15m") as ExpiresIn,
  refreshExpiresIn: (process.env.JWT_REFRESH_EXPIRES_IN || "7d") as ExpiresIn,
};

export default config;
