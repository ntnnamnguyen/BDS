import { siteConfig } from "@/config/site";

/**
 * Hồ Sơ Chung Cư — Gallery Pine & Bronze Light Mode palette
 * Single Source of Truth for PDF A4, PNG summary cards, and OG images.
 * PDFs and exported artifacts always render in Light Mode regardless of app theme.
 */
export const EXPORT_PALETTE = {
  card: "#FFFFFF",
  canvas: "#F5F3EE",
  surface: "#ECE9E2",
  border: "#DED9CE",
  ink: "#161817",
  body: "#4F4C46",
  muted: "#66625B",
  pine: "#183930",
  pineMuted: "#234E42",
  pineTint: "#E8F0ED",
  pineBorder: "#C4D6CE",
  onPine: "#FFFFFF",
  onPineSoft: "#DDE6E2",
  bronze: "#8E6338",
  bronzeText: "#6B4723",
  safeBg: "#EEF7F2",
  safeText: "#1D6E42",
  safeBorder: "#C3DFD0",
  warnBg: "#FCF6EC",
  warnText: "#A15C18",
  warnBorder: "#E8D4B2",
  riskBg: "#FDF0F2",
  riskText: "#A62639",
  riskBorder: "#F5C7CE",
} as const;

export const EXPORT_BRAND = {
  name: siteConfig.name,
  author: siteConfig.author,
  phoneDisplay: siteConfig.contact.phoneDisplay,
  areaServed: siteConfig.areaServed,
  url: siteConfig.url,
  domainLabel: siteConfig.metadataBase.hostname,
  filePrefix: "ho-so-chung-cu",
  tagline: "Khảo sát thực địa · Pháp lý & Dòng tiền chung cư Hà Nội",
  disclaimerShort:
    "Tài liệu tóm tắt tham khảo độc lập — không phải cam kết lợi nhuận.",
  disclaimerFull:
    "Tài liệu được tổng hợp từ dữ liệu công khai và mô hình stress-test tại thời điểm xuất. Người mua cần đối chiếu hồ sơ pháp lý gốc, hợp đồng mua bán và biểu lãi suất hiện hành của ngân hàng trước khi ra quyết định.",
  footerLine: `${siteConfig.metadataBase.hostname} · ${siteConfig.author} · ${siteConfig.contact.phoneDisplay}`,
} as const;

/** Editorial v4 geometry scale (0px sharp / 4px card & control). */
export const EXPORT_RADIUS = {
  radiusSharp: 0,
  radiusCard: 4,
} as const;

export type ExportFileKind =
  | "article"
  | "comparison"
  | "quote"
  | "analysis"
  | "project"
  | "summary";

const EXPORT_KIND_SLUGS: Record<ExportFileKind, string> = {
  article: "bai-viet",
  comparison: "so-sanh",
  quote: "phieu-tinh-gia",
  analysis: "phan-tich",
  project: "du-an",
  summary: "tom-tat",
};

function toSafeAsciiSlug(raw: string): string {
  const normalized = raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .replace(/^(?:hanoi-estate-|the-nam-|ho-so-chung-cu-)+/, "");

  const truncated = normalized.slice(0, 80).replace(/-+$/g, "");
  return truncated || "tai-lieu";
}

/**
 * Generates a consistent export file name with the `ho-so-chung-cu-` brand prefix,
 * Vietnamese-safe ASCII lowercase slug, and never emits legacy `hanoi-estate-`.
 */
export function buildExportFileName(
  kind: ExportFileKind,
  slug: string,
  ext: "pdf" | "png",
): string {
  const kindSlug = EXPORT_KIND_SLUGS[kind];
  const safeSlug = toSafeAsciiSlug(slug);
  return `${EXPORT_BRAND.filePrefix}-${kindSlug}-${safeSlug}.${ext}`;
}
