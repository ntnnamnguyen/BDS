import { NextResponse } from "next/server";

import { getFromR2 } from "@/server/media/r2-storage";

export async function GET(
  _request: Request,
  context: { params: Promise<{ key: string[] }> },
) {
  const { key: segments } = await context.params;
  if (!segments || segments.length === 0) {
    return NextResponse.json({ error: "Missing media key" }, { status: 400 });
  }

  if (segments.some((segment) => segment === ".." || segment === "." || segment === "")) {
    return NextResponse.json({ error: "Invalid media key" }, { status: 400 });
  }

  const objectKey = segments.join("/");

  const object = await getFromR2(objectKey);
  if (!object) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);
  if (!headers.get("content-type")) {
    headers.set("content-type", "application/octet-stream");
  }
  if (!headers.get("cache-control")) {
    headers.set("cache-control", "public, max-age=31536000, immutable");
  }
  headers.set("x-content-type-options", "nosniff");

  return new NextResponse(object.body as BodyInit, {
    status: 200,
    headers,
  });
}
