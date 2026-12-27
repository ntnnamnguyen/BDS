import { scryptSync, timingSafeEqual } from "node:crypto";

const PBKDF2_PREFIX = "pbkdf2-sha256";
const PBKDF2_ITERATIONS = 100_000;
const PBKDF2_SALT_BYTES = 16;
const PBKDF2_KEY_BYTES = 32;

const LEGACY_SCRYPT_KEY_LEN = 64;
const HEX_PATTERN = /^[0-9a-f]+$/i;
const textEncoder = new TextEncoder();

function bytesToHex(bytes: Uint8Array): string {
  let out = "";
  for (let i = 0; i < bytes.length; i += 1) {
    out += (bytes[i] ?? 0).toString(16).padStart(2, "0");
  }
  return out;
}

function hexToBytes(hex: string): Uint8Array<ArrayBuffer> | null {
  if (!hex || hex.length % 2 !== 0 || !HEX_PATTERN.test(hex)) {
    return null;
  }
  const bytes = new Uint8Array(hex.length / 2);
  for (let i = 0; i < bytes.length; i += 1) {
    const parsed = Number.parseInt(hex.slice(i * 2, i * 2 + 2), 16);
    if (Number.isNaN(parsed)) return null;
    bytes[i] = parsed;
  }
  return bytes;
}

function constantTimeBytesEqual(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

async function derivePbkdf2Bits(
  password: string,
  salt: Uint8Array<ArrayBuffer>,
  iterations: number,
): Promise<Uint8Array> {
  const keyMaterial = await globalThis.crypto.subtle.importKey(
    "raw",
    textEncoder.encode(password),
    "PBKDF2",
    false,
    ["deriveBits"],
  );
  const derived = await globalThis.crypto.subtle.deriveBits(
    {
      name: "PBKDF2",
      hash: "SHA-256",
      salt,
      iterations,
    },
    keyMaterial,
    PBKDF2_KEY_BYTES * 8,
  );
  return new Uint8Array(derived);
}

/**
 * Hashes a plaintext password using Web Crypto PBKDF2-HMAC-SHA256 (`100,000`
 * iterations, matching the Cloudflare `workerd` subtle crypto limit).
 */
export async function hashPassword(password: string): Promise<string> {
  const salt = new Uint8Array(PBKDF2_SALT_BYTES);
  globalThis.crypto.getRandomValues(salt);
  const derived = await derivePbkdf2Bits(password, salt, PBKDF2_ITERATIONS);
  return `${PBKDF2_PREFIX}$${PBKDF2_ITERATIONS}$${bytesToHex(salt)}$${bytesToHex(derived)}`;
}

/**
 * Returns true when an existing hash uses legacy `scrypt$` or weaker iterations
 * and should be transparently upgraded on the next successful login.
 */
export function needsPasswordRehash(storedHash: string): boolean {
  if (storedHash.startsWith("scrypt$")) return true;
  const parts = storedHash.split("$");
  if (parts.length !== 4 || parts[0] !== PBKDF2_PREFIX) return true;
  const iterations = Number(parts[1]);
  return !Number.isInteger(iterations) || iterations < PBKDF2_ITERATIONS;
}

async function verifyPbkdf2Password(
  password: string,
  parts: string[],
): Promise<boolean> {
  const iterations = Number(parts[1]);
  if (
    !Number.isInteger(iterations) ||
    iterations < 1 ||
    iterations > PBKDF2_ITERATIONS
  ) {
    return false;
  }

  const salt = hexToBytes(parts[2] ?? "");
  const expected = hexToBytes(parts[3] ?? "");
  if (!salt || salt.length < 8 || !expected || expected.length !== PBKDF2_KEY_BYTES) {
    return false;
  }

  const derived = await derivePbkdf2Bits(password, salt, iterations);
  return constantTimeBytesEqual(derived, expected);
}

function verifyLegacyScryptPassword(password: string, parts: string[]): boolean {
  const salt = parts[1];
  const expectedHex = parts[2];
  if (
    !salt ||
    !expectedHex ||
    expectedHex.length !== LEGACY_SCRYPT_KEY_LEN * 2 ||
    !HEX_PATTERN.test(expectedHex)
  ) {
    return false;
  }

  const expected = Buffer.from(expectedHex, "hex");
  if (expected.length !== LEGACY_SCRYPT_KEY_LEN) return false;

  const derived = scryptSync(password, salt, LEGACY_SCRYPT_KEY_LEN);
  return (
    derived.length === expected.length && timingSafeEqual(derived, expected)
  );
}

/**
 * Verifies a plaintext password against a stored `pbkdf2-sha256$<iter>$<salt>$<hex>`
 * (or legacy `scrypt$<salt>$<hex>`) hash in constant time.
 */
export async function verifyPassword(
  password: string,
  storedHash: string,
): Promise<boolean> {
  const parts = storedHash.split("$");
  if (parts.length === 4 && parts[0] === PBKDF2_PREFIX) {
    return verifyPbkdf2Password(password, parts);
  }
  if (parts.length === 3 && parts[0] === "scrypt") {
    return verifyLegacyScryptPassword(password, parts);
  }
  return false;
}
