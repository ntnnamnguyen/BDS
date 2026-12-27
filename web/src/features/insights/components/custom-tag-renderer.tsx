import React from "react";

import { ImageGallery } from "@/components/ui/image-gallery";
import { SafeImage } from "@/components/ui/safe-image";
import { ChartEngine } from "@/features/insights/mdx/components/ChartEngine";
import { ContactCta } from "@/features/insights/mdx/components/ContactCta";
import { DataTable } from "@/features/insights/mdx/components/DataTable";
import { ExpertInsight } from "@/features/insights/mdx/components/ExpertInsight";
import { ProjectHighlight } from "@/features/insights/mdx/components/ProjectHighlight";
import { TwoColumn } from "@/features/insights/mdx/components/TwoColumn";
import { getProjectImageSource } from "@/features/projects/image";

interface GalleryImageItem {
  src: string;
  alt: string;
  caption?: string;
}

export function parseTagAttributes(rawAttrs: string): Record<string, string> {
  const attrs: Record<string, string> = {};
  const attrRegex = /([a-zA-Z0-9_-]+)\s*=\s*(?:'([\s\S]*?)'|"([\s\S]*?)")/g;
  let match: RegExpExecArray | null;
  while ((match = attrRegex.exec(rawAttrs)) !== null) {
    const key = match[1];
    const value = match[2] ?? match[3] ?? "";
    if (key) attrs[key] = value;
  }
  return attrs;
}

function normalizeTwoColumnHtmlToMarkdown(raw: string): string {
  return raw
    .replace(/<h3[^>]*>([\s\S]*?)<\/h3>/gi, "\n### $1\n")
    .replace(/<li[^>]*>([\s\S]*?)<\/li>/gi, "\n- $1")
    .replace(/<\/?(?:div|ul|ol|p|span)[^>]*>/gi, "\n")
    .replace(/\n{3,}/g, "\n\n")
    .trim();
}

function parseGalleryImages(rawJson: string | undefined): GalleryImageItem[] {
  try {
    const parsed = JSON.parse(rawJson ?? "[]") as unknown;
    if (!Array.isArray(parsed)) return [];

    return parsed
      .map((item, idx): GalleryImageItem | null => {
        if (typeof item === "string") {
          return {
            src: getProjectImageSource(item),
            alt: `Hình ảnh ${idx + 1}`,
          };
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
            src: getProjectImageSource(entry.src),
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
      .filter((entry): entry is GalleryImageItem => entry !== null);
  } catch {
    return [];
  }
}

export function renderCustomTag(
  tagName: string,
  attrsRaw: string,
  innerContent: string | undefined,
  key: string,
  renderNested: (source: string, keyPrefix: string) => React.ReactNode,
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
          src={getProjectImageSource(attrs.src)}
          alt={attrs.alt ?? attrs.caption ?? "Hình ảnh minh họa"}
          caption={attrs.caption}
        />
      );
    case "ImageGallery": {
      const cols = Number(attrs.columns);
      return (
        <ImageGallery
          key={key}
          images={parseGalleryImages(attrs.images)}
          columns={cols === 3 ? 3 : 2}
        />
      );
    }
    case "ExpertInsight":
      return (
        <ExpertInsight key={key} name={attrs.name}>
          {renderNested(innerContent ?? "", `${key}-ei`)}
        </ExpertInsight>
      );
    case "TwoColumn": {
      const normalized = innerContent ?? "";
      const imgMatch = /<SafeImage([\s\S]*?)\/>/i.exec(normalized);
      if (imgMatch) {
        const beforeImg = normalized.slice(0, imgMatch.index);
        const afterImg = normalized
          .slice(imgMatch.index + imgMatch[0].length)
          .trim();
        return (
          <TwoColumn key={key}>
            <div>
              {renderNested(
                normalizeTwoColumnHtmlToMarkdown(beforeImg),
                `${key}-col1`,
              )}
              {afterImg
                ? renderNested(
                    normalizeTwoColumnHtmlToMarkdown(afterImg),
                    `${key}-col1-after`,
                  )
                : null}
            </div>
            <div>
              {renderCustomTag(
                "SafeImage",
                imgMatch[1] ?? "",
                undefined,
                `${key}-col2`,
                renderNested,
              )}
            </div>
          </TwoColumn>
        );
      }

      const [leftRaw = "", ...restRaw] = normalized.split(
        /<!--\s*split\s*-->|\r?\n---\r?\n/i,
      );
      const rightRaw = restRaw.join("\n").trim();

      return (
        <TwoColumn key={key}>
          <div>
            {renderNested(
              normalizeTwoColumnHtmlToMarkdown(leftRaw),
              `${key}-col1`,
            )}
          </div>
          <div>
            {rightRaw
              ? renderNested(
                  normalizeTwoColumnHtmlToMarkdown(rightRaw),
                  `${key}-col2`,
                )
              : null}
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
