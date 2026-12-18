import { ImageResponse } from "next/og";

import { siteConfig } from "@/config/site";

export const socialImageAlt =
  "Thế Nam Advisory — Thẩm định độc lập & công cụ ra quyết định bất động sản Hà Nội";

export const socialImageSize = {
  width: 1200,
  height: 630,
};

export interface SocialImageMetric {
  label: string;
  value: string;
}

export interface SocialImageOptions {
  eyebrow?: string;
  title?: string;
  subtitle?: string;
  badge?: string;
  metrics?: readonly SocialImageMetric[];
  headers?: HeadersInit;
}

const DEFAULT_TITLE = "Thẩm định độc lập & Công cụ ra quyết định BĐS Hà Nội";
const DEFAULT_SUBTITLE =
  "Pháp lý minh bạch · Stress-Test dòng tiền · Theo dõi không làm phiền";

// Thế Nam Advisory OG Palette
const OG_COLORS = {
  background: "#F8F7F4",
  pine: "#1F3A32",
  bronze: "#8C6239",
  ink: "#142621",
  secondary: "#4A5954",
  border: "#DDD8CE",
  card: "#FFFFFF",
  badgeBg: "#EFECE6",
} as const;

export function sanitizeOgText(
  value: string | null | undefined,
  maxLength: number,
): string | undefined {
  if (!value) return undefined;
  const cleaned = value
    .replace(/[\u0000-\u001F\u007F-\u009F]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  if (!cleaned) return undefined;
  if (cleaned.length <= maxLength) return cleaned;
  return `${cleaned.slice(0, Math.max(1, maxLength - 1)).trimEnd()}…`;
}

export function buildOgImagePath(options: {
  title: string;
  subtitle?: string;
  badge?: string;
  metrics?: readonly SocialImageMetric[];
}): string {
  const params = new URLSearchParams();
  const title = sanitizeOgText(options.title, 110);
  if (title) params.set("title", title);

  const subtitle = sanitizeOgText(options.subtitle, 180);
  if (subtitle) params.set("subtitle", subtitle);

  const badge = sanitizeOgText(options.badge, 42);
  if (badge) params.set("badge", badge);

  const metrics = (options.metrics ?? []).slice(0, 3);
  metrics.forEach((metric, index) => {
    const label = sanitizeOgText(metric.label, 36);
    const value = sanitizeOgText(metric.value, 44);
    if (label && value) {
      params.set(`m${index + 1}l`, label);
      params.set(`m${index + 1}v`, value);
    }
  });

  const query = params.toString();
  return query ? `/api/og?${query}` : "/api/og";
}

export function createSocialImage(options?: SocialImageOptions): ImageResponse {
  const eyebrow =
    sanitizeOgText(options?.eyebrow, 48) ?? siteConfig.name.toUpperCase();
  const title = sanitizeOgText(options?.title, 110) ?? DEFAULT_TITLE;
  const subtitle = sanitizeOgText(options?.subtitle, 180) ?? DEFAULT_SUBTITLE;
  const badge = sanitizeOgText(options?.badge, 42);
  const metrics = (options?.metrics ?? [])
    .map((metric) => ({
      label: sanitizeOgText(metric.label, 36) ?? "",
      value: sanitizeOgText(metric.value, 44) ?? "",
    }))
    .filter((metric) => metric.label.length > 0 && metric.value.length > 0)
    .slice(0, 3);

  const titleFontSize = title.length > 58 ? 46 : title.length > 40 ? 54 : 62;

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          background: OG_COLORS.background,
          color: OG_COLORS.ink,
          border: `1px solid ${OG_COLORS.border}`,
        }}
      >
        {/* Top brand bar: Deep Pine + Bronze accent */}
        <div
          style={{
            width: "100%",
            height: 16,
            display: "flex",
            background: OG_COLORS.pine,
          }}
        >
          <div
            style={{
              width: 240,
              height: "100%",
              display: "flex",
              background: OG_COLORS.bronze,
            }}
          />
        </div>

        {/* Main canvas */}
        <div
          style={{
            flex: 1,
            display: "flex",
            flexDirection: "column",
            justifyContent: "space-between",
            padding: "48px 68px 52px",
          }}
        >
          {/* Header: Brand + optional pill badge */}
          <div
            style={{
              display: "flex",
              flexDirection: "row",
              alignItems: "center",
              justifyContent: "space-between",
              gap: 24,
            }}
          >
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                gap: 16,
              }}
            >
              <div
                style={{
                  width: 36,
                  height: 4,
                  display: "flex",
                  background: OG_COLORS.bronze,
                }}
              />
              <div
                style={{
                  display: "flex",
                  fontSize: 22,
                  fontWeight: 700,
                  letterSpacing: "0.18em",
                  textTransform: "uppercase",
                  color: OG_COLORS.pine,
                }}
              >
                {eyebrow}
              </div>
            </div>

            {badge ? (
              <div
                style={{
                  display: "flex",
                  alignItems: "center",
                  padding: "8px 20px",
                  borderRadius: 999,
                  background: OG_COLORS.badgeBg,
                  border: `1px solid ${OG_COLORS.border}`,
                  fontSize: 18,
                  fontWeight: 600,
                  color: OG_COLORS.pine,
                }}
              >
                {badge}
              </div>
            ) : null}
          </div>

          {/* Center: Title + Subtitle */}
          <div
            style={{
              display: "flex",
              flexDirection: "column",
              gap: 18,
              marginTop: 12,
              marginBottom: 12,
            }}
          >
            <div
              style={{
                display: "flex",
                maxWidth: 1040,
                fontSize: titleFontSize,
                lineHeight: 1.14,
                fontWeight: 700,
                color: OG_COLORS.ink,
              }}
            >
              {title}
            </div>
            <div
              style={{
                display: "flex",
                maxWidth: 980,
                fontSize: 25,
                lineHeight: 1.38,
                color: OG_COLORS.secondary,
              }}
            >
              {subtitle}
            </div>
          </div>

          {/* Bottom: Metrics grid or brand footer */}
          {metrics.length > 0 ? (
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                gap: 20,
                width: "100%",
              }}
            >
              {metrics.map((metric) => (
                <div
                  key={`${metric.label}-${metric.value}`}
                  style={{
                    flex: 1,
                    display: "flex",
                    flexDirection: "column",
                    gap: 8,
                    background: OG_COLORS.card,
                    border: `1px solid ${OG_COLORS.border}`,
                    borderLeft: `4px solid ${OG_COLORS.pine}`,
                    borderRadius: 10,
                    padding: "18px 22px",
                  }}
                >
                  <div
                    style={{
                      display: "flex",
                      fontSize: 15,
                      fontWeight: 700,
                      letterSpacing: "0.08em",
                      textTransform: "uppercase",
                      color: OG_COLORS.bronze,
                    }}
                  >
                    {metric.label}
                  </div>
                  <div
                    style={{
                      display: "flex",
                      fontSize: metrics.length === 3 ? 24 : 28,
                      fontWeight: 700,
                      color: OG_COLORS.ink,
                    }}
                  >
                    {metric.value}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <div
              style={{
                display: "flex",
                flexDirection: "row",
                alignItems: "center",
                justifyContent: "space-between",
                borderTop: `1px solid ${OG_COLORS.border}`,
                paddingTop: 22,
              }}
            >
              <div
                style={{
                  display: "flex",
                  fontSize: 20,
                  fontWeight: 600,
                  color: OG_COLORS.pine,
                }}
              >
                {siteConfig.name} · {siteConfig.areaServed}
              </div>
              <div
                style={{
                  display: "flex",
                  fontSize: 18,
                  fontWeight: 600,
                  color: OG_COLORS.bronze,
                }}
              >
                Theo dõi dự án không làm phiền · Tư vấn chuyên sâu
              </div>
            </div>
          )}
        </div>
      </div>
    ),
    {
      ...socialImageSize,
      ...(options?.headers ? { headers: options.headers } : {}),
    },
  );
}
