export const MAX_MEDIA_FILE_SIZE_BYTES = 15 * 1024 * 1024;

/** Checks whether a media URL or data URI represents a PDF document. */
export function isPdfMediaUrl(url: string): boolean {
  const clean = url.split("?")[0]?.toLowerCase() ?? "";
  return clean.endsWith(".pdf") || url.startsWith("data:application/pdf");
}

/** Checks whether a media URL can be safely previewed in an `<img>` element. */
export function isPreviewableImageUrl(url: string): boolean {
  const trimmed = url.trim();
  if (!trimmed || isPdfMediaUrl(trimmed)) return false;
  if (trimmed.startsWith("data:image/")) return true;
  if (trimmed.startsWith("/api/media/")) return true;
  const clean = trimmed.split("?")[0]?.toLowerCase() ?? "";
  return (
    /\.(jpe?g|png|webp|avif|gif|bmp)$/.test(clean) ||
    trimmed.includes("images.unsplash.com")
  );
}

/** Rejects SVG uploads by MIME type or extension on both client and server. */
export function isSvgFile(file: { type?: string; name?: string }): boolean {
  const mime = (file.type ?? "").trim().toLowerCase();
  const name = (file.name ?? "").trim().toLowerCase();
  return mime === "image/svg+xml" || name.endsWith(".svg");
}
