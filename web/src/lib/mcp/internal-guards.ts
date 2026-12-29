import { findDuplicateSingletonBlock } from "@/features/projects/block-constraints";
import { ApiError } from "@/lib/api/errors";
import type { AdminActorProfile } from "@/lib/rbac";
import { MAX_LLMS_FULL_ARTICLE_CHARS } from "@/lib/seo/geo-markdown";

export const MIN_MCP_TOKEN_LENGTH = 32;
export const MAX_MCP_BODY_BYTES = 512 * 1024;
export const MCP_INTERNAL_ACTOR_ID = "mcp-internal-agent";
export const MCP_INTERNAL_ACTOR_EMAIL = "mcp-agent@internal.hosochungcu.com";

export const FORBIDDEN_MCP_PROJECT_BLOCK_TYPES: ReadonlySet<string> = new Set([
  "HERO",
  "RICH_TEXT",
  "RELATED_PROJECTS",
]);

const URL_FIELD_NAMES: ReadonlySet<string> = new Set([
  "thumbnailUrl",
  "legalSourceUrl",
  "sourceUrl",
  "sourceDocumentUrl",
  "policyFileUrl",
  "url",
  "src",
  "image",
  "cover",
  "coverUrl",
]);

const SVG_DATA_URI_PATTERN = /^data:image\/svg\+xml/i;
const SVG_URL_EXTENSION_PATTERN = /\.svg(?:$|[?#])/i;
const SYSTEM_FALLBACK_SVG_PATH = "/images/project-fallback.svg";

const ASCII_BOX_DRAWING_PATTERN = /(?:┌─|└─|├──|└──|│\s)/;
const MERMAID_FENCE_PATTERN = /^```mermaid\b/im;
const H1_HEADING_PATTERN = /^#\s+\S/;
const H2_HEADING_PATTERN = /^##\s+\S/;
const INTERNAL_LINK_PATTERN =
  /\]\(\/(?:projects\/|analysis|methodology|projects\/compare)/;
const MARKDOWN_IMAGE_PATTERN = /!\[[^\]]*]\(([^)\s]+)(?:\s+"[^"]*")?\)/g;
const HTML_IMAGE_TAG_PATTERN =
  /<(?:SafeImage|ImageGallery|img)\b[^>]*>/gi;
const ATTR_EXTRACT_PATTERN =
  /([a-zA-Z0-9_-]+)\s*=\s*(?:'([\s\S]*?)'|"([\s\S]*?)")/g;
const CHART_ENGINE_TAG_PATTERN = /<ChartEngine\b([\s\S]*?)\/>/gi;

export function sanitizeMcpClientName(
  rawHeader: string | null | undefined,
): string | null {
  if (!rawHeader) return null;
  const cleaned = rawHeader
    .replace(/[^a-zA-Z0-9._ -]/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .slice(0, 40)
    .trim();
  return cleaned || null;
}

/**
 * Always locks the MCP agent actor to `EDITOR` role regardless of caller headers or payload.
 */
export function buildInternalMcpActor(
  rawClientName?: string | null,
): AdminActorProfile {
  const cleanName = sanitizeMcpClientName(rawClientName);
  return {
    id: MCP_INTERNAL_ACTOR_ID,
    email: MCP_INTERNAL_ACTOR_EMAIL,
    name: cleanName ? `MCP Agent (${cleanName})` : "MCP Agent",
    role: "EDITOR",
  };
}

export function timingSafeEqualBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i += 1) {
    diff |= (a[i] ?? 0) ^ (b[i] ?? 0);
  }
  return diff === 0;
}

async function sha256Bytes(value: string): Promise<Uint8Array> {
  const encoded = new TextEncoder().encode(value);
  const digest = await crypto.subtle.digest("SHA-256", encoded);
  return new Uint8Array(digest);
}

export async function verifyBearerTokenConstantTime(
  authHeader: string | null | undefined,
  expectedToken: string,
): Promise<{ ok: true } | { ok: false; reason: string }> {
  const normalizedExpected = expectedToken.trim();
  if (normalizedExpected.length < MIN_MCP_TOKEN_LENGTH) {
    return { ok: false, reason: "MCP_INTERNAL_NOT_CONFIGURED" };
  }

  if (!authHeader) {
    return { ok: false, reason: "MISSING_AUTHORIZATION_HEADER" };
  }

  const match = /^Bearer\s+(.+)$/i.exec(authHeader.trim());
  if (!match || !match[1]?.trim()) {
    return { ok: false, reason: "INVALID_BEARER_FORMAT" };
  }

  const providedToken = match[1].trim();
  const [expectedHash, providedHash] = await Promise.all([
    sha256Bytes(normalizedExpected),
    sha256Bytes(providedToken),
  ]);

  if (!timingSafeEqualBytes(expectedHash, providedHash)) {
    return { ok: false, reason: "INVALID_BEARER_TOKEN" };
  }

  return { ok: true };
}

export function isAllowedMcpOrigin(
  originHeader: string | null | undefined,
  configuredSiteUrl: string,
  isProduction: boolean,
): boolean {
  if (!originHeader || !originHeader.trim()) {
    return true;
  }

  try {
    const incoming = new URL(originHeader.trim());
    const allowedSite = new URL(configuredSiteUrl);
    if (incoming.origin === allowedSite.origin) {
      return true;
    }
    if (
      !isProduction &&
      (incoming.protocol === "http:" || incoming.protocol === "https:") &&
      (incoming.hostname === "localhost" || incoming.hostname === "127.0.0.1")
    ) {
      return true;
    }
    return false;
  } catch {
    return false;
  }
}

export function isJsonContentType(
  contentTypeHeader: string | null | undefined,
): boolean {
  if (!contentTypeHeader) return false;
  const mediaType = contentTypeHeader.split(";", 1)[0]?.trim().toLowerCase();
  return mediaType === "application/json";
}

export function assertDraftOnlyStatus(
  status: string,
  entityLabel: string,
): void {
  if (status !== "DRAFT") {
    throw new ApiError(
      `Chỉ được phép chỉnh sửa ${entityLabel} ở trạng thái DRAFT qua Internal MCP (hiện tại: ${status}).`,
      {
        status: 403,
        code: "MCP_DRAFT_ONLY_VIOLATION",
        details: { currentStatus: status },
      },
    );
  }
}

export function isForbiddenSvgImageUrl(
  value: string | null | undefined,
  options?: { allowSystemFallback?: boolean },
): boolean {
  if (typeof value !== "string") return false;
  const trimmed = value.trim();
  if (!trimmed) return false;
  if (options?.allowSystemFallback && trimmed === SYSTEM_FALLBACK_SVG_PATH) {
    return false;
  }
  return (
    SVG_DATA_URI_PATTERN.test(trimmed) ||
    SVG_URL_EXTENSION_PATTERN.test(trimmed)
  );
}

function scanUrlFieldsForSvg(
  node: unknown,
  pathPrefix: string,
  options?: { allowSystemFallback?: boolean },
): string[] {
  const hits: string[] = [];
  if (Array.isArray(node)) {
    node.forEach((item, index) => {
      hits.push(...scanUrlFieldsForSvg(item, `${pathPrefix}[${index}]`, options));
    });
    return hits;
  }
  if (typeof node !== "object" || node === null) {
    return hits;
  }
  for (const [key, value] of Object.entries(node as Record<string, unknown>)) {
    const nextPath = pathPrefix ? `${pathPrefix}.${key}` : key;
    if (
      typeof value === "string" &&
      URL_FIELD_NAMES.has(key) &&
      isForbiddenSvgImageUrl(value, options)
    ) {
      hits.push(`${nextPath}: ${value}`);
    } else if (key === "images" && Array.isArray(value)) {
      value.forEach((item, index) => {
        if (
          typeof item === "string" &&
          isForbiddenSvgImageUrl(item, options)
        ) {
          hits.push(`${nextPath}[${index}]: ${item}`);
        } else if (typeof item === "object" && item !== null) {
          hits.push(
            ...scanUrlFieldsForSvg(item, `${nextPath}[${index}]`, options),
          );
        }
      });
    } else if (typeof value === "object" && value !== null) {
      hits.push(...scanUrlFieldsForSvg(value, nextPath, options));
    }
  }
  return hits;
}

export function assertNoForbiddenProjectBlocksOrSvg(
  blocks: readonly { type: string; data?: unknown }[],
  metadata?: Record<string, unknown> | null,
): void {
  for (let i = 0; i < blocks.length; i += 1) {
    const block = blocks[i];
    if (block && FORBIDDEN_MCP_PROJECT_BLOCK_TYPES.has(block.type)) {
      throw new ApiError(
        `Block '${block.type}' là legacy không được phép tạo/sửa qua Internal MCP (blocks[${i}]).`,
        {
          status: 400,
          code: "MCP_FORBIDDEN_BLOCK_TYPE",
          details: { blockType: block.type, index: i },
        },
      );
    }
  }

  const duplicateSingleton = findDuplicateSingletonBlock(blocks);
  if (duplicateSingleton) {
    throw new ApiError(
      `Block '${duplicateSingleton.blockType}' là loại chỉ xuất hiện tối đa 1 lần trên mỗi dự án (trùng với blocks[${duplicateSingleton.firstIndex}] tại blocks[${duplicateSingleton.duplicateIndex}]). Hãy cập nhật block hiện có thay vì tạo thêm.`,
      {
        status: 400,
        code: "MCP_DUPLICATE_SINGLETON_BLOCK",
        details: duplicateSingleton,
      },
    );
  }

  const svgHits = [
    ...(metadata
      ? scanUrlFieldsForSvg(metadata, "metadata", { allowSystemFallback: true })
      : []),
    ...scanUrlFieldsForSvg(blocks, "blocks", { allowSystemFallback: true }),
  ];

  if (svgHits.length > 0) {
    throw new ApiError(
      "Tuyệt đối không cho phép ảnh SVG hoặc data:image/svg+xml trong dữ liệu dự án.",
      {
        status: 400,
        code: "MCP_SVG_FORBIDDEN",
        details: { paths: svgHits },
      },
    );
  }
}

function decodeHtmlAttrEntities(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function parseTagAttributes(rawAttrs: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  ATTR_EXTRACT_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = ATTR_EXTRACT_PATTERN.exec(rawAttrs)) !== null) {
    const key = match[1];
    const value = match[2] ?? match[3] ?? "";
    if (key) attrs[key] = decodeHtmlAttrEntities(value);
  }
  return attrs;
}

export interface ArticleGuidelineLintResult {
  errors: string[];
  warnings: string[];
  charCount: number;
}

/**
 * Validates article Markdown content against `CONTENT_GUIDELINES.md` for Web, GEO, and PDF safety.
 */
export function lintArticleMarkdownForGuidelines(
  content: string,
): ArticleGuidelineLintResult {
  const errors: string[] = [];
  const warnings: string[] = [];
  const charCount = content.length;

  // Check across the full text (including fenced code blocks) for mermaid and ASCII diagrams.
  if (MERMAID_FENCE_PATTERN.test(content)) {
    errors.push(
      "Không dùng khối ```mermaid (renderer không parse Mermaid). Dùng danh sách đánh số, bảng GFM hoặc ảnh WebP/PNG.",
    );
  }
  if (ASCII_BOX_DRAWING_PATTERN.test(content)) {
    errors.push(
      "Không dùng sơ đồ ASCII box-drawing (┌─, └─, ├──, └──, │ ). Dùng danh sách đánh số, bảng GFM hoặc ảnh raster.",
    );
  }

  const lines = content.split(/\r?\n/);
  const outsideFenceLines: string[] = [];
  let inFence = false;
  let fenceMarker = "";
  let hasH2 = false;
  let hasInlineMarkdownImage = false;
  let hasSvgImage = false;
  let hasH1 = false;

  for (const line of lines) {
    const fenceOpenMatch = /^\s*(`{3,}|~{3,})/.exec(line);
    if (fenceOpenMatch && fenceOpenMatch[1]) {
      const markerChar = fenceOpenMatch[1][0] ?? "`";
      if (!inFence) {
        inFence = true;
        fenceMarker = markerChar;
      } else if (markerChar === fenceMarker) {
        inFence = false;
        fenceMarker = "";
      }
      continue;
    }

    if (inFence) continue;

    outsideFenceLines.push(line);
    if (H1_HEADING_PATTERN.test(line)) {
      hasH1 = true;
    }
    if (H2_HEADING_PATTERN.test(line)) {
      hasH2 = true;
    }

    MARKDOWN_IMAGE_PATTERN.lastIndex = 0;
    let imgMatch: RegExpExecArray | null;
    while ((imgMatch = MARKDOWN_IMAGE_PATTERN.exec(line)) !== null) {
      const imgUrl = imgMatch[1] ?? "";
      if (isForbiddenSvgImageUrl(imgUrl, { allowSystemFallback: true })) {
        hasSvgImage = true;
      }
      const trimmedLine = line.trim();
      if (trimmedLine !== imgMatch[0].trim()) {
        hasInlineMarkdownImage = true;
      }
    }
  }

  const outsideText = outsideFenceLines.join("\n");

  if (hasH1) {
    errors.push(
      "Cấm dùng '# H1' trong nội dung bài viết (PostLayout đã render title làm H1 duy nhất). Bắt đầu từ '## H2'.",
    );
  }
  if (/<DataTable\b/i.test(outsideText)) {
    errors.push(
      "Cấm dùng thẻ <DataTable> cho bài viết mới. Hãy dùng bảng Markdown GFM chuẩn (| :--- | ---: |).",
    );
  }

  HTML_IMAGE_TAG_PATTERN.lastIndex = 0;
  let htmlImgMatch: RegExpExecArray | null;
  while ((htmlImgMatch = HTML_IMAGE_TAG_PATTERN.exec(outsideText)) !== null) {
    const attrs = parseTagAttributes(htmlImgMatch[0]);
    if (
      isForbiddenSvgImageUrl(attrs.src, { allowSystemFallback: true }) ||
      isForbiddenSvgImageUrl(attrs.url, { allowSystemFallback: true })
    ) {
      hasSvgImage = true;
    }
    if (attrs.images && /(?:\.svg(?:$|[?#"'\\])|data:image\/svg\+xml)/i.test(attrs.images)) {
      hasSvgImage = true;
    }
  }
  if (hasSvgImage) {
    errors.push(
      "Tuyệt đối không nhúng ảnh định dạng SVG hoặc data:image/svg+xml trong bài viết.",
    );
  }

  CHART_ENGINE_TAG_PATTERN.lastIndex = 0;
  let chartMatch: RegExpExecArray | null;
  let chartIndex = 0;
  while ((chartMatch = CHART_ENGINE_TAG_PATTERN.exec(outsideText)) !== null) {
    chartIndex += 1;
    const attrs = parseTagAttributes(chartMatch[1] ?? "");
    const rawData = attrs.data;
    if (!rawData) {
      errors.push(`<ChartEngine> #${chartIndex} thiếu thuộc tính data='[...]'.`);
      continue;
    }
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawData);
    } catch {
      errors.push(
        `<ChartEngine> #${chartIndex} có JSON trong thuộc tính data không hợp lệ.`,
      );
      continue;
    }
    if (!Array.isArray(parsed) || parsed.length === 0) {
      errors.push(
        `<ChartEngine> #${chartIndex} yêu cầu data là mảng JSON không rỗng.`,
      );
      continue;
    }
    const chartType = attrs.type?.trim().toLowerCase();
    if (chartType === "pie" && parsed.length > 5) {
      errors.push(
        `<ChartEngine> #${chartIndex} loại pie chỉ hỗ trợ tối đa 5 lát cắt (hiện có ${parsed.length}).`,
      );
    }
    const yKey = attrs.yKey?.trim() || "value";
    for (let rowIdx = 0; rowIdx < parsed.length; rowIdx += 1) {
      const row = parsed[rowIdx];
      if (!row || typeof row !== "object" || Array.isArray(row)) {
        errors.push(
          `<ChartEngine> #${chartIndex} phần tử data[${rowIdx}] không phải object.`,
        );
        break;
      }
      const yValue = (row as Record<string, unknown>)[yKey];
      if (typeof yValue !== "number" || !Number.isFinite(yValue)) {
        errors.push(
          `<ChartEngine> #${chartIndex} có data[${rowIdx}].${yKey} không phải số hữu hạn (chỉ truyền number thuần, đưa đơn vị vào unit="...").`,
        );
        break;
      }
    }
  }

  if (hasInlineMarkdownImage) {
    warnings.push(
      "Có ảnh Markdown đặt chung dòng với văn bản; hãy tách ảnh ra đoạn riêng để bật Modal Zoom SafeImage.",
    );
  }
  if (!hasH2) {
    warnings.push(
      "Bài viết chưa có mục '## H2' nào để tạo Mục lục (TOC) tự động.",
    );
  }
  if (charCount > MAX_LLMS_FULL_ARTICLE_CHARS) {
    warnings.push(
      `Độ dài ${charCount.toLocaleString("vi-VN")} ký tự vượt trần ${MAX_LLMS_FULL_ARTICLE_CHARS.toLocaleString("vi-VN")} của /llms-full.txt (phần sau sẽ bị cắt ngắn kèm link đọc toàn văn).`,
    );
  } else if (charCount > 10_000) {
    warnings.push(
      `Độ dài ${charCount.toLocaleString("vi-VN")} ký tự vượt ngân sách 10.000 ký tự vàng cho AI Search; đảm bảo luận điểm và bảng chính nằm trong 10.000 ký tự đầu.`,
    );
  }
  if (!INTERNAL_LINK_PATTERN.test(outsideText)) {
    warnings.push(
      "Chưa có liên kết nội bộ tới /projects/<slug>, /analysis, /projects/compare hoặc /methodology.",
    );
  }

  return { errors, warnings, charCount };
}
