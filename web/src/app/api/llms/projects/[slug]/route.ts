import { logUnexpectedActionError } from "@/lib/api/errors";
import {
  buildGeoMarkdownHeaders,
  renderProjectMarkdown,
} from "@/lib/seo/geo-markdown";
import { getGeoProjectDataBySlug } from "@/server/geo/geo.service";

export const dynamic = "force-dynamic";

const NO_STORE_TEXT_HEADERS = {
  "Content-Type": "text/plain; charset=utf-8",
  "Cache-Control": "no-store",
  "X-Robots-Tag": "noindex, nofollow",
  "X-Content-Type-Options": "nosniff",
};

export async function GET(
  _request: Request,
  context: { params: Promise<{ slug: string }> },
) {
  try {
    const { slug } = await context.params;
    const data = await getGeoProjectDataBySlug(slug);

    if (!data) {
      return new Response("Không tìm thấy hồ sơ dự án đạt chuẩn công bố.\n", {
        status: 404,
        headers: NO_STORE_TEXT_HEADERS,
      });
    }

    const body = renderProjectMarkdown(data);
    return new Response(body, {
      status: 200,
      headers: buildGeoMarkdownHeaders(
        `/projects/${data.project.slug}`,
        "text/markdown",
      ),
    });
  } catch (error: unknown) {
    logUnexpectedActionError("GET /api/llms/projects/[slug]", error);
    return new Response("Dịch vụ dữ liệu GEO tạm thời không khả dụng.\n", {
      status: 503,
      headers: NO_STORE_TEXT_HEADERS,
    });
  }
}
