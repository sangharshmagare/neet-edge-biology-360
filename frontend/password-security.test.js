import { describe, it, expect } from "vitest";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { webcrypto } from "node:crypto";

const source = readFileSync(new URL("./password-security.js", import.meta.url), "utf8");

function loadPasswordSecurity() {
  const context = { crypto: webcrypto, TextEncoder, Uint8Array };
  context.globalThis = context;
  runInNewContext(source, context);
  return context.NEET_EDGE_PASSWORD_SECURITY;
}

describe("local password verifier", () => {
  it("creates a salted PBKDF2-SHA256 verifier and validates the correct password", async () => {
    const security = loadPasswordSecurity();
    const verifier = await security.hashPassword("sample-password-2027");
    expect(verifier).toMatch(/^PBKDF2-SHA256\$310000\$[0-9a-f]{32}\$[0-9a-f]{64}$/);
    await expect(security.verifyPassword("sample-password-2027", verifier)).resolves.toBe(true);
  });

  it("rejects incorrect passwords and malformed verifiers", async () => {
    const security = loadPasswordSecurity();
    const verifier = await security.hashPassword("correct-password");
    await expect(security.verifyPassword("incorrect-password", verifier)).resolves.toBe(false);
    await expect(security.verifyPassword("correct-password", "not-a-verifier")).resolves.toBe(false);
  });

  it("uses a fresh salt for every account password hash", async () => {
    const security = loadPasswordSecurity();
    const first = await security.hashPassword("same-password");
    const second = await security.hashPassword("same-password");
    expect(first).not.toBe(second);
  });
});
