import { NextResponse } from "next/server";

import {
  D1_SCHEMA_NOT_READY_MESSAGE,
  logUnexpectedActionError,
} from "@/lib/api/errors";
import { getPrisma } from "@/server/db/prisma";

const REQUIRED_D1_TABLES = [
  "projects",
  "project_pages",
  "project_sales_policies",
  "project_quote_snapshots",
  "articles",
  "Media",
  "leads",
  "admin_users",
  "audit_logs",
  "poi_landmarks",
] as const;

export async function GET() {
  const timestamp = new Date().toISOString();
  try {
    const prisma = getPrisma();
    const rows = await prisma.$queryRaw<{ name: string }[]>`
      SELECT name FROM sqlite_master WHERE type = 'table'
    `;
    const existing = new Set(rows.map((row) => row.name));
    const missingTables = REQUIRED_D1_TABLES.filter(
      (table) => !existing.has(table),
    );

    if (missingTables.length > 0) {
      return NextResponse.json(
        {
          status: "degraded",
          database: "cloudflare-d1",
          schemaReady: false,
          missingTables,
          message: D1_SCHEMA_NOT_READY_MESSAGE,
          timestamp,
        },
        { status: 503 },
      );
    }

    return NextResponse.json(
      {
        status: "ok",
        database: "cloudflare-d1",
        schemaReady: true,
        missingTables: [],
        timestamp,
      },
      { status: 200 },
    );
  } catch (error: unknown) {
    logUnexpectedActionError("GET /api/health", error);
    return NextResponse.json(
      {
        status: "error",
        database: "unavailable",
        schemaReady: false,
        message: error instanceof Error ? error.message : "Database check failed",
        timestamp: new Date().toISOString(),
      },
      { status: 503 },
    );
  }
}
