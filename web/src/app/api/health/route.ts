import { NextResponse } from "next/server";

import { getPrisma } from "@/server/db/prisma";

export async function GET() {
  try {
    const prisma = getPrisma();
    await prisma.$queryRaw`SELECT 1`;
    return NextResponse.json(
      {
        status: "ok",
        database: "cloudflare-d1",
        timestamp: new Date().toISOString(),
      },
      { status: 200 },
    );
  } catch (error) {
    return NextResponse.json(
      {
        status: "error",
        database: "unavailable",
        message: error instanceof Error ? error.message : "Database check failed",
      },
      { status: 503 },
    );
  }
}
