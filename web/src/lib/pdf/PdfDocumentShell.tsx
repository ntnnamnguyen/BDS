import {
  Document,
  Page,
  Rect,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";
import type { ReactNode } from "react";

import { EXPORT_BRAND, EXPORT_PALETTE } from "@/lib/export/brand-contract";
import {
  PDF_FONT_BODY,
  PDF_FONT_HEADING,
  PDF_FONT_MONO,
} from "@/lib/pdf/download-pdf";

export interface PdfDocumentShellProps {
  title: string;
  docTypeLabel: string;
  orientation?: "portrait" | "landscape";
  generatedAt?: string;
  docCode?: string;
  disclaimer?: string;
  author?: string;
  subject?: string;
  children: ReactNode;
}

const styles = StyleSheet.create({
  page: {
    paddingTop: 32,
    paddingBottom: 48,
    paddingHorizontal: 36,
    backgroundColor: EXPORT_PALETTE.card,
    color: EXPORT_PALETTE.ink,
    fontFamily: PDF_FONT_BODY,
    fontSize: 9.5,
  },
  masthead: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    paddingBottom: 10,
    marginBottom: 16,
    borderBottomWidth: 1.5,
    borderBottomStyle: "solid",
    borderBottomColor: EXPORT_PALETTE.pine,
  },
  mastheadLeft: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    flexShrink: 1,
    paddingRight: 16,
  },
  mastheadBrandText: {
    flexShrink: 1,
  },
  brandName: {
    fontFamily: PDF_FONT_HEADING,
    fontSize: 15,
    fontWeight: 600,
    color: EXPORT_PALETTE.pine,
    letterSpacing: -0.2,
  },
  docTypeLabel: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 8.5,
    fontWeight: 600,
    color: EXPORT_PALETTE.bronzeText,
    marginTop: 2,
  },
  mastheadRight: {
    alignItems: "flex-end",
    flexShrink: 0,
  },
  generatedAt: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 8,
    color: EXPORT_PALETTE.muted,
  },
  docCode: {
    fontFamily: PDF_FONT_MONO,
    fontSize: 8,
    color: EXPORT_PALETTE.body,
    marginTop: 2,
  },
  footer: {
    position: "absolute",
    bottom: 18,
    left: 36,
    right: 36,
    borderTopWidth: 0.6,
    borderTopStyle: "solid",
    borderTopColor: EXPORT_PALETTE.border,
    paddingTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-start",
    gap: 12,
  },
  footerLeft: {
    flex: 1,
  },
  footerDisclaimer: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 7,
    color: EXPORT_PALETTE.muted,
    lineHeight: 1.35,
  },
  footerDomain: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 7,
    fontWeight: 600,
    color: EXPORT_PALETTE.pine,
    marginTop: 1.5,
  },
  pageNumber: {
    fontFamily: PDF_FONT_MONO,
    fontSize: 7.5,
    color: EXPORT_PALETTE.body,
    flexShrink: 0,
  },
});

function PdfBrandMark3B({ size = 26 }: { size?: number }) {
  return (
    <Svg
      width={size}
      height={Math.round(size * 0.96)}
      viewBox="0 0 100 96"
    >
      <Rect x={2} y={89.5} width={96} height={6.5} fill={EXPORT_PALETTE.pine} />
      <Rect x={9} y={4} width={6.5} height={86} fill={EXPORT_PALETTE.pine} />
      <Rect x={9} y={4} width={52.5} height={6.5} fill={EXPORT_PALETTE.pine} />
      <Rect x={55} y={4} width={6.5} height={86} fill={EXPORT_PALETTE.pine} />
      <Rect x={15.5} y={27.5} width={39.5} height={4.5} fill={EXPORT_PALETTE.pine} />
      <Rect x={15.5} y={48.5} width={39.5} height={4.5} fill={EXPORT_PALETTE.pine} />
      <Rect x={15.5} y={69.5} width={39.5} height={4.5} fill={EXPORT_PALETTE.pine} />
      <Rect x={20} y={36} width={30.5} height={8.5} fill={EXPORT_PALETTE.bronze} />
      <Rect x={32.5} y={74} width={5.5} height={15.5} fill={EXPORT_PALETTE.pine} />
      <Rect x={61.5} y={27.5} width={29.5} height={6.5} fill={EXPORT_PALETTE.pine} />
      <Rect x={84.5} y={27.5} width={6.5} height={62.5} fill={EXPORT_PALETTE.pine} />
      <Rect x={61.5} y={48.5} width={23} height={4.5} fill={EXPORT_PALETTE.pine} />
      <Rect x={61.5} y={69.5} width={23} height={4.5} fill={EXPORT_PALETTE.pine} />
    </Svg>
  );
}

export function PdfDocumentShell({
  title,
  docTypeLabel,
  orientation = "portrait",
  generatedAt,
  docCode,
  disclaimer,
  author,
  subject,
  children,
}: PdfDocumentShellProps) {
  return (
    <Document
      title={title}
      author={author ?? `${EXPORT_BRAND.name} (${EXPORT_BRAND.author})`}
      subject={subject ?? docTypeLabel}
    >
      <Page size="A4" orientation={orientation} style={styles.page}>
        <View style={styles.masthead}>
          <View style={styles.mastheadLeft}>
            <PdfBrandMark3B size={26} />
            <View style={styles.mastheadBrandText}>
              <Text style={styles.brandName}>{EXPORT_BRAND.name}</Text>
              <Text style={styles.docTypeLabel}>{docTypeLabel}</Text>
            </View>
          </View>
          {generatedAt || docCode ? (
            <View style={styles.mastheadRight}>
              {generatedAt ? (
                <Text style={styles.generatedAt}>{generatedAt}</Text>
              ) : null}
              {docCode ? <Text style={styles.docCode}>{docCode}</Text> : null}
            </View>
          ) : null}
        </View>

        {children}

        <View style={styles.footer} fixed>
          <View style={styles.footerLeft}>
            <Text style={styles.footerDisclaimer}>
              {disclaimer ?? EXPORT_BRAND.disclaimerShort}
            </Text>
            <Text style={styles.footerDomain}>{EXPORT_BRAND.footerLine}</Text>
          </View>
          <Text
            style={styles.pageNumber}
            render={({ pageNumber, totalPages }) =>
              `Trang ${pageNumber} / ${totalPages}`
            }
          />
        </View>
      </Page>
    </Document>
  );
}
