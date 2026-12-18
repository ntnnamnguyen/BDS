import React from "react";
import Link from "next/link";
import type { Token, Tokens } from "marked";

import { Typography } from "@/features/insights/mdx/components/Typography";

export function isSafeLinkHref(
  href: string | undefined | null,
): href is string {
  if (!href) return false;
  const trimmed = href.trim();
  return (
    trimmed.startsWith("/") ||
    trimmed.startsWith("#") ||
    /^https?:\/\//i.test(trimmed)
  );
}

export function renderInlineTokens(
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
          // Inline image inside paragraph text must stay phrasing content (never <figure> inside <p>).
          // eslint-disable-next-line @next/next/no-img-element
          <img
            key={key}
            src={imgToken.href}
            alt={imgToken.text || "Hình minh họa bài viết"}
            className="my-2 inline-block max-w-full rounded-sm align-middle"
          />
        );
      }
      default:
        return "raw" in token ? String(token.raw) : null;
    }
  });
}
