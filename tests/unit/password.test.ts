import { hashPassword, comparePassword } from "../../src/utils/password";

describe("password utils", () => {
  it("hashPassword returns a bcrypt hash, not the plain text", async () => {
    const hash = await hashPassword("secret123");
    expect(hash).not.toBe("secret123");
    expect(hash).toMatch(/^\$2[aby]\$10\$/);
  });

  it("hashing the same password twice gives different hashes (salted)", async () => {
    const [a, b] = await Promise.all([hashPassword("secret123"), hashPassword("secret123")]);
    expect(a).not.toBe(b);
  });

  it("comparePassword is true for the right password and false otherwise", async () => {
    const hash = await hashPassword("secret123");
    expect(await comparePassword("secret123", hash)).toBe(true);
    expect(await comparePassword("wrong", hash)).toBe(false);
  });
});
