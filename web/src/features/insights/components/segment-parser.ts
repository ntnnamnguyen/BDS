export type ArticleSegment =
  | { kind: "markdown"; content: string }
  | { kind: "tag"; tagName: string; attrsRaw: string; innerContent?: string };

const TAG_ATTRS_SOURCE = String.raw`(?:\s+(?:[^>"']+|"[^"]*"|'[^']*')*)?`;

const CUSTOM_BLOCK_PATTERN = new RegExp(
  `<(ChartEngine|DataTable|ProjectHighlight|ContactCta|SafeImage|ImageGallery|div)(${TAG_ATTRS_SOURCE})\\/>|<(ExpertInsight|TwoColumn)(${TAG_ATTRS_SOURCE})>([\\s\\S]*?)<\\/\\3>`,
  "g",
);

/**
 * Splits article source into interleaved markdown chunks and custom component tag blocks.
 */
export function splitArticleSegments(source: string): ArticleSegment[] {
  const segments: ArticleSegment[] = [];
  const regex = new RegExp(CUSTOM_BLOCK_PATTERN.source, "g");
  let lastIndex = 0;
  let match: RegExpExecArray | null;

  while ((match = regex.exec(source)) !== null) {
    if (match.index > lastIndex) {
      segments.push({
        kind: "markdown",
        content: source.slice(lastIndex, match.index),
      });
    }

    if (match[1]) {
      segments.push({
        kind: "tag",
        tagName: match[1],
        attrsRaw: match[2] ?? "",
      });
    } else if (match[3]) {
      segments.push({
        kind: "tag",
        tagName: match[3],
        attrsRaw: match[4] ?? "",
        innerContent: match[5] ?? "",
      });
    }

    lastIndex = match.index + match[0].length;
  }

  if (lastIndex < source.length) {
    segments.push({
      kind: "markdown",
      content: source.slice(lastIndex),
    });
  }

  return segments;
}
