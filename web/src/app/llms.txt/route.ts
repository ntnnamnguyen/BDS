import { logUnexpectedActionError } from "@/lib/api/errors";
import {
  buildGeoMarkdownHeaders,
  renderLlmsIndexMarkdown,
} from "@/lib/seo/geo-markdown";
import { getLlmsIndexData } from "@/server/geo/geo.service";

export const dynamic = "force-dynamic";

const SERVICE_UNAVAILABLE_HEADERS = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
};

export async function GET() {
  try {
    const data = await getLlmsIndexData();
    const body = renderLlmsIndexMarkdown(data);

    return new Response(body, {
      status: 200,
      headers: buildGeoMarkdownHeaders("/", "text/plain"),
    });
  } catch (error: unknown) {
    logUnexpectedActionError("GET /llms.txt", error);
    return new Response("Dịch vụ dữ liệu GEO tạm thời không khả dụng.\n", {
      status: 503,
      headers: SERVICE_UNAVAILABLE_HEADERS,
    });
  }
}
