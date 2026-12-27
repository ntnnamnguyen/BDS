import React from "react";
import { marked, type Token, type Tokens } from "marked";

import { DataTableShell } from "@/components/ui/data-table-shell";
import { SafeImage } from "@/components/ui/safe-image";
import type { ArticleHeadingItem } from "@/features/insights/components/PostLayout";
import {
  isSafeLinkHref,
  renderInlineTokens,
} from "@/features/insights/components/markdown-inline";
import { Typography } from "@/features/insights/mdx/components/Typography";
import { slugifyVietnamese } from "@/lib/format";
import { cn } from "@/lib/utils";

export function buildHeadingAnchorId(text: string, index: number): string {
  const base = slugifyVietnamese(text) || "muc";
  return `${base}-${index + 1}`;
}

function getStandaloneImageTokens(
  tokens: Token[] | undefined,
): Tokens.Image[] | null {
  if (!tokens || tokens.length === 0) return null;

  const images: Tokens.Image[] = [];
  for (const token of tokens) {
    if (token.type === "image") {
      images.push(token as Tokens.Image);
      continue;
    }
    if (
      token.type === "text" &&
      (token as Tokens.Text).text.trim().length === 0
    ) {
      continue;
    }
    return null;
  }

  return images.length > 0 ? images : null;
}

export function extractMarkdownHeadings(
  chunk: string,
  startIndex: number,
): ArticleHeadingItem[] {
  const trimmed = chunk.trim();
  if (!trimmed) return [];

  const items: ArticleHeadingItem[] = [];
  const tokens = marked.lexer(trimmed, { gfm: true, breaks: false });
  for (const token of tokens) {
    if (token.type === "heading") {
      const heading = token as Tokens.Heading;
      if (heading.depth <= 2) {
        items.push({
          id: buildHeadingAnchorId(heading.text, startIndex + items.length),
          text: heading.text.trim(),
        });
      }
    }
  }
  return items;
}

export function renderMarkdownBlock(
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
        const standaloneImages = getStandaloneImageTokens(p.tokens);
        if (standaloneImages) {
          return (
            <React.Fragment key={key}>
              {standaloneImages.map((imgToken, imgIdx) =>
                isSafeLinkHref(imgToken.href) ? (
                  <SafeImage
                    key={`${key}-img-${imgIdx}`}
                    src={imgToken.href}
                    alt={imgToken.text || "Hình minh họa bài viết"}
                  />
                ) : null,
              )}
            </React.Fragment>
          );
        }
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
            className="my-6 overflow-x-auto rounded-[4px] border border-tlc-border bg-tlc-surface p-4 text-xs text-tlc-ink"
          >
            <code>{code.text}</code>
          </pre>
        );
      }
      case "table": {
        const table = token as Tokens.Table;
        return (
          <DataTableShell
            key={key}
            framed
            surface="elevated"
            className="my-8 rounded-none dark:bg-tlc-surface dark:[--data-table-sticky-bg:var(--tlc-surface)]"
          >
            <table className="w-full text-left text-sm">
              <thead className="bg-tlc-surface text-xs text-tlc-muted dark:bg-tlc-canvas">
                <tr>
                  {table.header.map((cell, cIdx) => {
                    const align = cell.align ?? table.align[cIdx];
                    return (
                      <th
                        key={`${key}-th-${cIdx}`}
                        className={cn(
                          "px-4 py-3 font-semibold text-tlc-ink",
                          align === "right"
                            ? "text-right"
                            : align === "center"
                              ? "text-center"
                              : "text-left",
                        )}
                      >
                        {renderInlineTokens(cell.tokens, `${key}-th-${cIdx}`)}
                      </th>
                    );
                  })}
                </tr>
              </thead>
              <tbody className="divide-y divide-tlc-border">
                {table.rows.map((row, rIdx) => (
                  <tr
                    key={`${key}-tr-${rIdx}`}
                    className="transition-colors hover:bg-tlc-surface/60"
                  >
                    {row.map((cell, cIdx) => {
                      const align = cell.align ?? table.align[cIdx];
                      return (
                        <td
                          key={`${key}-td-${rIdx}-${cIdx}`}
                          className={cn(
                            "px-4 py-3 text-tlc-body",
                            align === "right"
                              ? "text-right font-medium tabular-nums text-tlc-ink"
                              : align === "center"
                                ? "text-center"
                                : "text-left",
                          )}
                        >
                          {renderInlineTokens(
                            cell.tokens,
                            `${key}-td-${rIdx}-${cIdx}`,
                          )}
                        </td>
                      );
                    })}
                  </tr>
                ))}
              </tbody>
            </table>
          </DataTableShell>
        );
      }
      default:
        return "text" in token && typeof token.text === "string" ? (
          <Typography.p key={key}>{token.text}</Typography.p>
        ) : null;
    }
  });
}
