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

function resolveOptionalExternalUrl(rawValue: string | null | undefined): string | null {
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

function resolveOptionalContactEmail(rawValue: string | null | undefined): string | null {
  const trimmed = rawValue?.trim().toLowerCase();
  if (!trimmed || trimmed.length > 254 || /[\r\n\s]/.test(trimmed)) {
    return null;
  }
  const atIndex = trimmed.indexOf("@");
  if (atIndex <= 0 || atIndex === trimmed.length - 1 || trimmed.indexOf("@", atIndex + 1) !== -1) {
    return null;
  }
  const domain = trimmed.slice(atIndex + 1);
  return domain.includes(".") ? trimmed : null;
}

const siteUrl = resolveSiteUrl();

export interface SocialLinkItem {
  id: "facebook" | "zalo";
  label: string;
  href: string;
  ariaLabel: string;
}

export interface SiteContactOverrideInput {
  phoneDisplay?: string | null;
  email?: string | null;
  zaloUrl?: string | null;
  facebookUrl?: string | null;
}

export interface ResolvedSiteContact {
  phoneDisplay: string;
  phoneRaw: string;
  phoneE164: string;
  telHref: string;
  email: string | null;
  mailtoHref: string | null;
  zaloUrl: string | null;
  facebookUrl: string | null;
  socialLinks: SocialLinkItem[];
}

const DEFAULT_SITE_NAME = "Hồ Sơ Chung Cư";
const DEFAULT_PHONE_DISPLAY = "0817 130 369";
const DEFAULT_PHONE_RAW = "0817130369";
const DEFAULT_PHONE_E164 = "+84817130369";
export const DEFAULT_CONTACT_EMAIL = "contact@hosochungcu.com";
const DEFAULT_ZALO_URL = `https://zalo.me/${DEFAULT_PHONE_RAW}`;

function normalizePhoneContact(rawDisplay: string | null | undefined): {
  phoneDisplay: string;
  phoneRaw: string;
  phoneE164: string;
  telHref: string;
} {
  const candidate = rawDisplay?.trim() || DEFAULT_PHONE_DISPLAY;
  const compact = candidate.replace(/[^\d+]/g, "");
  if (compact.length < 8) {
    return {
      phoneDisplay: DEFAULT_PHONE_DISPLAY,
      phoneRaw: DEFAULT_PHONE_RAW,
      phoneE164: DEFAULT_PHONE_E164,
      telHref: `tel:${DEFAULT_PHONE_RAW}`,
    };
  }
  const phoneRaw = compact;
  const phoneE164 = compact.startsWith("+")
    ? compact
    : compact.startsWith("0")
      ? `+84${compact.slice(1)}`
      : `+${compact}`;
  return {
    phoneDisplay: candidate,
    phoneRaw,
    phoneE164,
    telHref: `tel:${phoneRaw}`,
  };
}

/**
 * Builds normalized public contact channels from dynamic D1 settings, falling
 * back cleanly to environment defaults when unconfigured or omitted.
 */
export function buildResolvedSiteContact(
  overrides?: SiteContactOverrideInput | null,
): ResolvedSiteContact {
  const phone = normalizePhoneContact(overrides?.phoneDisplay);
  const envEmail =
    resolveOptionalContactEmail(process.env.NEXT_PUBLIC_CONTACT_EMAIL) ??
    DEFAULT_CONTACT_EMAIL;
  const envZaloUrl =
    resolveOptionalExternalUrl(process.env.NEXT_PUBLIC_SOCIAL_ZALO_URL) ??
    DEFAULT_ZALO_URL;
  const envFacebookUrl = resolveOptionalExternalUrl(
    process.env.NEXT_PUBLIC_SOCIAL_FACEBOOK_URL,
  );

  const email =
    overrides && "email" in overrides
      ? resolveOptionalContactEmail(overrides.email)
      : envEmail;
  const zaloUrl =
    overrides && "zaloUrl" in overrides
      ? resolveOptionalExternalUrl(overrides.zaloUrl)
      : envZaloUrl;
  const facebookUrl =
    overrides && "facebookUrl" in overrides
      ? resolveOptionalExternalUrl(overrides.facebookUrl)
      : envFacebookUrl;

  const socialLinks: SocialLinkItem[] = [];
  if (zaloUrl) {
    socialLinks.push({
      id: "zalo",
      label: `Zalo ${phone.phoneDisplay}`,
      href: zaloUrl,
      ariaLabel: `Nhắn Zalo ${DEFAULT_SITE_NAME} (${phone.phoneDisplay}, mở tab mới)`,
    });
  }
  if (facebookUrl) {
    socialLinks.push({
      id: "facebook",
      label: "Facebook",
      href: facebookUrl,
      ariaLabel: `Facebook ${DEFAULT_SITE_NAME} (mở tab mới)`,
    });
  }

  return {
    ...phone,
    email,
    mailtoHref: email ? `mailto:${email}` : null,
    zaloUrl,
    facebookUrl,
    socialLinks,
  };
}

const defaultResolvedContact = buildResolvedSiteContact();

export const siteConfig = {
  name: DEFAULT_SITE_NAME,
  author: "Nguyễn Thế Nam",
  locale: "vi_VN",
  language: "vi",
  url: siteUrl.origin,
  metadataBase: siteUrl,
  description:
    "Đối chiếu 6 mốc pháp lý gốc, thông số mặt bằng và Stress-Test dòng tiền chung cư Hà Nội — dữ liệu rõ ràng để người mua tự ra quyết định.",
  areaServed: "Hà Nội",
  contact: {
    phoneDisplay: defaultResolvedContact.phoneDisplay,
    phoneRaw: defaultResolvedContact.phoneRaw,
    phoneE164: defaultResolvedContact.phoneE164,
    telHref: defaultResolvedContact.telHref,
    email: defaultResolvedContact.email ?? DEFAULT_CONTACT_EMAIL,
    mailtoHref: defaultResolvedContact.mailtoHref ?? `mailto:${DEFAULT_CONTACT_EMAIL}`,
    zaloUrl: defaultResolvedContact.zaloUrl ?? DEFAULT_ZALO_URL,
  },
  social: {
    facebookUrl: defaultResolvedContact.facebookUrl,
    zaloUrl: defaultResolvedContact.zaloUrl ?? DEFAULT_ZALO_URL,
  },
} as const;

export function getConfiguredSocialLinks(): SocialLinkItem[] {
  return defaultResolvedContact.socialLinks;
}

export function safeAbsoluteHttpUrl(path: string): string | null {
  const trimmed = path.trim();
  if (
    !trimmed ||
    /[\u0000-\u001f\u007f]/.test(trimmed) ||
    /^[\\/]{2}|^\\/.test(trimmed)
  ) {
    return null;
  }

  try {
    const isExplicitHttp = /^https?:\/\//i.test(trimmed);
    const url = isExplicitHttp
      ? new URL(trimmed)
      : new URL(trimmed, siteConfig.metadataBase);

    if (url.protocol !== "http:" && url.protocol !== "https:") {
      return null;
    }

    if (!isExplicitHttp && url.origin !== siteConfig.metadataBase.origin) {
      return null;
    }

    return url.toString();
  } catch {
    return null;
  }
}

export function absoluteUrl(path = "/"): string {
  const url = safeAbsoluteHttpUrl(path);
  if (!url) throw new Error(`Không thể tạo public URL hợp lệ từ path: ${path}`);
  return url;
}
