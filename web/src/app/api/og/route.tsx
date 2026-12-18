import {
  createSocialImage,
  sanitizeOgText,
  type SocialImageMetric,
} from "@/lib/seo/social-image";

const OG_CACHE_CONTROL = "public, max-age=3600, s-maxage=86400";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);

  const title = sanitizeOgText(searchParams.get("title"), 110);
  const subtitle = sanitizeOgText(searchParams.get("subtitle"), 180);
  const badge = sanitizeOgText(searchParams.get("badge"), 42);

  const metrics: SocialImageMetric[] = [];
  for (const index of [1, 2, 3] as const) {
    const label = sanitizeOgText(searchParams.get(`m${index}l`), 36);
    const value = sanitizeOgText(searchParams.get(`m${index}v`), 44);
    if (label && value) {
      metrics.push({ label, value });
    }
  }

  return createSocialImage({
    title,
    subtitle,
    badge,
    metrics,
    headers: {
      "Cache-Control": OG_CACHE_CONTROL,
    },
  });
}
