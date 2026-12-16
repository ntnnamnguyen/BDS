import React from "react";
import Link from "next/link";
import { marked, type Token, type Tokens } from "marked";

import { ImageGallery } from "@/components/ui/image-gallery";
import { SafeImage } from "@/components/ui/safe-image";
import { ChartEngine } from "@/features/insights/mdx/components/ChartEngine";
import { ContactCta } from "@/features/insights/mdx/components/ContactCta";
import { DataTable } from "@/features/insights/mdx/components/DataTable";
import { ExpertInsight } from "@/features/insights/mdx/components/ExpertInsight";
import { ProjectHighlight } from "@/features/insights/mdx/components/ProjectHighlight";
import { TwoColumn } from "@/features/insights/mdx/components/TwoColumn";
import { Typography } from "@/features/insights/mdx/components/Typography";
import type { ArticleHeadingItem } from "@/features/insights/components/PostLayout";

function slugifyHeading(text: string): string {
  return text
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function buildHeadingAnchorId(text: string, index: number): string {
  const base = slugifyHeading(text) || "muc";
  return `${base}-${index + 1}`;
}

function isSafeLinkHref(href: string | undefined | null): href is string {
  if (!href) return false;
  const trimmed = href.trim();
  return (
    trimmed.startsWith("/") ||
    trimmed.startsWith("#") ||
    /^https?:\/\//i.test(trimmed)
  );
}

function parseTagAttributes(rawAttrs: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex =
    /([a-zA-Z0-9_-]+)\s*=\s*(?:'([\s\S]*?)'|"([\s\S]*?)")/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(rawAttrs)) !== null) {
    const key = match[1];
    const value = match[2] ?? match[3] ?? "";
    if (key) attrs[key] = value;
  }
  return attrs;
}

function renderInlineTokens(
  tokens: Token[] | undefined,
  keyPrefix: string,
): React.ReactNode {
  if (!tokens || tokens.length === 0) return null;

  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-${idx}`;
    switch (token.type) {
      case "text": {
        const textToken = token as Tokens.Text;
        if (textToken.tokens && textToken.tokens.length > 0) {
          return (
            <React.Fragment key={key}>
              {renderInlineTokens(textToken.tokens, key)}
            </React.Fragment>
          );
        }
        return textToken.text;
      }
      case "escape":
        return (token as Tokens.Escape).text;
      case "strong":
        return (
          <Typography.strong key={key}>
            {renderInlineTokens((token as Tokens.Strong).tokens, key)}
          </Typography.strong>
        );
      case "em":
        return (
          <em key={key} className="italic">
            {renderInlineTokens((token as Tokens.Em).tokens, key)}
          </em>
        );
      case "del":
        return (
          <del key={key}>
            {renderInlineTokens((token as Tokens.Del).tokens, key)}
          </del>
        );
      case "codespan":
        return (
          <code
            key={key}
            className="rounded bg-tlc-surface px-1.5 py-0.5 font-mono text-[0.9em] text-tlc-ink"
          >
            {(token as Tokens.Codespan).text}
          </code>
        );
      case "br":
        return <br key={key} />;
      case "link": {
        const linkToken = token as Tokens.Link;
        if (!isSafeLinkHref(linkToken.href)) {
          return (
            <React.Fragment key={key}>
              {renderInlineTokens(linkToken.tokens, key)}
            </React.Fragment>
          );
        }
        if (linkToken.href.startsWith("/")) {
          return (
            <Link
              key={key}
              href={linkToken.href}
              className="font-medium text-tlc-pine underline underline-offset-4 hover:text-tlc-pine-hover"
            >
              {renderInlineTokens(linkToken.tokens, key)}
            </Link>
          );
        }
        return (
          <a
            key={key}
            href={linkToken.href}
            target="_blank"
            rel="noopener noreferrer"
            className="font-medium text-tlc-pine underline underline-offset-4 hover:text-tlc-pine-hover"
          >
            {renderInlineTokens(linkToken.tokens, key)}
          </a>
        );
      }
      case "image": {
        const imgToken = token as Tokens.Image;
        if (!isSafeLinkHref(imgToken.href)) return null;
        return (
          <SafeImage
            key={key}
            src={imgToken.href}
            alt={imgToken.text || "Hình minh họa bài viết"}
          />
        );
      }
      default:
        return "raw" in token ? String(token.raw) : null;
    }
  });
}

function renderMarkdownBlock(
  source: string,
  keyPrefix: string,
  headingCounter: { count: number },
): React.ReactNode {
  const trimmed = source.trim();
  if (!trimmed) return null;

  const tokens = marked.lexer(trimmed, { gfm: true, breaks: false });
  return tokens.map((token, idx) => {
    const key = `${keyPrefix}-md-${idx}`;
    switch (token.type) {
      case "space":
        return null;
      case "heading": {
        const h = token as Tokens.Heading;
        const children = renderInlineTokens(h.tokens, key);
        if (h.depth <= 2) {
          const anchorId = buildHeadingAnchorId(h.text, headingCounter.count);
          headingCounter.count += 1;
          return (
            <Typography.h2 id={anchorId} key={key}>
              {children}
            </Typography.h2>
          );
        }
        if (h.depth === 3) {
          return <Typography.h3 key={key}>{children}</Typography.h3>;
        }
        return (
          <h4
            key={key}
            className="mt-8 font-heading text-lg font-semibold text-tlc-ink"
          >
            {children}
          </h4>
        );
      }
      case "paragraph": {
        const p = token as Tokens.Paragraph;
        return (
          <Typography.p key={key}>
            {renderInlineTokens(p.tokens, key)}
          </Typography.p>
        );
      }
      case "blockquote": {
        const bq = token as Tokens.Blockquote;
        return (
          <Typography.blockquote key={key}>
            {bq.tokens
              ? bq.tokens.map((inner, innerIdx) =>
                  "tokens" in inner
                    ? renderInlineTokens(
                        inner.tokens as Token[],
                        `${key}-${innerIdx}`,
                      )
                    : inner.raw,
                )
              : bq.text}
          </Typography.blockquote>
        );
      }
      case "list": {
        const list = token as Tokens.List;
        const items = list.items.map((item, itemIdx) => (
          <li key={`${key}-li-${itemIdx}`}>
            {item.tokens && item.tokens.length > 0
              ? item.tokens.map((inner, innerIdx) =>
                  "tokens" in inner
                    ? renderInlineTokens(
                        inner.tokens as Token[],
                        `${key}-li-${itemIdx}-${innerIdx}`,
                      )
                    : inner.raw,
                )
              : item.text}
          </li>
        ));
        return list.ordered ? (
          <Typography.ol key={key}>{items}</Typography.ol>
        ) : (
          <Typography.ul key={key}>{items}</Typography.ul>
        );
      }
      case "hr":
        return <Typography.hr key={key} />;
      case "code": {
        const code = token as Tokens.Code;
        return (
          <pre
            key={key}
            className="my-6 overflow-x-auto rounded-lg border border-tlc-border bg-tlc-surface p-4 text-xs text-tlc-ink"
          >
            <code>{code.text}</code>
          </pre>
        );
      }
      case "table": {
        const table = token as Tokens.Table;
        return (
          <div key={key} className="my-8 overflow-x-auto rounded-[8px] border border-tlc-border bg-tlc-elevated">
            <table className="w-full text-left text-sm">
              <thead className="bg-tlc-surface text-xs uppercase text-tlc-muted">
                <tr>
                  {table.header.map((cell, cIdx) => (
                    <th key={`${key}-th-${cIdx}`} className="px-4 py-3 font-semibold text-tlc-ink">
                      {renderInlineTokens(cell.tokens, `${key}-th-${cIdx}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-tlc-border">
                {table.rows.map((row, rIdx) => (
                  <tr key={`${key}-tr-${rIdx}`}>
                    {row.map((cell, cIdx) => (
                      <td
                        key={`${key}-td-${rIdx}-${cIdx}`}
                        className="px-4 py-3 text-tlc-body"
                      >
                        {renderInlineTokens(
                          cell.tokens,
                          `${key}-td-${rIdx}-${cIdx}`,
                        )}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        );
      }
      default:
        return "text" in token && typeof token.text === "string" ? (
          <Typography.p key={key}>{token.text}</Typography.p>
        ) : null;
    }
  });
}

function normalizeTwoColumnHtmlToMarkdown(raw: string): string {
  return raw
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, "\n### $1\n")
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "\n- $1")
    .replace(/<\/?(?:div|ul|ol|p|span)[^>]*>/gi, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function renderCustomTag(
  tagName: string,
  attrsRaw: string,
  innerContent: string | undefined,
  key: string,
): React.ReactNode {
  const attrs = parseTagAttributes(attrsRaw);

  switch (tagName) {
    case "ChartEngine": {
      const chartType =
        attrs.type === "area" || attrs.type === "bar" || attrs.type === "pie"
          ? attrs.type
          : "bar";
      return (
        <ChartEngine
          key={key}
          type={chartType}
          title={attrs.title ?? ""}
          data={attrs.data ?? "[]"}
          xKey={attrs.xKey ?? "name"}
          yKey={attrs.yKey ?? "value"}
          unit={attrs.unit ?? ""}
        />
      );
    }
    case "DataTable":
      return (
        <DataTable
          key={key}
          title={attrs.title}
          description={attrs.description}
          columns={attrs.columns ?? "[]"}
          data={attrs.data ?? "[]"}
        />
      );
    case "ProjectHighlight":
      return <ProjectHighlight key={key} items={attrs.items ?? "[]"} />;
    case "ContactCta":
      return (
        <ContactCta
          key={key}
          title={attrs.title ?? "Liên hệ chuyên viên tư vấn"}
          description={
            attrs.description ??
            "Đăng ký nhận phân tích chi tiết và dữ liệu cập nhật mới nhất."
          }
        />
      );
    case "SafeImage":
      return (
        <SafeImage
          key={key}
          src={attrs.src ?? "/images/project-fallback.svg"}
          alt={attrs.alt ?? attrs.caption ?? "Hình ảnh minh họa"}
          caption={attrs.caption}
        />
      );
    case "ImageGallery": {
      let images: { src: string; alt: string; caption?: string }[] = [];
      try {
        const parsed = JSON.parse(attrs.images ?? "[]") as unknown;
        if (Array.isArray(parsed)) {
          images = parsed
            .map((item, idx) => {
              if (typeof item === "string") {
                return { src: item, alt: `Hình ảnh ${idx + 1}` };
              }
              if (
                item &&
                typeof item === "object" &&
                typeof (item as { src?: unknown }).src === "string"
              ) {
                const entry = item as {
                  src: string;
                  alt?: unknown;
                  caption?: unknown;
                };
                return {
                  src: entry.src,
                  alt:
                    typeof entry.alt === "string"
                      ? entry.alt
                      : `Hình ảnh ${idx + 1}`,
                  ...(typeof entry.caption === "string"
                    ? { caption: entry.caption }
                    : {}),
                };
              }
              return null;
            })
            .filter(
              (entry): entry is { src: string; alt: string; caption?: string } =>
                entry !== null,
            );
        }
      } catch {
        images = [];
      }
      const cols = Number(attrs.columns);
      return (
        <ImageGallery
          key={key}
          images={images}
          columns={Number.isFinite(cols) && cols > 0 ? cols : 2}
        />
      );
    }
    case "ExpertInsight":
      return (
        <ExpertInsight key={key} name={attrs.name}>
          {renderArticleSegments(innerContent ?? "", `${key}-ei`, { count: 0 })}
        </ExpertInsight>
      );
    case "TwoColumn": {
      const normalized = innerContent ?? "";
      const imgMatch = /<SafeImage([\s\S]*?)\/>/i.exec(normalized);
      const beforeImg = imgMatch
        ? normalized.slice(0, imgMatch.index)
        : normalized;
      const leftContent = normalizeTwoColumnHtmlToMarkdown(beforeImg);
      return (
        <TwoColumn key={key}>
          <div>{renderArticleSegments(leftContent, `${key}-col1`, { count: 0 })}</div>
          <div>
            {imgMatch ? (
              renderCustomTag("SafeImage", imgMatch[1] ?? "", undefined, `${key}-col2`)
            ) : (
              renderArticleSegments(
                normalizeTwoColumnHtmlToMarkdown(normalized),
                `${key}-col2`,
                { count: 0 },
              )
            )}
          </div>
        </TwoColumn>
      );
    }
    case "div":
      if (attrs.className?.includes("print:break-before-page")) {
        return <div key={key} className="print:break-before-page" />;
      }
      return null;
    default:
      return null;
  }
}

const CUSTOM_BLOCK_REGEX =
  /<(ChartEngine|DataTable|ProjectHighlight|ContactCta|SafeImage|ImageGallery|div)(\s[^>]*)?\/>|<(ExpertInsight|TwoColumn)(\s[^>]*)?>([\s\S]*?)<\/\3>/g;

function renderArticleSegments(
  source: string,
  keyPrefix = "article",
  headingCounter: { count: number } = { count: 0 },
): React.ReactNode[] {
  const nodes: React.ReactNode[] = [];
  const regex = new RegExp(CUSTOM_BLOCK_REGEX.source, "g");
  let lastIndex = 0;
  let blockIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(source)) !== null) {
    if (match.index > lastIndex) {
      const mdChunk = source.slice(lastIndex, match.index);
      const rendered = renderMarkdownBlock(
        mdChunk,
        `${keyPrefix}-seg-${blockIndex}`,
        headingCounter,
      );
      if (rendered) nodes.push(rendered);
    }

    if (match[1]) {
      nodes.push(
        renderCustomTag(
          match[1],
          match[2] ?? "",
          undefined,
          `${keyPrefix}-tag-${blockIndex}`,
        ),
      );
    } else if (match[3]) {
      nodes.push(
        renderCustomTag(
          match[3],
          match[4] ?? "",
          match[5] ?? "",
          `${keyPrefix}-tag-${blockIndex}`,
        ),
      );
    }

    lastIndex = match.index + match[0].length;
    blockIndex += 1;
  }

  if (lastIndex < source.length) {
    const trailing = renderMarkdownBlock(
      source.slice(lastIndex),
      `${keyPrefix}-tail-${blockIndex}`,
      headingCounter,
    );
    if (trailing) nodes.push(trailing);
  }

  return nodes;
}

export function extractArticleHeadings(source: string): ArticleHeadingItem[] {
  const items: ArticleHeadingItem[] = [];
  const regex = new RegExp(CUSTOM_BLOCK_REGEX.source, "g");
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  const collectFromChunk = (chunk: string) => {
    const trimmed = chunk.trim();
    if (!trimmed) return;
    const tokens = marked.lexer(trimmed, { gfm: true, breaks: false });
    for (const token of tokens) {
      if (token.type === "heading") {
        const h = token as Tokens.Heading;
        if (h.depth <= 2) {
          items.push({
            id: buildHeadingAnchorId(h.text, items.length),
            text: h.text.trim(),
          });
        }
      }
    }
  };

  while ((match = regex.exec(source)) !== null) {
    if (match.index > lastIndex) {
      collectFromChunk(source.slice(lastIndex, match.index));
    }
    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < source.length) {
    collectFromChunk(source.slice(lastIndex));
  }

  return items;
}

export function ArticleContentRenderer({ source }: { source: string }) {
  return <>{renderArticleSegments(source, "article", { count: 0 })}</>;
}
