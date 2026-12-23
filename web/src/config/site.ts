const DEFAULT_SITE_URL = "https://hosochungcu.com";

function resolveSiteUrl(): URL {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const candidate = configuredUrl || DEFAULT_SITE_URL;

  let url: URL;
  try {
    url = new URL(candidate);
  } catch {
    throw new Error("NEXT_PUBLIC_SITE_URL phải là một URL HTTP(S) hợp lệ.");
  }

  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("NEXT_PUBLIC_SITE_URL chỉ hỗ trợ giao thức HTTP(S).");
  }

  if (process.env.NODE_ENV === "production" && url.protocol !== "https:") {
    throw new Error("NEXT_PUBLIC_SITE_URL phải dùng HTTPS trong production.");
  }

  url.username = "";
  url.password = "";
  url.search = "";
  url.hash = "";
  url.pathname = "/";
  return url;
}

function resolveOptionalExternalUrl(rawValue: string | undefined): string | null {
  const trimmed = rawValue?.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === "http:" || parsed.protocol === "https:"
      ? parsed.toString()
      : null;
  } catch {
    return null;
  }
}

const siteUrl = resolveSiteUrl();

export interface SocialLinkItem {
  id: "facebook" | "zalo";
  label: string;
  href: string;
  ariaLabel: string;
}

const DEFAULT_PHONE_DISPLAY = "0817 130 369";
const DEFAULT_PHONE_RAW = "0817130369";
const DEFAULT_PHONE_E164 = "+84817130369";
const DEFAULT_ZALO_URL = `https://zalo.me/${DEFAULT_PHONE_RAW}`;

const resolvedZaloUrl =
  resolveOptionalExternalUrl(process.env.NEXT_PUBLIC_SOCIAL_ZALO_URL) ??
  DEFAULT_ZALO_URL;

export const siteConfig = {
  name: "Hồ Sơ Chung Cư",
  author: "Nguyễn Thế Nam",
  locale: "vi_VN",
  language: "vi",
  url: siteUrl.origin,
  metadataBase: siteUrl,
  description:
    "Khảo sát thực địa, đối chiếu 6 mốc pháp lý gốc và Stress-Test dòng tiền chung cư Hà Nội — dữ liệu rõ ràng để người mua tự ra quyết định.",
  areaServed: "Hà Nội",
  contact: {
    phoneDisplay: DEFAULT_PHONE_DISPLAY,
    phoneRaw: DEFAULT_PHONE_RAW,
    phoneE164: DEFAULT_PHONE_E164,
    telHref: `tel:${DEFAULT_PHONE_RAW}`,
    zaloUrl: resolvedZaloUrl,
  },
  social: {
    facebookUrl: resolveOptionalExternalUrl(
      process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK_URL,
    ),
    zaloUrl: resolvedZaloUrl,
  },
} as const;

export function getConfiguredSocialLinks(): SocialLinkItem[] {
  const links: SocialLinkItem[] = [];
  if (siteConfig.social.zaloUrl) {
    links.push({
      id: "zalo",
      label: `Zalo ${siteConfig.contact.phoneDisplay}`,
      href: siteConfig.social.zaloUrl,
      ariaLabel: `Nhắn Zalo ${siteConfig.name} (${siteConfig.contact.phoneDisplay}, mở tab mới)`,
    });
  }
  if (siteConfig.social.facebookUrl) {
    links.push({
      id: "facebook",
      label: "Facebook",
      href: siteConfig.social.facebookUrl,
      ariaLabel: `Facebook ${siteConfig.name} (mở tab mới)`,
    });
  }
  return links;
}

export function safeAbsoluteHttpUrl(path: string): string | null {
  try {
    const url = new URL(path, siteConfig.metadataBase);
    return url.protocol === "http:" || url.protocol === "https:"
      ? url.toString()
      : null;
  } catch {
    return null;
  }
}

export function absoluteUrl(path = "/"): string {
  const url = safeAbsoluteHttpUrl(path);
  if (!url) throw new Error(`Không thể tạo public URL hợp lệ từ path: ${path}`);
  return url;
}
