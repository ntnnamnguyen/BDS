import React from "react";

import type { ArticleHeadingItem } from "@/features/insights/components/PostLayout";
import { renderCustomTag } from "@/features/insights/components/custom-tag-renderer";
import {
  extractMarkdownHeadings,
  renderMarkdownBlock,
} from "@/features/insights/components/markdown-blocks";
import { splitArticleSegments } from "@/features/insights/components/segment-parser";

function renderArticleSegments(
  source: string,
  keyPrefix = "article",
  headingCounter: { count: number } = { count: 0 },
): React.ReactNode[] {
  const segments = splitArticleSegments(source);
  const renderNested = (nestedSource: string, nestedPrefix: string) =>
    renderArticleSegments(nestedSource, nestedPrefix, { count: 0 });

  return segments
    .map((segment, index) => {
      if (segment.kind === "markdown") {
        return renderMarkdownBlock(
          segment.content,
          `${keyPrefix}-seg-${index}`,
          headingCounter,
        );
      }

      return renderCustomTag(
        segment.tagName,
        segment.attrsRaw,
        segment.innerContent,
        `${keyPrefix}-tag-${index}`,
        renderNested,
      );
    })
    .filter((node): node is React.ReactNode => node !== null);
}

export function extractArticleHeadings(source: string): ArticleHeadingItem[] {
  const items: ArticleHeadingItem[] = [];
  for (const segment of splitArticleSegments(source)) {
    if (segment.kind === "markdown") {
      items.push(...extractMarkdownHeadings(segment.content, items.length));
    }
  }
  return items;
}

export function ArticleContentRenderer({ source }: { source: string }) {
  return <>{renderArticleSegments(source, "article", { count: 0 })}</>;
}
