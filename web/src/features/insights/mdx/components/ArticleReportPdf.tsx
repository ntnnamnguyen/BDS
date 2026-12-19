import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

import type { PostMetadata } from "@/features/insights/schemas";
import { PDF_FONT_FAMILY } from "@/lib/pdf/download-pdf";

// Printable Light-Mode tokens aligned with Gallery Pine & Bronze (#FFFFFF + #183930 Pine + #8E6338/#6B4723 Bronze)
const styles = StyleSheet.create({
  page: {
    paddingTop: 36,
    paddingBottom: 46,
    paddingHorizontal: 42,
    backgroundColor: "#FFFFFF",
    fontFamily: PDF_FONT_FAMILY,
    color: "#161817",
    lineHeight: 1.45,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderBottomWidth: 1.5,
    borderBottomColor: "#183930",
    paddingBottom: 10,
    marginBottom: 14,
  },
  brand: { fontSize: 12, fontWeight: 700, color: "#183930" },
  category: {
    fontSize: 7.5,
    fontWeight: 600,
    color: "#6B4723",
    textTransform: "uppercase",
    marginTop: 2,
  },
  metaLine: { fontSize: 7.5, color: "#4F4C46" },
  title: {
    fontSize: 15.5,
    fontWeight: 700,
    color: "#161817",
    lineHeight: 1.32,
    marginBottom: 8,
  },
  bylineBox: {
    flexDirection: "row",
    flexWrap: "wrap",
    gap: 12,
    borderTopWidth: 0.6,
    borderBottomWidth: 0.6,
    borderColor: "#DED9CE",
    paddingVertical: 6,
    marginBottom: 12,
  },
  tldrBox: {
    backgroundColor: "#E8F0ED",
    borderLeftWidth: 3,
    borderLeftColor: "#183930",
    paddingVertical: 9,
    paddingHorizontal: 12,
    borderRadius: 3,
    marginBottom: 14,
  },
  tldrLabel: {
    fontSize: 7.5,
    fontWeight: 700,
    color: "#183930",
    textTransform: "uppercase",
    marginBottom: 3,
  },
  tldrText: { fontSize: 9, color: "#161817", lineHeight: 1.45 },
  heading2: {
    fontSize: 11,
    fontWeight: 700,
    color: "#183930",
    marginTop: 10,
    marginBottom: 5,
  },
  paragraph: {
    fontSize: 9,
    color: "#161817",
    marginBottom: 7,
    lineHeight: 1.5,
  },
  quoteBox: {
    backgroundColor: "#F5F3EE",
    borderLeftWidth: 2.5,
    borderLeftColor: "#8E6338",
    paddingVertical: 7,
    paddingHorizontal: 10,
    marginVertical: 6,
  },
  quoteText: { fontSize: 8.8, fontWeight: 600, color: "#161817" },
  methodBox: {
    marginTop: 12,
    padding: 10,
    backgroundColor: "#F5F3EE",
    borderWidth: 0.6,
    borderColor: "#DED9CE",
    borderRadius: 4,
  },
  methodTitle: {
    fontSize: 8,
    fontWeight: 700,
    color: "#183930",
    textTransform: "uppercase",
    marginBottom: 3,
  },
  sourceText: { fontSize: 7.5, color: "#66625B", marginTop: 2 },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 42,
    right: 42,
    flexDirection: "row",
    justifyContent: "space-between",
    borderTopWidth: 0.5,
    borderTopColor: "#DED9CE",
    paddingTop: 6,
    fontSize: 6.8,
    color: "#66625B",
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
    .replace(/<(ChartEngine|DataTable|ProjectHighlight|ContactCta|SafeImage|ImageGallery|div)[\s\S]*?\/>/gi, "\n")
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

  return (
    <Document title={`${metadata.title} — Thế Nam Advisory`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header} wrap={false}>
          <View>
            <Text style={styles.brand}>Thế Nam Advisory · Báo cáo Thực địa</Text>
            <Text style={styles.category}>{metadata.category}</Text>
          </View>
          <Text style={styles.metaLine}>
            Xuất bản: {metadata.date}
            {metadata.updated ? ` · Cập nhật: ${metadata.updated}` : ""}
          </Text>
        </View>

        <Text style={styles.title}>{metadata.title}</Text>

        <View style={styles.bylineBox} wrap={false}>
          <Text style={styles.metaLine}>
            Tác giả: {metadata.author || "Ban Nghiên cứu Thế Nam Advisory"}
          </Text>
          {metadata.reviewer && (
            <Text style={styles.metaLine}>Kiểm duyệt: {metadata.reviewer}</Text>
          )}
          {metadata.readTime && (
            <Text style={styles.metaLine}>Thời lượng: {metadata.readTime}</Text>
          )}
        </View>

        {(metadata.summary || metadata.excerpt) && (
          <View style={styles.tldrBox} wrap={false}>
            <Text style={styles.tldrLabel}>
              Tóm tắt trọng tâm trong 30 giây (TL;DR)
            </Text>
            <Text style={styles.tldrText}>
              {metadata.summary || metadata.excerpt}
            </Text>
          </View>
        )}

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

        {(metadata.methodology || metadata.sources.length > 0) && (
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
        )}

        <View style={styles.footer} fixed>
          <Text>
            Báo cáo lưu trữ cá nhân từ Thế Nam Advisory; vui lòng đối chiếu hồ sơ
            pháp lý gốc trước khi giao dịch.
          </Text>
          <Text
            render={({ pageNumber, totalPages }) =>
              `© Thế Nam Advisory · Trang ${pageNumber} / ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}
