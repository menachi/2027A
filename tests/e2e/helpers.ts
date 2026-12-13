import request from "supertest";
import app from "../../src/app";

// Registers a user and returns its id plus an ["Authorization", "Bearer …"] header pair.
export const registerUser = async (email: string, displayName?: string) => {
  const res = await request(app)
    .post("/auth/register")
    .send({ email, password: "secret123", displayName });
  if (res.status !== 201) throw new Error(`register failed: ${res.status} ${res.text}`);
  return {
    id: res.body.user._id as string,
    auth: ["Authorization", `Bearer ${res.body.accessToken}`] as [string, string],
  };
};
