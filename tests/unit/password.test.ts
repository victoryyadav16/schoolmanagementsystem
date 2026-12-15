import { describe, expect, it } from "vitest";
import {
  hashPassword,
  verifyPassword,
} from "@/lib/auth/password";

describe("password hashing", () => {
  it("hashes and verifies a password with Argon2id", async () => {
    const hash = await hashPassword("Secure-Test!Pass123");

    expect(hash).not.toBe("Secure-Test!Pass123");
    await expect(
      verifyPassword(hash, "Secure-Test!Pass123")
    ).resolves.toBe(true);
    await expect(
      verifyPassword(hash, "Incorrect!Pass123")
    ).resolves.toBe(false);
  });
});
