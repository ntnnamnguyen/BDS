import { StyleSheet, Text, View } from "@react-pdf/renderer";

import type { PostMetadata } from "@/features/insights/schemas";
import {
  EXPORT_BRAND,
  EXPORT_PALETTE,
  EXPORT_RADIUS,
} from "@/lib/export/brand-contract";
import {
  PDF_FONT_BODY,
  PDF_FONT_HEADING,
  PDF_FONT_MONO,
} from "@/lib/pdf/download-pdf";
import { PdfDocumentShell } from "@/lib/pdf/PdfDocumentShell";

const styles = StyleSheet.create({
  content: {
    fontFamily: PDF_FONT_BODY,
    color: EXPORT_PALETTE.ink,
    lineHeight: 1.45,
  },
  title: {
    fontFamily: PDF_FONT_HEADING,
    fontSize: 16,
    fontWeight: 600,
    color: EXPORT_PALETTE.ink,
    lineHeight: 1.3,
    marginBottom: 8,
  },
  bylineBox: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    borderTopWidth: 0.6,
    borderBottomWidth: 0.6,
    borderColor: EXPORT_PALETTE.border,
    paddingVertical: 6,
    marginBottom: 12,
  },
  metaLine: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 7.8,
    color: EXPORT_PALETTE.body,
  },
  metaValue: {
    fontFamily: PDF_FONT_MONO,
    fontSize: 7.5,
    color: EXPORT_PALETTE.body,
  },
  tldrBox: {
    backgroundColor: EXPORT_PALETTE.pineTint,
    borderLeftWidth: 3,
    borderLeftColor: EXPORT_PALETTE.pine,
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: EXPORT_RADIUS.radiusSharp,
    marginBottom: 14,
  },
  tldrLabel: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 7.8,
    fontWeight: 600,
    color: EXPORT_PALETTE.pine,
    marginBottom: 3,
  },
  tldrText: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 9,
    color: EXPORT_PALETTE.ink,
    lineHeight: 1.45,
  },
  heading2: {
    fontFamily: PDF_FONT_HEADING,
    fontSize: 12,
    fontWeight: 600,
    color: EXPORT_PALETTE.pine,
    marginTop: 11,
    marginBottom: 5,
  },
  paragraph: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 9,
    color: EXPORT_PALETTE.ink,
    marginBottom: 7,
    lineHeight: 1.5,
  },
  quoteBox: {
    backgroundColor: EXPORT_PALETTE.canvas,
    borderLeftWidth: 2.5,
    borderLeftColor: EXPORT_PALETTE.bronze,
    paddingVertical: 7,
    paddingHorizontal: 10,
    borderRadius: EXPORT_RADIUS.radiusSharp,
    marginVertical: 6,
  },
  quoteText: {
    fontFamily: PDF_FONT_HEADING,
    fontSize: 9.2,
    fontWeight: 500,
    color: EXPORT_PALETTE.ink,
    lineHeight: 1.45,
  },
  methodBox: {
    marginTop: 12,
    padding: 10,
    backgroundColor: EXPORT_PALETTE.canvas,
    borderWidth: 0.6,
    borderColor: EXPORT_PALETTE.border,
    borderRadius: EXPORT_RADIUS.radiusCard,
  },
  methodTitle: {
    fontFamily: PDF_FONT_HEADING,
    fontSize: 9.5,
    fontWeight: 600,
    color: EXPORT_PALETTE.pine,
    marginBottom: 4,
  },
  sourceText: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 7.5,
    color: EXPORT_PALETTE.muted,
    marginTop: 2,
    lineHeight: 1.38,
  },
});

interface ParsedPdfBlock {
  kind: "h2" | "p" | "quote";
  text: string;
}

function extractReadableBlocks(rawSource: string): ParsedPdfBlock[] {
  const cleaned = rawSource
    .replace(
      /<ExpertInsight[^>]*>([\s\S]*?)<\/ExpertInsight>/gi,
      (_m, inner: string) => `\n>>QUOTE: ${inner.trim().replace(/\s+/g, " ")}\n`,
    )
    .replace(
      /<(ChartEngine|DataTable|ProjectHighlight|ContactCta|SafeImage|ImageGallery|div)[\s\S]*?\/>/gi,
      "\n",
    )
    .replace(/<\/?[A-Za-z][^>]*>/g, "")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/\*\*([^*]+)\*\*/g, "$1");

  const blocks: ParsedPdfBlock[] = [];
  for (const rawLine of cleaned.split(/\n{2,}|\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line === "---") continue;
    if (line.startsWith("## ") || line.startsWith("### ")) {
      blocks.push({ kind: "h2", text: line.replace(/^#{2,3}\s+/, "").trim() });
    } else if (line.startsWith(">>QUOTE:")) {
      blocks.push({ kind: "quote", text: line.replace(/^>>QUOTE:\s*/, "").trim() });
    } else {
      blocks.push({ kind: "p", text: line.replace(/^\d+\.\s+/, "• ") });
    }
  }
  return blocks;
}

interface ArticleReportPdfProps {
  metadata: PostMetadata;
  rawContent: string;
}

export function ArticleReportPdf({
  metadata,
  rawContent,
}: ArticleReportPdfProps) {
  const blocks = extractReadableBlocks(rawContent);
  const publishedMeta = `Xuất bản: ${metadata.date}${
    metadata.updated ? ` · Cập nhật: ${metadata.updated}` : ""
  }`;

  return (
    <PdfDocumentShell
      title={`${metadata.title} — ${EXPORT_BRAND.name}`}
      docTypeLabel={`Báo cáo Phân tích · ${metadata.category}`}
      generatedAt={publishedMeta}
      disclaimer="Báo cáo lưu trữ cá nhân; vui lòng đối chiếu hồ sơ pháp lý gốc trước khi giao dịch."
    >
      <View style={styles.content}>
        <Text style={styles.title}>{metadata.title}</Text>

        <View style={styles.bylineBox} wrap={false}>
          <Text style={styles.metaLine}>
            Tác giả: {metadata.author || `Ban Nghiên cứu ${EXPORT_BRAND.name}`}
          </Text>
          {metadata.reviewer ? (
            <Text style={styles.metaLine}>Kiểm duyệt: {metadata.reviewer}</Text>
          ) : null}
          {metadata.readTime ? (
            <Text style={styles.metaLine}>
              Thời lượng: <Text style={styles.metaValue}>{metadata.readTime}</Text>
            </Text>
          ) : null}
        </View>

        {(metadata.summary || metadata.excerpt) ? (
          <View style={styles.tldrBox} wrap={false}>
            <Text style={styles.tldrLabel}>
              Tóm tắt trọng tâm trong 30 giây (TL;DR)
            </Text>
            <Text style={styles.tldrText}>
              {metadata.summary || metadata.excerpt}
            </Text>
          </View>
        ) : null}

        {blocks.map((block, idx) => {
          if (block.kind === "h2") {
            return (
              <Text key={idx} style={styles.heading2}>
                {block.text}
              </Text>
            );
          }
          if (block.kind === "quote") {
            return (
              <View key={idx} style={styles.quoteBox} wrap={false}>
                <Text style={styles.quoteText}>{block.text}</Text>
              </View>
            );
          }
          return (
            <Text key={idx} style={styles.paragraph}>
              {block.text}
            </Text>
          );
        })}

        {(metadata.methodology || metadata.sources.length > 0) ? (
          <View style={styles.methodBox} wrap={false}>
            <Text style={styles.methodTitle}>
              Phương pháp khảo sát &amp; Nguồn đối chiếu
            </Text>
            {metadata.methodology ? (
              <Text style={styles.paragraph}>{metadata.methodology}</Text>
            ) : null}
            {metadata.sources.map((source, idx) => (
              <Text key={idx} style={styles.sourceText}>
                • {source.title}
                {source.publisher ? ` (${source.publisher})` : ""} — {source.url}
              </Text>
            ))}
          </View>
        ) : null}
      </View>
    </PdfDocumentShell>
  );
}
