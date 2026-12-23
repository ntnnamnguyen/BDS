export type ResponsiveImagePreset = "thumb" | "card" | "hero" | "original";

export const IMAGE_PRESET_WIDTHS = {
  thumb: [480],
  card: [480, 960],
  hero: [480, 960, 1920],
  original: [],
} as const;

export const IMAGE_PRESET_QUALITY = {
  thumb: 75,
  card: 82,
  hero: 85,
  original: 100,
} as const;

export interface ResponsiveImageAttrs {
  src: string;
  srcSet: string | undefined;
  sizes: string | undefined;
  fallbackSrc: string;
  transformed: boolean;
}

const NON_TRANSFORMABLE_EXTENSIONS = [".svg", ".pdf", ".gif"] as const;
const CF_IMAGE_PATH_PREFIX = "/cdn-cgi/image/";

function resolveConfiguredR2BaseUrl(override?: string): string | undefined {
  const candidates = [
    override,
    process.env.NEXT_PUBLIC_R2_PUBLIC_BASE_URL,
    process.env.R2_PUBLIC_BASE_URL,
  ];

  for (const candidate of candidates) {
    const trimmed = candidate?.trim();
    if (trimmed) return trimmed;
  }

  return undefined;
}

/**
 * Kill-switch for Cloudflare Image Transformations (`NEXT_PUBLIC_CF_IMAGE_TRANSFORM_ENABLED`).
 * Defaults to `false` unless explicitly set to `"true"`.
 */
export function isCloudflareTransformEnabled(): boolean {
  return process.env.NEXT_PUBLIC_CF_IMAGE_TRANSFORM_ENABLED === "true";
}

/**
 * Returns `true` only for HTTPS URLs served from the configured R2 Custom Domain
 * (same Cloudflare Zone) that are safe to pass through `/cdn-cgi/image/`.
 */
export function isTransformableMediaUrl(
  src: string,
  options?: { r2BaseUrl?: string },
): boolean {
  const trimmed = src.trim();
  if (!trimmed) return false;

  const rawBaseUrl = resolveConfiguredR2BaseUrl(options?.r2BaseUrl);
  if (!rawBaseUrl) return false;

  let parsedSrc: URL;
  let parsedBase: URL;
  try {
    parsedSrc = new URL(trimmed);
    parsedBase = new URL(rawBaseUrl);
  } catch {
    return false;
  }

  if (parsedSrc.protocol !== "https:") return false;
  if (parsedBase.protocol !== "https:") return false;

  if (
    parsedSrc.origin !== parsedBase.origin ||
    parsedSrc.hostname.toLowerCase() !== parsedBase.hostname.toLowerCase()
  ) {
    return false;
  }

  const lowerHostname = parsedSrc.hostname.toLowerCase();
  if (lowerHostname.endsWith(".r2.dev") || lowerHostname === "r2.dev") {
    return false;
  }

  const lowerPathname = parsedSrc.pathname.toLowerCase();
  if (lowerPathname.startsWith(CF_IMAGE_PATH_PREFIX)) return false;

  if (NON_TRANSFORMABLE_EXTENSIONS.some((ext) => lowerPathname.endsWith(ext))) {
    return false;
  }

  return true;
}

/**
 * Builds a bounded Cloudflare Image Transformation URL with `onerror=redirect`
 * so quota exhaustion (`9422`) falls back cleanly to the original R2 object.
 */
export function buildCloudflareImageUrl(
  src: string,
  opts: { width: number; quality: number },
): string {
  const parsed = new URL(src.trim());
  const width = Math.max(1, Math.round(opts.width));
  const quality = Math.min(100, Math.max(1, Math.round(opts.quality)));

  return `${parsed.origin}${CF_IMAGE_PATH_PREFIX}width=${width},quality=${quality},format=auto,fit=scale-down,onerror=redirect${parsed.pathname}${parsed.search}`;
}

/**
 * Resolves `src`, `srcSet`, `sizes`, and `fallbackSrc` according to the active preset,
 * kill-switch, and R2 Custom Domain eligibility guard.
 */
export function buildResponsiveImageAttrs(
  src: string,
  options?: {
    preset?: ResponsiveImagePreset;
    sizes?: string;
    enabled?: boolean;
    r2BaseUrl?: string;
  },
): ResponsiveImageAttrs {
  const preset = options?.preset ?? "card";
  const enabled = options?.enabled ?? isCloudflareTransformEnabled();

  if (
    !src ||
    preset === "original" ||
    !enabled ||
    !isTransformableMediaUrl(src, { r2BaseUrl: options?.r2BaseUrl })
  ) {
    return {
      src,
      srcSet: undefined,
      sizes: undefined,
      fallbackSrc: src,
      transformed: false,
    };
  }

  const widths = IMAGE_PRESET_WIDTHS[preset];
  const quality = IMAGE_PRESET_QUALITY[preset];
  const entries = widths.map((width) => ({
    width,
    url: buildCloudflareImageUrl(src, { width, quality }),
  }));
  const primaryEntry = entries[entries.length - 1];
  if (!primaryEntry) {
    return {
      src,
      srcSet: undefined,
      sizes: undefined,
      fallbackSrc: src,
      transformed: false,
    };
  }

  return {
    src: primaryEntry.url,
    srcSet: entries.map((entry) => `${entry.url} ${entry.width}w`).join(", "),
    sizes: options?.sizes,
    fallbackSrc: src,
    transformed: true,
  };
}
