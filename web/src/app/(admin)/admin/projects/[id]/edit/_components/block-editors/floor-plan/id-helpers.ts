let fallbackCounter = 0;

/** Generates a collision-safe draft identifier using Web Crypto when available. */
export function createDraftId(prefix: string): string {
  const randomUuid =
    typeof globalThis.crypto?.randomUUID === "function"
      ? globalThis.crypto.randomUUID().slice(0, 8)
      : null;

  if (randomUuid) {
    return `${prefix}-${randomUuid}`;
  }

  fallbackCounter += 1;
  return `${prefix}-${Date.now().toString(36)}-${fallbackCounter}`;
}
