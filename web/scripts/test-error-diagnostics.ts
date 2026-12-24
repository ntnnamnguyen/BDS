import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  ApiError,
  D1_SCHEMA_NOT_READY_MESSAGE,
  getApiErrorMessage,
  isDatabaseSchemaNotReadyError,
  runActionResult,
} from "@/lib/api/errors";
import {
  isPrismaSchemaMissingError,
  isPrismaUniqueConstraintError,
  toDiagnosticDatabaseError,
} from "@/server/db/prisma-errors";

const root = process.cwd();

test("isDatabaseSchemaNotReadyError and isPrismaSchemaMissingError detect Prisma codes and raw D1 errors", () => {
  const positiveCases: unknown[] = [
    { code: "P2021" },
    { code: "P2022" },
    new Error("D1_ERROR: no such table: main.projects: SQLITE_ERROR"),
    new Error("D1_ERROR: table projects has no column named handover_time"),
    new Error("D1_ERROR: no such column: projects.tags"),
    { cause: { code: "P2021" } },
    { cause: new Error("D1_ERROR: no such table: main.leads: SQLITE_ERROR") },
  ];

  for (const err of positiveCases) {
    assert.equal(isDatabaseSchemaNotReadyError(err), true);
    assert.equal(isPrismaSchemaMissingError(err), true);
  }

  const negativeCases: unknown[] = [
    { code: "P2002" },
    new Error("Connection reset"),
    null,
    undefined,
    "plain string error",
  ];

  for (const err of negativeCases) {
    assert.equal(isDatabaseSchemaNotReadyError(err), false);
    assert.equal(isPrismaSchemaMissingError(err), false);
  }
});

test("isPrismaUniqueConstraintError detects P2002 and raw SQLite unique/primary key constraint failures", () => {
  const positiveCases: unknown[] = [
    { code: "P2002" },
    new Error("D1_ERROR: UNIQUE constraint failed: projects.slug"),
    new Error("PRIMARY KEY constraint failed"),
    { cause: { code: "P2002" } },
    { cause: new Error("UNIQUE constraint failed: admin_users.email") },
  ];

  for (const err of positiveCases) {
    assert.equal(isPrismaUniqueConstraintError(err), true);
  }

  const negativeCases: unknown[] = [
    { code: "P2021" },
    new Error("Connection reset"),
    null,
    undefined,
  ];

  for (const err of negativeCases) {
    assert.equal(isPrismaUniqueConstraintError(err), false);
  }
});

test("toDiagnosticDatabaseError maps missing-schema errors to 503 ApiError and returns null otherwise", () => {
  const mapped = toDiagnosticDatabaseError(
    new Error("D1_ERROR: no such table: main.projects: SQLITE_ERROR"),
  );
  assert.ok(mapped instanceof ApiError);
  assert.equal(mapped.status, 503);
  assert.equal(mapped.code, "D1_SCHEMA_NOT_READY");
  assert.equal(mapped.message, D1_SCHEMA_NOT_READY_MESSAGE);

  const mappedCode = toDiagnosticDatabaseError({ code: "P2022" });
  assert.ok(mappedCode instanceof ApiError);
  assert.equal(mappedCode.status, 503);
  assert.equal(mappedCode.code, "D1_SCHEMA_NOT_READY");

  assert.equal(toDiagnosticDatabaseError({ code: "P2002" }), null);
  assert.equal(toDiagnosticDatabaseError(new Error("Connection reset")), null);
});

test("getApiErrorMessage prioritizes ApiError, then schema-not-ready message, then fallback", () => {
  const apiErr = new ApiError("Thông báo nghiệp vụ", { status: 409 });
  assert.equal(getApiErrorMessage(apiErr, "Fallback"), "Thông báo nghiệp vụ");

  const schemaErr = new Error(
    "D1_ERROR: no such table: main.projects: SQLITE_ERROR",
  );
  assert.equal(
    getApiErrorMessage(schemaErr, "Fallback"),
    D1_SCHEMA_NOT_READY_MESSAGE,
  );

  assert.equal(
    getApiErrorMessage(new Error("Connection reset"), "Fallback"),
    "Fallback",
  );
});

test("runActionResult logs unexpected errors once and skips logging ApiError", async () => {
  const originalConsoleError = console.error;
  const calls: unknown[][] = [];
  console.error = (...args: unknown[]) => {
    calls.push(args);
  };

  try {
    const schemaResult = await runActionResult(
      async () => {
        throw new Error("D1_ERROR: no such table: main.articles: SQLITE_ERROR");
      },
      "Fallback",
      "testSchemaFailure",
    );
    assert.deepEqual(schemaResult, {
      success: false,
      error: D1_SCHEMA_NOT_READY_MESSAGE,
    });
    assert.equal(calls.length, 1);

    calls.length = 0;
    const apiResult = await runActionResult(
      async () => {
        throw new ApiError("Lỗi hợp lệ dự kiến", { status: 400 });
      },
      "Fallback",
      "testApiError",
    );
    assert.deepEqual(apiResult, {
      success: false,
      error: "Lỗi hợp lệ dự kiến",
    });
    assert.equal(calls.length, 0);
  } finally {
    console.error = originalConsoleError;
  }
});

test("contract guard: misleading fallback removed, health checks sqlite_master, no duplicate isUniqueConstraintError", () => {
  const projectActionsSource = fs.readFileSync(
    path.join(root, "src/features/projects/actions.ts"),
    "utf8",
  );
  assert.ok(
    !projectActionsSource.includes("Tên hoặc slug có thể đã tồn tại."),
    "projects/actions.ts must not contain misleading duplicate fallback",
  );
  assert.ok(
    projectActionsSource.includes("logUnexpectedActionError"),
    "projects/actions.ts must call logUnexpectedActionError",
  );

  const healthRouteSource = fs.readFileSync(
    path.join(root, "src/app/api/health/route.ts"),
    "utf8",
  );
  assert.ok(
    healthRouteSource.includes("sqlite_master"),
    "health route must query sqlite_master",
  );
  assert.ok(
    healthRouteSource.includes("schemaReady"),
    "health route must return schemaReady",
  );
  assert.ok(
    healthRouteSource.includes("missingTables"),
    "health route must return missingTables",
  );

  for (const relativePath of [
    "src/server/projects/sales-policy.service.ts",
    "src/server/quotes/quotes.service.ts",
  ]) {
    const source = fs.readFileSync(path.join(root, relativePath), "utf8");
    assert.ok(
      !source.includes("function isUniqueConstraintError"),
      `${relativePath} must not redefine local isUniqueConstraintError`,
    );
  }
});

function collectSourceFiles(dir: string): string[] {
  const results: string[] = [];
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      results.push(...collectSourceFiles(fullPath));
    } else if (entry.isFile() && /\.(ts|tsx|mjs|js)$/.test(entry.name)) {
      results.push(fullPath);
    }
  }
  return results;
}

test("D1 compatibility guard: server code never uses interactive prisma.$transaction callbacks", () => {
  const serverDir = path.join(root, "src/server");
  const files = collectSourceFiles(serverDir);
  assert.ok(files.length > 0, "Expected server source files under src/server");

  const interactiveTxPattern = /\$transaction\s*\(\s*(?:async\s*)?(?:\([^)]*\)|[A-Za-z_$][\w$]*)\s*=>|\$transaction\s*\(\s*(?:async\s+)?function\b/;
  const offenders: string[] = [];

  for (const file of files) {
    const source = fs.readFileSync(file, "utf8");
    if (interactiveTxPattern.test(source)) {
      offenders.push(path.relative(root, file));
    }
  }

  assert.deepEqual(
    offenders,
    [],
    `Cloudflare D1 rejects interactive Prisma $transaction callbacks: ${offenders.join(", ")}`,
  );
});
