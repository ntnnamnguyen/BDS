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

export const D1_SCHEMA_NOT_READY_MESSAGE =
  "Cơ sở dữ liệu D1 chưa được khởi tạo hoặc thiếu migration. Hãy chạy migration D1 trước khi thao tác.";

const SCHEMA_NOT_READY_CODES = new Set(["P2021", "P2022"]);
const SCHEMA_NOT_READY_PATTERN =
  /no such table:|no such column:|has no column named\s+/i;

function getErrorCandidates(error: unknown): unknown[] {
  if (typeof error !== "object" || error === null) {
    return [];
  }
  const cause =
    "cause" in error ? (error as { cause?: unknown }).cause : undefined;
  return cause !== undefined && cause !== error ? [error, cause] : [error];
}

export function isDatabaseSchemaNotReadyError(error: unknown): boolean {
  for (const candidate of getErrorCandidates(error)) {
    if (typeof candidate !== "object" || candidate === null) {
      continue;
    }
    if (
      "code" in candidate &&
      typeof (candidate as { code?: unknown }).code === "string" &&
      SCHEMA_NOT_READY_CODES.has((candidate as { code: string }).code)
    ) {
      return true;
    }
    if (
      "message" in candidate &&
      typeof (candidate as { message?: unknown }).message === "string" &&
      SCHEMA_NOT_READY_PATTERN.test(
        (candidate as { message: string }).message,
      )
    ) {
      return true;
    }
  }
  return false;
}

export function isApiError(error: unknown): error is ApiError {
  return error instanceof ApiError;
}

export function getApiErrorMessage(
  error: unknown,
  fallback = "Không thể kết nối tới hệ thống dữ liệu.",
): string {
  if (isApiError(error)) {
    return error.message;
  }
  if (isDatabaseSchemaNotReadyError(error)) {
    return D1_SCHEMA_NOT_READY_MESSAGE;
  }
  return fallback;
}

export function logUnexpectedActionError(
  context: string,
  error: unknown,
): void {
  if (isApiError(error)) {
    return;
  }
  if (error instanceof Error) {
    console.error(`[${context}] Unexpected error:`, {
      name: error.name,
      code: (error as { code?: unknown }).code,
      message: error.message,
      stack: error.stack,
    });
    return;
  }
  console.error(`[${context}] Unexpected non-Error throw:`, String(error));
}

/** Parses an optional ISO date string or throws a 400 ApiError with the caller's domain error code. */
export function parseOptionalApiDate(
  value: string | null | undefined,
  options: { code: string; messagePrefix?: string },
): Date | null {
  if (!value) return null;
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) {
    const prefix = options.messagePrefix ?? "Định dạng ngày không hợp lệ";
    throw new ApiError(`${prefix}: '${value}'.`, {
      status: 400,
      code: options.code,
    });
  }
  return parsed;
}

/** Runs an async Server Action body and maps thrown errors into a failed result. */
export async function runActionResult<
  TResult extends { success: true } | { success: false; error: string } = ActionResult,
>(
  fn: () => Promise<TResult>,
  fallbackMessage: string,
  context = "ServerAction",
): Promise<TResult | { success: false; error: string }> {
  try {
    return await fn();
  } catch (error: unknown) {
    logUnexpectedActionError(context, error);
    return {
      success: false,
      error: getApiErrorMessage(error, fallbackMessage),
    };
  }
}
