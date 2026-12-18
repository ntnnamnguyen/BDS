export type AllowedMediaMimeType =
  | "image/jpeg"
  | "image/png"
  | "image/webp"
  | "image/avif"
  | "image/gif"
  | "application/pdf";

export interface ImageDimensions {
  width: number;
  height: number;
}

const AVIF_BRANDS = new Set(["avif", "avis", "mif1", "msf1"]);

function isJpegSignature(buffer: Buffer): boolean {
  return (
    buffer.length >= 3 &&
    buffer[0] === 0xff &&
    buffer[1] === 0xd8 &&
    buffer[2] === 0xff
  );
}

function isPngSignature(buffer: Buffer): boolean {
  return (
    buffer.length >= 8 &&
    buffer[0] === 0x89 &&
    buffer[1] === 0x50 &&
    buffer[2] === 0x4e &&
    buffer[3] === 0x47 &&
    buffer[4] === 0x0d &&
    buffer[5] === 0x0a &&
    buffer[6] === 0x1a &&
    buffer[7] === 0x0a
  );
}

function isGifSignature(buffer: Buffer): boolean {
  if (buffer.length < 6) return false;
  const header = buffer.subarray(0, 6).toString("ascii");
  return header === "GIF87a" || header === "GIF89a";
}

function isWebpSignature(buffer: Buffer): boolean {
  return (
    buffer.length >= 12 &&
    buffer.subarray(0, 4).toString("ascii") === "RIFF" &&
    buffer.subarray(8, 12).toString("ascii") === "WEBP"
  );
}

function isAvifSignature(buffer: Buffer): boolean {
  if (
    buffer.length < 12 ||
    buffer.subarray(4, 8).toString("ascii") !== "ftyp"
  ) {
    return false;
  }

  const majorBrand = buffer.subarray(8, 12).toString("ascii");
  if (AVIF_BRANDS.has(majorBrand)) return true;

  for (
    let offset = 16;
    offset + 4 <= Math.min(buffer.length, 64);
    offset += 4
  ) {
    const compatible = buffer.subarray(offset, offset + 4).toString("ascii");
    if (AVIF_BRANDS.has(compatible)) return true;
  }
  return false;
}

function isPdfSignature(buffer: Buffer): boolean {
  if (buffer.length < 5) return false;
  const headText = buffer
    .subarray(0, Math.min(buffer.length, 64))
    .toString("latin1");
  return headText.replace(/^\uFEFF/, "").trimStart().startsWith("%PDF-");
}

const MAGIC_SIGNATURE_DETECTORS: ReadonlyArray<
  readonly [AllowedMediaMimeType, (buffer: Buffer) => boolean]
> = [
  ["image/jpeg", isJpegSignature],
  ["image/png", isPngSignature],
  ["image/gif", isGifSignature],
  ["image/webp", isWebpSignature],
  ["image/avif", isAvifSignature],
  ["application/pdf", isPdfSignature],
];

/**
 * Inspects file magic bytes and returns the matching allowed MIME type, or `null` if unknown.
 */
export function detectMagicMimeType(
  buffer: Buffer,
): AllowedMediaMimeType | null {
  for (const [mimeType, matches] of MAGIC_SIGNATURE_DETECTORS) {
    if (matches(buffer)) return mimeType;
  }
  return null;
}

/**
 * Returns true if the declared MIME type or initial payload bytes indicate an SVG document.
 */
export function looksLikeSvgPayload(
  buffer: Buffer,
  declaredMime?: string,
): boolean {
  if (declaredMime?.toLowerCase().includes("svg")) return true;
  const sample = buffer
    .subarray(0, Math.min(buffer.length, 512))
    .toString("utf8")
    .trimStart()
    .toLowerCase();
  return (
    sample.startsWith("<svg") ||
    (sample.startsWith("<?xml") && sample.includes("<svg"))
  );
}

function extractPngDimensions(buffer: Buffer): ImageDimensions | null {
  if (buffer.length < 24) return null;
  if (buffer.subarray(12, 16).toString("ascii") !== "IHDR") return null;
  return {
    width: buffer.readUInt32BE(16),
    height: buffer.readUInt32BE(20),
  };
}

function extractGifDimensions(buffer: Buffer): ImageDimensions | null {
  if (buffer.length < 10) return null;
  return {
    width: buffer.readUInt16LE(6),
    height: buffer.readUInt16LE(8),
  };
}

function isJpegSofMarker(marker: number): boolean {
  return (
    (marker >= 0xc0 && marker <= 0xc3) ||
    (marker >= 0xc5 && marker <= 0xc7) ||
    (marker >= 0xc9 && marker <= 0xcb) ||
    (marker >= 0xcd && marker <= 0xcf)
  );
}

function extractJpegDimensions(buffer: Buffer): ImageDimensions | null {
  let offset = 2;
  while (offset + 4 <= buffer.length) {
    if (buffer[offset] !== 0xff) {
      offset += 1;
      continue;
    }
    const marker = buffer[offset + 1];
    if (marker === undefined) break;
    if (
      marker === 0xd8 ||
      marker === 0xd9 ||
      (marker >= 0xd0 && marker <= 0xd7)
    ) {
      offset += 2;
      continue;
    }
    if (offset + 4 > buffer.length) break;
    const segmentLength = buffer.readUInt16BE(offset + 2);
    if (segmentLength < 2 || offset + 2 + segmentLength > buffer.length) break;

    if (isJpegSofMarker(marker) && offset + 9 <= buffer.length) {
      return {
        height: buffer.readUInt16BE(offset + 5),
        width: buffer.readUInt16BE(offset + 7),
      };
    }
    offset += 2 + segmentLength;
  }
  return null;
}

function extractWebpDimensions(buffer: Buffer): ImageDimensions | null {
  if (buffer.length < 16) return null;
  const chunkHeader = buffer.subarray(12, 16).toString("ascii");

  if (chunkHeader === "VP8X" && buffer.length >= 30) {
    return {
      width: 1 + buffer.readUIntLE(24, 3),
      height: 1 + buffer.readUIntLE(27, 3),
    };
  }
  if (chunkHeader === "VP8 " && buffer.length >= 30) {
    return {
      width: buffer.readUInt16LE(26) & 0x3fff,
      height: buffer.readUInt16LE(28) & 0x3fff,
    };
  }
  if (chunkHeader === "VP8L" && buffer.length >= 25) {
    const bits = buffer.readUInt32LE(21);
    return {
      width: (bits & 0x3fff) + 1,
      height: ((bits >> 14) & 0x3fff) + 1,
    };
  }
  return null;
}

const IMAGE_DIMENSION_EXTRACTORS: Partial<
  Record<AllowedMediaMimeType, (buffer: Buffer) => ImageDimensions | null>
> = {
  "image/png": extractPngDimensions,
  "image/gif": extractGifDimensions,
  "image/jpeg": extractJpegDimensions,
  "image/webp": extractWebpDimensions,
};

/**
 * Extracts pixel width and height for supported raster image formats.
 */
export function extractImageDimensions(
  buffer: Buffer,
  mimeType: AllowedMediaMimeType,
): ImageDimensions | null {
  const extractor = IMAGE_DIMENSION_EXTRACTORS[mimeType];
  return extractor ? extractor(buffer) : null;
}

/**
 * Estimates page count of a PDF buffer by counting `/Type /Page` markers.
 */
export function extractPdfPageCount(buffer: Buffer): number | null {
  const text = buffer.toString("latin1");
  const matches = text.match(/\/Type\s*\/Page\b(?!s)/g);
  return matches && matches.length > 0 ? matches.length : null;
}
