const DEFAULT_SITE_URL = "https://hanoiestate.vn";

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

export const siteConfig = {
  name: "Thế Nam Advisory",
  locale: "vi_VN",
  language: "vi",
  url: siteUrl.origin,
  metadataBase: siteUrl,
  description:
    "Thẩm định độc lập, công tâm pháp lý và dòng tiền bất động sản Hà Nội — cung cấp công cụ ra quyết định, theo dõi dự án không làm phiền và tư vấn chuyên sâu.",
  areaServed: "Hà Nội",
  social: {
    facebookUrl: resolveOptionalExternalUrl(
      process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK_URL,
    ),
    zaloUrl: resolveOptionalExternalUrl(
      process.env.NEXT_PUBLIC_SOCIAL_ZALO_URL,
    ),
  },
} as const;

export function getConfiguredSocialLinks(): SocialLinkItem[] {
  const links: SocialLinkItem[] = [];
  if (siteConfig.social.zaloUrl) {
    links.push({
      id: "zalo",
      label: "Zalo",
      href: siteConfig.social.zaloUrl,
      ariaLabel: "Nhắn Zalo Thế Nam Advisory (mở tab mới)",
    });
  }
  if (siteConfig.social.facebookUrl) {
    links.push({
      id: "facebook",
      label: "Facebook",
      href: siteConfig.social.facebookUrl,
      ariaLabel: "Facebook Thế Nam Advisory (mở tab mới)",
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
