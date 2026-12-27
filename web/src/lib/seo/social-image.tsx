import { EXPORT_BRAND } from "@/lib/export/brand-contract";

export const STATIC_OG_IMAGE_PATH = "/og-share-card.png";

export const socialImageAlt = `${EXPORT_BRAND.name} — Hồ sơ pháp lý & công cụ mua chung cư Hà Nội`;

export const socialImageSize = {
  width: 1200,
  height: 630,
};

export interface SocialImageMetric {
  label: string;
  value: string;
}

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

/**
 * Returns the static 1200x630 OG card path so Cloudflare Workers Free does not
 * bundle or execute `resvg.wasm` / `hb.wasm` at request time.
 */
export function buildOgImagePath(options?: {
  title?: string;
  subtitle?: string;
  badge?: string;
  metrics?: readonly SocialImageMetric[];
}): string {
  void options;
  return STATIC_OG_IMAGE_PATH;
}
