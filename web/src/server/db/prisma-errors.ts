import {
  ApiError,
  D1_SCHEMA_NOT_READY_MESSAGE,
  isDatabaseSchemaNotReadyError,
} from "@/lib/api/errors";

const UNIQUE_CONSTRAINT_PATTERN =
  /UNIQUE constraint failed|PRIMARY KEY constraint failed/i;

export function hasPrismaCode(error: unknown, code: string): boolean {
  return (
    typeof error === "object" &&
    error !== null &&
    "code" in error &&
    (error as { code?: unknown }).code === code
  );
}

export function isPrismaUniqueConstraintError(error: unknown): boolean {
  if (typeof error !== "object" || error === null) {
    return false;
  }
  const cause =
    "cause" in error ? (error as { cause?: unknown }).cause : undefined;
  const candidates =
    cause !== undefined && cause !== error ? [error, cause] : [error];

  for (const candidate of candidates) {
    if (hasPrismaCode(candidate, "P2002")) {
      return true;
    }
    if (
      typeof candidate === "object" &&
      candidate !== null &&
      "message" in candidate &&
      typeof (candidate as { message?: unknown }).message === "string" &&
      UNIQUE_CONSTRAINT_PATTERN.test(
        (candidate as { message: string }).message,
      )
    ) {
      return true;
    }
  }

  return false;
}

export function isPrismaSchemaMissingError(error: unknown): boolean {
  return isDatabaseSchemaNotReadyError(error);
}

export function toDiagnosticDatabaseError(error: unknown): ApiError | null {
  if (isPrismaSchemaMissingError(error)) {
    return new ApiError(D1_SCHEMA_NOT_READY_MESSAGE, {
      status: 503,
      code: "D1_SCHEMA_NOT_READY",
    });
  }
  return null;
}
