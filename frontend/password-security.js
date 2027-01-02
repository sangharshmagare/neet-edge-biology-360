// NEET EDGE 2027 | Local-account password hash hardening
// This protects stored password verifiers against cheap offline guessing.
// It does NOT replace server-side authentication: localStorage remains user-editable.
(() => {
  "use strict";

  const ITERATIONS = 310000;
  const HASH_NAME = "PBKDF2-SHA256";

  function toHex(bytes) {
    return Array.from(bytes, value => value.toString(16).padStart(2, "0")).join("");
  }

  function fromHex(value) {
    if (!/^(?:[0-9a-f]{2})+$/i.test(value)) throw new Error("Invalid password verifier.");
    return Uint8Array.from(value.match(/.{2}/g), pair => parseInt(pair, 16));
  }

  async function derive(password, salt, iterations) {
    if (!globalThis.crypto?.subtle) {
      throw new Error("Secure password hashing requires HTTPS and Web Crypto support.");
    }
    const material = await globalThis.crypto.subtle.importKey(
      "raw",
      new TextEncoder().encode(String(password)),
      "PBKDF2",
      false,
      ["deriveBits"]
    );
    return new Uint8Array(await globalThis.crypto.subtle.deriveBits(
      { name: "PBKDF2", hash: "SHA-256", salt, iterations },
      material,
      256
    ));
  }

  async function hashPassword(password) {
    const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
    const derived = await derive(password, salt, ITERATIONS);
    return [HASH_NAME, ITERATIONS, toHex(salt), toHex(derived)].join("$");
  }

  async function verifyPassword(password, stored) {
    try {
      const [algorithm, iterationText, saltHex, hashHex, extra] = String(stored).split("$");
      const iterations = Number(iterationText);
      if (algorithm !== HASH_NAME || extra !== undefined ||
          !Number.isInteger(iterations) || iterations < 100000 || iterations > 1000000) return false;
      const expected = fromHex(hashHex);
      if (expected.length !== 32) return false;
      const actual = await derive(password, fromHex(saltHex), iterations);
      let difference = 0;
      for (let i = 0; i < expected.length; i++) difference |= expected[i] ^ actual[i];
      return difference === 0;
    } catch {
      return false;
    }
  }

  globalThis.NEET_EDGE_PASSWORD_SECURITY = Object.freeze({ hashPassword, verifyPassword });
})();
