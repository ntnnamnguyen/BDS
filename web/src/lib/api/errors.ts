import type { ActionResult } from "@/lib/api/schemas";

export class ApiError extends Error {
  readonly status: number;
  readonly details?: unknown;
  readonly code?: string;

  constructor(
    message: string,
    options: { status: number; details?: unknown; code?: string },
  ) {
    super(message);
    this.name = "ApiError";
    this.status = options.status;
    this.details = options.details;
    this.code = options.code;
  }
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "Không thể kết nối tới hệ thống dữ liệu.",
): string {
  return isApiError(error) ? error.message : fallback;
}

/** Runs an async Server Action body and maps thrown errors into a failed result. */
export async function runActionResult<
  TResult extends { success: true } | { success: false; error: string } = ActionResult,
>(
  fn: () => Promise<TResult>,
  fallbackMessage: string,
): Promise<TResult | { success: false; error: string }> {
  try {
    return await fn();
  } catch (error: unknown) {
    return {
      success: false,
      error: getApiErrorMessage(error, fallbackMessage),
    };
  }
}
