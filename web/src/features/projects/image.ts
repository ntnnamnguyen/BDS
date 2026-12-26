const FALLBACK_PROJECT_IMAGE = "/images/project-fallback.svg";
const STATIC_ALLOWED_REMOTE_HOSTS = new Set([
  "images.unsplash.com",
  "media.hosochungcu.com",
  "res.cloudinary.com",
]);

function isAllowedRemoteHostname(hostname: string): boolean {
  if (STATIC_ALLOWED_REMOTE_HOSTS.has(hostname)) return true;
  if (hostname.endsWith(".r2.dev")) return true;

  for (const rawEnvUrl of [
    process.env.NEXT_PUBLIC_R2_PUBLIC_BASE_URL,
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

interface CollectProjectPreviewImagesInput {
  thumbnailUrl?: string | null;
  blocks?: unknown;
  maxCount?: number;
}

export function collectProjectPreviewImages({
  thumbnailUrl,
  blocks,
  maxCount = 5,
}: CollectProjectPreviewImagesInput): string[] {
  const limit = Math.max(1, maxCount);
  const images: string[] = [];
  const seen = new Set<string>();

  const pushUnique = (rawUrl?: string | null) => {
    if (images.length >= limit) return;
    if (!rawUrl?.trim()) return;
    const normalized = getProjectImageSource(rawUrl);
    if (normalized === FALLBACK_PROJECT_IMAGE || seen.has(normalized)) return;
    seen.add(normalized);
    images.push(normalized);
  };

  pushUnique(thumbnailUrl);

  if (Array.isArray(blocks)) {
    for (const block of blocks) {
      if (images.length >= limit) break;
      if (!block || typeof block !== "object") continue;
      const record = block as { type?: unknown; data?: { images?: unknown } };
      if (record.type !== "IMAGE_GALLERY") continue;
      const galleryImages = Array.isArray(record.data?.images)
        ? record.data.images
        : [];
      for (const item of galleryImages) {
        if (images.length >= limit) break;
        if (!item || typeof item !== "object") continue;
        const url = (item as { url?: unknown }).url;
        if (typeof url === "string") {
          pushUnique(url);
        }
      }
    }
  }

  return images.length > 0 ? images : [FALLBACK_PROJECT_IMAGE];
}
