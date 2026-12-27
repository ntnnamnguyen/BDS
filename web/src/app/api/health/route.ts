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
  "lead_activities",
  "admin_users",
  "admin_sessions",
  "audit_logs",
  "media_reconciliations",
  "site_contact_settings",
  "poi_landmarks",
] as const;

export async function GET() {
  const timestamp = new Date().toISOString();
  const isProduction = process.env.NODE_ENV === "production";
  try {
    const prisma = getPrisma();
    const rows = await prisma.$queryRaw<{ name: string }[]>`
      SELECT name FROM sqlite_master WHERE type = 'table'
    `;
    const existing = new Set(rows.map((row) => row.name));
    const missingTables: string[] = REQUIRED_D1_TABLES.filter(
      (table) => !existing.has(table),
    );

    if (existing.has("poi_landmarks")) {
      const poiCols = await prisma.$queryRaw<{ name: string }[]>`
        PRAGMA table_info("poi_landmarks")
      `;
      if (!poiCols.some((col) => col.name === "status")) {
        missingTables.push("poi_landmarks.status");
      }
    }

    if (missingTables.length > 0) {
      return NextResponse.json(
        {
          status: "degraded",
          database: "cloudflare-d1",
          schemaReady: false,
          missingTables: isProduction ? [] : missingTables,
          missingCount: missingTables.length,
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
        message: isProduction
          ? "Database check failed"
          : error instanceof Error
            ? error.message
            : "Database check failed",
        timestamp: new Date().toISOString(),
      },
      { status: 503 },
    );
  }
}
