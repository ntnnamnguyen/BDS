import "server-only";

import { isApiError } from "@/lib/api/errors";
import type { ListEnvelope } from "@/lib/api/schemas";
import { isApiMockFallbackEnabled } from "@/lib/env.server";

/**
 * Runs a server operation and falls back to `fallbackFn` only when mock
 * fallback is enabled and the error is not a 4xx client/validation `ApiError`.
 */
export async function withMockFallback<T>(
  fn: () => Promise<T>,
  fallbackFn: () => T | Promise<T>,
): Promise<T> {
  try {
    return await fn();
  } catch (error: unknown) {
    if (isApiError(error) && error.status < 500) {
      throw error;
    }
    if (isApiMockFallbackEnabled()) {
      return await fallbackFn();
    }
    throw error;
  }
}

/** Slices an in-memory collection into a `ListEnvelope` with pagination metadata. */
export function paginateMockItems<T>(
  items: readonly T[],
  page = 1,
  limit = 20,
): ListEnvelope<T> {
  const safePage = Math.max(1, Math.trunc(page));
  const safeLimit = Math.max(1, Math.trunc(limit));
  const total = items.length;
  const start = (safePage - 1) * safeLimit;

  return {
    data: items.slice(start, start + safeLimit),
    meta: {
      page: safePage,
      limit: safeLimit,
      total,
      totalPages: Math.max(1, Math.ceil(total / safeLimit)),
    },
  };
}
