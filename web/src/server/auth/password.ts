import { randomBytes, scryptSync, timingSafeEqual } from "node:crypto";

const KEY_LEN = 64;
const HEX_PATTERN = /^[0-9a-f]+$/i;

/**
 * Hashes a plaintext password using scrypt with a random 16-byte salt.
 */
export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("hex");
  const derived = scryptSync(password, salt, KEY_LEN).toString("hex");
  return `scrypt$${salt}$${derived}`;
}

/**
 * Verifies a plaintext password against a stored `scrypt$<salt>$<hex>` hash in constant time.
 */
export function verifyPassword(password: string, storedHash: string): boolean {
  const parts = storedHash.split("$");
  if (parts.length !== 3 || parts[0] !== "scrypt") return false;

  const salt = parts[1];
  const expectedHex = parts[2];
  if (
    !salt ||
    !expectedHex ||
    expectedHex.length !== KEY_LEN * 2 ||
    !HEX_PATTERN.test(expectedHex)
  ) {
    return false;
  }

  const expected = Buffer.from(expectedHex, "hex");
  if (expected.length !== KEY_LEN) return false;

  const derived = scryptSync(password, salt, KEY_LEN);
  return (
    derived.length === expected.length && timingSafeEqual(derived, expected)
  );
}
