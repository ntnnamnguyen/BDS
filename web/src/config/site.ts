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

const siteUrl = resolveSiteUrl();

export const siteConfig = {
  name: "Thế Nam Advisory",
  locale: "vi_VN",
  language: "vi",
  url: siteUrl.origin,
  metadataBase: siteUrl,
  description:
    "Phân tích pháp lý, dòng tiền và kịch bản rủi ro cho bất động sản Hà Nội trước khi đưa ra quyết định đầu tư.",
  areaServed: "Hà Nội",
} as const;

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
