import { NextResponse } from "next/server";

import { STATIC_OG_IMAGE_PATH } from "@/lib/seo/social-image";

export async function GET(request: Request) {
  const response = NextResponse.redirect(
    new URL(STATIC_OG_IMAGE_PATH, request.url),
    307,
  );
  response.headers.set("Cache-Control", "public, max-age=86400");
  return response;
}
