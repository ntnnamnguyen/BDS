import { NextResponse } from "next/server";

import { STATIC_OG_IMAGE_PATH } from "@/lib/seo/social-image";

const OG_CACHE_CONTROL = "public, max-age=86400";

export async function GET(request: Request) {
  const response = NextResponse.redirect(
    new URL(STATIC_OG_IMAGE_PATH, request.url),
    307,
  );
  response.headers.set("Cache-Control", OG_CACHE_CONTROL);
  response.headers.set("X-Robots-Tag", "noindex, noarchive");
  return response;
}
