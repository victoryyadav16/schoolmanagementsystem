import { describe, expect, it } from "vitest";
import { createSecureToken, hashToken } from "@/lib/auth/tokens";

describe("security tokens", () => {
  it("creates distinct high-entropy tokens", () => {
    expect(createSecureToken()).not.toBe(createSecureToken());
  });

  it("uses deterministic SHA-256 hashes", () => {
    expect(hashToken("token")).toBe(hashToken("token"));
    expect(hashToken("token")).not.toBe("token");
  });
});
