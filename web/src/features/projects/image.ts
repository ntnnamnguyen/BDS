const FALLBACK_PROJECT_IMAGE = "/images/project-fallback.svg";
const STATIC_ALLOWED_REMOTE_HOSTS = new Set([
  "images.unsplash.com",
  "media.hanoiestate.vn",
  "res.cloudinary.com",
]);

function isAllowedRemoteHostname(hostname: string): boolean {
  if (STATIC_ALLOWED_REMOTE_HOSTS.has(hostname)) return true;
  if (hostname.endsWith(".r2.dev")) return true;

  for (const rawEnvUrl of [
    process.env.R2_PUBLIC_BASE_URL,
    process.env.NEXT_PUBLIC_SITE_URL,
  ]) {
    if (!rawEnvUrl?.trim()) continue;
    try {
      const configured = new URL(rawEnvUrl.trim());
      if (configured.protocol === "https:" && configured.hostname === hostname) {
        return true;
      }
    } catch {
      // Ignore malformed env URL.
    }
  }

  return false;
}

export function getProjectImageSource(source?: string | null): string {
  const value = source?.trim();
  if (!value) return FALLBACK_PROJECT_IMAGE;

  if (value.startsWith("/") && !value.startsWith("//")) return value;

  try {
    const url = new URL(value);
    if (url.protocol === "https:" && isAllowedRemoteHostname(url.hostname)) {
      return url.toString();
    }
  } catch {
    // Invalid or unsupported CMS URL: use the stable local placeholder.
  }

  return FALLBACK_PROJECT_IMAGE;
}
