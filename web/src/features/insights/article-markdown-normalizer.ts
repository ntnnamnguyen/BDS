import { marked, type Token, type Tokens } from "marked";

import { splitArticleSegments } from "@/features/insights/components/segment-parser";
import { isSafeNavigationHref } from "@/lib/format";

export interface NormalizeArticleMarkdownOptions {
  resolveUrl?: (raw: string | null | undefined) => string | null;
  includeImages?: boolean;
}

export type PdfCellAlign = "left" | "center" | "right";

export type ParsedPdfBlock =
  | { kind: "h2" | "h3" | "p" | "quote" | "bullet"; text: string }
  | {
      kind: "table";
      headers: string[];
      aligns: PdfCellAlign[];
      rows: string[][];
    };

export function escapeMdCell(value: string | null | undefined): string {
  if (!value) return "—";
  const cleaned = value.replace(/\r?\n+/g, " ").replace(/\|/g, "\\|").trim();
  return cleaned || "—";
}

function decodeHtmlAttrEntities(value: string): string {
  return value
    .replace(/&quot;/g, '"')
    .replace(/&#39;|&apos;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&amp;/g, "&");
}

function parseCustomTagAttributes(rawAttrs: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z0-9_-]+)\s*=\s*(?:'([\s\S]*?)'|"([\s\S]*?)")/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(rawAttrs)) !== null) {
    const key = match[1];
    const value = match[2] ?? match[3] ?? "";
    if (key) attrs[key] = decodeHtmlAttrEntities(value);
  }
  return attrs;
}

function parseJsonArrayAttr<T>(raw: string | undefined): T[] {
  if (!raw?.trim()) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as T[]) : [];
  } catch {
    return [];
  }
}

function formatCellPrimitive(value: unknown): string {
  if (value === null || value === undefined) return "—";
  if (typeof value === "number") {
    return Number.isFinite(value) ? value.toLocaleString("vi-VN") : "—";
  }
  if (typeof value === "string") return escapeMdCell(value);
  if (typeof value === "boolean") return value ? "Có" : "Không";
  return escapeMdCell(JSON.stringify(value));
}

function resolveSafeImageUrl(
  rawUrl: string | null | undefined,
  resolveUrl?: (raw: string | null | undefined) => string | null,
): string | null {
  const trimmed = rawUrl?.trim();
  if (!trimmed || !isSafeNavigationHref(trimmed)) return null;
  if (!resolveUrl) return trimmed;
  const resolved = resolveUrl(trimmed)?.trim();
  if (!resolved || !isSafeNavigationHref(resolved)) return null;
  return resolved;
}

function renderChartEngineAsMarkdown(attrs: Record<string, string>): string {
  const title = attrs.title?.trim() || "";
  const unit = attrs.unit?.trim() || "";
  const xKey = attrs.xKey?.trim() || "name";
  const yKey = attrs.yKey?.trim() || "value";
  const yLabel = attrs.yLabel?.trim() || (unit ? `Giá trị (${unit})` : "Giá trị");
  const rows = parseJsonArrayAttr<Record<string, unknown>>(attrs.data);

  const lines: string[] = [];
  if (title) {
    lines.push(
      `**Biểu đồ: ${title}**${unit ? ` *(Đơn vị: ${unit})*` : ""}`,
      "",
    );
  }
  if (rows.length > 0) {
    const xHeader = xKey === "year" ? "Năm" : xKey === "name" ? "Hạng mục" : xKey;
    lines.push(`| ${escapeMdCell(xHeader)} | ${escapeMdCell(yLabel)} |`);
    lines.push("| :--- | ---: |");
    for (const row of rows) {
      if (!row || typeof row !== "object") continue;
      const xVal = formatCellPrimitive(row[xKey]);
      const rawY = row[yKey];
      const yText =
        typeof rawY === "number" && Number.isFinite(rawY)
          ? `${rawY.toLocaleString("vi-VN")}${unit ? ` ${unit}` : ""}`
          : formatCellPrimitive(rawY);
      lines.push(`| ${xVal} | ${escapeMdCell(yText)} |`);
    }
  }
  return lines.join("\n").trim();
}

function renderDataTableAsMarkdown(attrs: Record<string, string>): string {
  const title = attrs.title?.trim() || "";
  const description = attrs.description?.trim() || "";
  const columns = parseJsonArrayAttr<{
    key?: unknown;
    header?: unknown;
    align?: unknown;
  }>(attrs.columns).filter(
    (col): col is { key: string; header: string; align?: string } =>
      Boolean(
        col &&
          typeof col === "object" &&
          typeof col.key === "string" &&
          col.key.trim().length > 0 &&
          typeof col.header === "string",
      ),
  );
  const rows = parseJsonArrayAttr<Record<string, unknown>>(attrs.data);
  if (columns.length === 0 || rows.length === 0) return title ? `**${title}**` : "";

  const lines: string[] = [];
  if (title) lines.push(`**${title}**`);
  if (description) lines.push(`*${description}*`);
  if (lines.length > 0) lines.push("");

  lines.push(`| ${columns.map((col) => escapeMdCell(col.header)).join(" | ")} |`);
  lines.push(
    `| ${columns
      .map((col) =>
        col.align === "right"
          ? "---:"
          : col.align === "center"
            ? ":---:"
            : ":---",
      )
      .join(" | ")} |`,
  );
  for (const row of rows) {
    if (!row || typeof row !== "object") continue;
    lines.push(
      `| ${columns.map((col) => formatCellPrimitive(row[col.key])).join(" | ")} |`,
    );
  }
  return lines.join("\n").trim();
}

function renderProjectHighlightAsMarkdown(attrs: Record<string, string>): string {
  const items = parseJsonArrayAttr<{ label?: unknown; value?: unknown }>(
    attrs.items,
  );
  const lines: string[] = [];
  for (const item of items) {
    if (
      item &&
      typeof item === "object" &&
      typeof item.label === "string" &&
      item.label.trim() &&
      item.value !== undefined &&
      item.value !== null
    ) {
      lines.push(`- **${item.label.trim()}:** ${String(item.value).trim()}`);
    }
  }
  return lines.join("\n").trim();
}

function renderSafeImageAsMarkdown(
  attrs: Record<string, string>,
  options?: NormalizeArticleMarkdownOptions,
): string {
  if (options?.includeImages === false) return "";
  const safeSrc = resolveSafeImageUrl(attrs.src, options?.resolveUrl);
  if (!safeSrc) return "";
  const alt = attrs.alt?.trim() || attrs.caption?.trim() || "Hình ảnh minh họa";
  const caption = attrs.caption?.trim();
  if (caption && caption !== alt) {
    return `![${alt}](${safeSrc})\n*${caption}*`;
  }
  return `![${alt}](${safeSrc})`;
}

function renderImageGalleryAsMarkdown(
  attrs: Record<string, string>,
  options?: NormalizeArticleMarkdownOptions,
): string {
  if (options?.includeImages === false) return "";
  const rawItems = parseJsonArrayAttr<unknown>(attrs.images);
  const lines: string[] = [];
  rawItems.forEach((entry, idx) => {
    if (typeof entry === "string") {
      const safeSrc = resolveSafeImageUrl(entry, options?.resolveUrl);
      if (safeSrc) lines.push(`- ![Hình ảnh ${idx + 1}](${safeSrc})`);
      return;
    }
    if (entry && typeof entry === "object") {
      const item = entry as { src?: unknown; alt?: unknown; caption?: unknown };
      const safeSrc =
        typeof item.src === "string"
          ? resolveSafeImageUrl(item.src, options?.resolveUrl)
          : null;
      if (!safeSrc) return;
      const alt =
        typeof item.alt === "string" && item.alt.trim()
          ? item.alt.trim()
          : `Hình ảnh ${idx + 1}`;
      const caption =
        typeof item.caption === "string" && item.caption.trim()
          ? ` — ${item.caption.trim()}`
          : "";
      lines.push(`- ![${alt}](${safeSrc})${caption}`);
    }
  });
  return lines.join("\n").trim();
}

function normalizeTwoColumnBody(
  rawInner: string,
  options?: NormalizeArticleMarkdownOptions,
): string {
  const cleanedHtml = rawInner
    .replace(/<!--\s*split\s*-->/gi, "\n\n")
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, "\n### $1\n")
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "\n- $1")
    .replace(/<\/?(?:div|ul|ol|p|span)[^>]*>/gi, "\n");
  return normalizeArticleContentToMarkdown(cleanedHtml, options);
}

/**
 * Chuẩn hóa nội dung bài viết (gồm custom JSX tags như ChartEngine, DataTable,
 * ExpertInsight, ProjectHighlight, SafeImage, ImageGallery, TwoColumn) sang Markdown thuần.
 * Client-safe & workerd-safe (không phụ thuộc React, node:fs, @/config/site hay projects/).
 */
export function normalizeArticleContentToMarkdown(
  rawContent: string,
  options?: NormalizeArticleMarkdownOptions,
): string {
  const segments = splitArticleSegments(rawContent);
  const parts: string[] = [];

  for (const segment of segments) {
    if (segment.kind === "markdown") {
      const text = segment.content.trim();
      if (text) parts.push(text);
      continue;
    }

    const attrs = parseCustomTagAttributes(segment.attrsRaw);
    let rendered = "";

    switch (segment.tagName) {
      case "ChartEngine":
        rendered = renderChartEngineAsMarkdown(attrs);
        break;
      case "DataTable":
        rendered = renderDataTableAsMarkdown(attrs);
        break;
      case "ProjectHighlight":
        rendered = renderProjectHighlightAsMarkdown(attrs);
        break;
      case "SafeImage":
        rendered = renderSafeImageAsMarkdown(attrs, options);
        break;
      case "ImageGallery":
        rendered = renderImageGalleryAsMarkdown(attrs, options);
        break;
      case "ExpertInsight": {
        const inner = normalizeArticleContentToMarkdown(
          segment.innerContent ?? "",
          options,
        );
        if (inner) {
          const speaker = attrs.name?.trim();
          const quoteLines: string[] = [];
          if (speaker) {
            quoteLines.push(`> **Nhận định (${speaker}):**`);
          }
          for (const line of inner.split(/\r?\n/)) {
            quoteLines.push(line.trim() ? `> ${line.trim()}` : ">");
          }
          rendered = quoteLines.join("\n");
        }
        break;
      }
      case "TwoColumn":
        rendered = normalizeTwoColumnBody(segment.innerContent ?? "", options);
        break;
      case "ContactCta":
      case "div":
        rendered = "";
        break;
      default:
        rendered = "";
        break;
    }

    if (rendered) parts.push(rendered);
  }

  return parts.join("\n\n").replace(/\n{3,}/g, "\n\n").trim();
}

function normalizePdfAlign(
  align: "left" | "center" | "right" | null | undefined,
): PdfCellAlign {
  if (align === "right" || align === "center") return align;
  return "left";
}

function stripInlineMarkdownFallback(raw: string): string {
  return raw
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1")
    .replace(/\*([^*]+)\*/g, "$1")
    .replace(/__([^_]+)__/g, "$1")
    .replace(/_([^_]+)_/g, "$1")
    .replace(/~~([^~]+)~~/g, "$1")
    .replace(/`([^`]+)`/g, "$1");
}

function inlineTokensToPlainText(
  tokens: Token[] | undefined,
  fallbackText = "",
): string {
  if (!tokens || tokens.length === 0) {
    return stripInlineMarkdownFallback(fallbackText);
  }

  let output = "";
  for (const token of tokens) {
    switch (token.type) {
      case "image":
      case "html":
        break;
      case "br":
        output += "\n";
        break;
      case "codespan":
        output += (token as Tokens.Codespan).text;
        break;
      case "escape":
        output += (token as Tokens.Escape).text;
        break;
      case "strong":
        output += inlineTokensToPlainText((token as Tokens.Strong).tokens);
        break;
      case "em":
        output += inlineTokensToPlainText((token as Tokens.Em).tokens);
        break;
      case "del":
        output += inlineTokensToPlainText((token as Tokens.Del).tokens);
        break;
      case "link": {
        const link = token as Tokens.Link;
        output += inlineTokensToPlainText(link.tokens, link.text);
        break;
      }
      case "text": {
        const textToken = token as Tokens.Text;
        output +=
          textToken.tokens && textToken.tokens.length > 0
            ? inlineTokensToPlainText(textToken.tokens, textToken.text)
            : stripInlineMarkdownFallback(textToken.text);
        break;
      }
      default:
        if ("tokens" in token && Array.isArray(token.tokens)) {
          output += inlineTokensToPlainText(token.tokens as Token[]);
        } else if ("text" in token && typeof token.text === "string") {
          output += stripInlineMarkdownFallback(token.text);
        }
        break;
    }
  }
  return output;
}

function collapseSingleLine(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

function extractBlockquoteLines(tokens: Token[] | undefined): string[] {
  if (!tokens || tokens.length === 0) return [];
  const lines: string[] = [];

  for (const token of tokens) {
    switch (token.type) {
      case "space":
      case "hr":
      case "def":
      case "html":
        break;
      case "paragraph": {
        const p = token as Tokens.Paragraph;
        const plain = inlineTokensToPlainText(p.tokens, p.text);
        for (const line of plain.split(/\r?\n/)) {
          const cleaned = collapseSingleLine(line);
          if (cleaned) lines.push(cleaned);
        }
        break;
      }
      case "heading": {
        const h = token as Tokens.Heading;
        const cleaned = collapseSingleLine(
          inlineTokensToPlainText(h.tokens, h.text),
        );
        if (cleaned) lines.push(cleaned);
        break;
      }
      case "blockquote": {
        const nested = token as Tokens.Blockquote;
        lines.push(...extractBlockquoteLines(nested.tokens));
        break;
      }
      case "list": {
        const list = token as Tokens.List;
        const bulletBlocks: ParsedPdfBlock[] = [];
        collectListBulletBlocks(list, bulletBlocks);
        for (const block of bulletBlocks) {
          if (block.kind === "bullet") lines.push(`• ${block.text}`);
        }
        break;
      }
      default:
        if ("tokens" in token && Array.isArray(token.tokens)) {
          const cleaned = collapseSingleLine(
            inlineTokensToPlainText(token.tokens as Token[]),
          );
          if (cleaned) lines.push(cleaned);
        } else if ("text" in token && typeof token.text === "string") {
          const cleaned = collapseSingleLine(
            stripInlineMarkdownFallback(token.text),
          );
          if (cleaned) lines.push(cleaned);
        }
        break;
    }
  }

  return lines;
}

function collectListBulletBlocks(
  list: Tokens.List,
  blocks: ParsedPdfBlock[],
): void {
  for (const item of list.items) {
    const ownTextParts: string[] = [];
    const nestedLists: Tokens.List[] = [];

    if (item.tokens && item.tokens.length > 0) {
      for (const inner of item.tokens) {
        if (inner.type === "list") {
          nestedLists.push(inner as Tokens.List);
          continue;
        }
        if (inner.type === "space" || inner.type === "html" || inner.type === "def") {
          continue;
        }
        if (inner.type === "paragraph") {
          const p = inner as Tokens.Paragraph;
          const text = collapseSingleLine(
            inlineTokensToPlainText(p.tokens, p.text),
          );
          if (text) ownTextParts.push(text);
          continue;
        }
        if (inner.type === "text") {
          const t = inner as Tokens.Text;
          const text = collapseSingleLine(
            inlineTokensToPlainText(t.tokens, t.text),
          );
          if (text) ownTextParts.push(text);
          continue;
        }
        if (inner.type === "blockquote") {
          const bqLines = extractBlockquoteLines(
            (inner as Tokens.Blockquote).tokens,
          );
          if (bqLines.length > 0) ownTextParts.push(bqLines.join(" "));
          continue;
        }
        if ("tokens" in inner && Array.isArray(inner.tokens)) {
          const text = collapseSingleLine(
            inlineTokensToPlainText(inner.tokens as Token[]),
          );
          if (text) ownTextParts.push(text);
        } else if ("text" in inner && typeof inner.text === "string") {
          const text = collapseSingleLine(
            stripInlineMarkdownFallback(inner.text),
          );
          if (text) ownTextParts.push(text);
        }
      }
    } else if (item.text.trim()) {
      const text = collapseSingleLine(stripInlineMarkdownFallback(item.text));
      if (text) ownTextParts.push(text);
    }

    const combined = collapseSingleLine(ownTextParts.join(" "));
    if (combined) {
      blocks.push({ kind: "bullet", text: combined });
    }

    for (const nestedList of nestedLists) {
      collectListBulletBlocks(nestedList, blocks);
    }
  }
}

/**
 * Phân tách nội dung bài viết (Markdown + custom JSX tags) thành danh sách block PDF
 * gồm tiêu đề (`h2`/`h3`), đoạn văn (`p`), trích dẫn (`quote`), danh sách (`bullet`)
 * và bảng số liệu (`table`, bao gồm dữ liệu trích từ `<DataTable>` và `<ChartEngine>`).
 */
export function extractArticlePdfBlocks(rawContent: string): ParsedPdfBlock[] {
  const normalized = normalizeArticleContentToMarkdown(rawContent, {
    includeImages: false,
  });
  if (!normalized) return [];

  const tokens = marked.lexer(normalized, { gfm: true, breaks: false });
  const blocks: ParsedPdfBlock[] = [];

  for (const token of tokens) {
    switch (token.type) {
      case "space":
      case "hr":
      case "def":
      case "html":
        break;
      case "heading": {
        const heading = token as Tokens.Heading;
        const text = collapseSingleLine(
          inlineTokensToPlainText(heading.tokens, heading.text),
        );
        if (text) {
          blocks.push({
            kind: heading.depth <= 2 ? "h2" : "h3",
            text,
          });
        }
        break;
      }
      case "blockquote": {
        const bq = token as Tokens.Blockquote;
        const quoteLines = extractBlockquoteLines(bq.tokens);
        const text = quoteLines.join("\n").trim();
        if (text) {
          blocks.push({ kind: "quote", text });
        }
        break;
      }
      case "list": {
        collectListBulletBlocks(token as Tokens.List, blocks);
        break;
      }
      case "table": {
        const table = token as Tokens.Table;
        if (table.header.length === 0) break;
        const headers = table.header.map((cell) =>
          collapseSingleLine(inlineTokensToPlainText(cell.tokens, cell.text)),
        );
        const aligns: PdfCellAlign[] = table.header.map((cell, idx) =>
          normalizePdfAlign(cell.align ?? table.align[idx]),
        );
        const rows = table.rows.map((row) =>
          headers.map((_, colIdx) => {
            const cell = row[colIdx];
            if (!cell) return "—";
            return collapseSingleLine(
              inlineTokensToPlainText(cell.tokens, cell.text),
            );
          }),
        );
        blocks.push({
          kind: "table",
          headers,
          aligns,
          rows,
        });
        break;
      }
      case "paragraph": {
        const paragraph = token as Tokens.Paragraph;
        const text = collapseSingleLine(
          inlineTokensToPlainText(paragraph.tokens, paragraph.text),
        );
        if (text) {
          blocks.push({ kind: "p", text });
        }
        break;
      }
      case "code": {
        const code = token as Tokens.Code;
        const text = code.text.trim();
        if (text) {
          blocks.push({ kind: "p", text });
        }
        break;
      }
      default:
        if ("text" in token && typeof token.text === "string") {
          const text = collapseSingleLine(
            stripInlineMarkdownFallback(token.text),
          );
          if (text) {
            blocks.push({ kind: "p", text });
          }
        }
        break;
    }
  }

  return blocks;
}
