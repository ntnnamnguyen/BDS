import { NextResponse } from "next/server";

import { getWorkerEnvString } from "@/server/cloudflare-env";
import { getFromR2 } from "@/server/media/r2-storage";

type MediaRouteContext = { params: Promise<{ key: string[] }> };

function normalizeEtag(value: string): string {
  let trimmed = value.trim();
  if (trimmed.startsWith("W/") || trimmed.startsWith("w/")) {
    trimmed = trimmed.slice(2).trim();
  }
  if (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) {
    trimmed = trimmed.slice(1, -1);
  }
  return trimmed;
}

function isEtagMatch(ifNoneMatch: string | null, etag: string): boolean {
  if (!ifNoneMatch) return false;
  const target = normalizeEtag(etag);
  return ifNoneMatch.split(",").some((part) => {
    const candidate = part.trim();
    if (candidate === "*") return true;
    return normalizeEtag(candidate) === target;
  });
}

function getAllowedCorsOrigin(request: Request): string | null {
  const requestOrigin = request.headers.get("origin");
  if (!requestOrigin) return null;
  const configuredSiteUrl = getWorkerEnvString("NEXT_PUBLIC_SITE_URL");
  if (!configuredSiteUrl) return null;
  try {
    const allowedOrigin = new URL(configuredSiteUrl).origin;
    return new URL(requestOrigin).origin === allowedOrigin
      ? allowedOrigin
      : null;
  } catch {
    return null;
  }
}

const ALLOWED_SERVED_CONTENT_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/avif",
  "image/gif",
  "application/pdf",
]);

function normalizeContentType(raw: string | null): string {
  return raw?.split(";")[0]?.trim().toLowerCase() ?? "";
}

function buildMediaHeaders(request: Request, object: R2ObjectBody): Headers {
  const headers = new Headers();
  object.writeHttpMetadata(headers);
  headers.set("etag", object.httpEtag);

  const normalizedType = normalizeContentType(headers.get("content-type"));
  if (!ALLOWED_SERVED_CONTENT_TYPES.has(normalizedType)) {
    headers.set("content-type", "application/octet-stream");
    headers.set("content-disposition", "attachment");
  } else if (normalizedType === "application/pdf") {
    headers.set("content-type", "application/pdf");
    headers.set("content-security-policy", "sandbox; default-src 'none'");
  } else {
    headers.set("content-type", normalizedType);
  }

  if (!headers.get("cache-control")) {
    headers.set("cache-control", "public, max-age=31536000, immutable");
  }
  headers.set("x-content-type-options", "nosniff");
  headers.set("cross-origin-resource-policy", "cross-origin");

  const allowedOrigin = getAllowedCorsOrigin(request);
  if (allowedOrigin) {
    headers.set("access-control-allow-origin", allowedOrigin);
    headers.set("vary", "Origin");
  }

  return headers;
}

function buildNotModifiedHeaders(source: Headers): Headers {
  const headers = new Headers();
  for (const name of [
    "etag",
    "cache-control",
    "x-content-type-options",
    "cross-origin-resource-policy",
    "access-control-allow-origin",
    "vary",
  ]) {
    const value = source.get(name);
    if (value) {
      headers.set(name, value);
    }
  }
  return headers;
}

async function resolveMediaObject(
  request: Request,
  context: MediaRouteContext,
): Promise<{ object: R2ObjectBody; headers: Headers } | NextResponse> {
  const { key: segments } = await context.params;
  if (!segments || segments.length === 0) {
    return NextResponse.json({ error: "Missing media key" }, { status: 400 });
  }

  if (
    segments.some(
      (segment) =>
        segment === ".." ||
        segment === "." ||
        segment === "" ||
        segment.includes("\\") ||
        segment.includes("%"),
    )
  ) {
    return NextResponse.json({ error: "Invalid media key" }, { status: 400 });
  }

  const objectKey = segments.join("/");
  if (!objectKey.startsWith("ho-so-chung-cu/")) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const object = await getFromR2(objectKey);
  if (!object) {
    return NextResponse.json({ error: "Not found" }, { status: 404 });
  }

  const headers = buildMediaHeaders(request, object);
  if (isEtagMatch(request.headers.get("if-none-match"), object.httpEtag)) {
    await object.body?.cancel().catch(() => undefined);
    return new NextResponse(null, {
      status: 304,
      headers: buildNotModifiedHeaders(headers),
    });
  }

  return { object, headers };
}

export async function GET(request: Request, context: MediaRouteContext) {
  const resolved = await resolveMediaObject(request, context);
  if (resolved instanceof NextResponse) {
    return resolved;
  }

  return new NextResponse(resolved.object.body as BodyInit, {
    status: 200,
    headers: resolved.headers,
  });
}

export async function HEAD(request: Request, context: MediaRouteContext) {
  const resolved = await resolveMediaObject(request, context);
  if (resolved instanceof NextResponse) {
    return resolved;
  }

  await resolved.object.body?.cancel().catch(() => undefined);
  return new NextResponse(null, {
    status: 200,
    headers: resolved.headers,
  });
}
