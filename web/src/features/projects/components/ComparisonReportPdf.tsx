import { StyleSheet, Text, View } from "@react-pdf/renderer";

import { formatVND } from "@/features/investment/calculator";
import type {
  ProjectComparisonBenchmark,
  ProjectComparisonItem,
} from "@/features/projects/compare";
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
    lineHeight: 1.38,
  },
  title: {
    fontFamily: PDF_FONT_HEADING,
    fontSize: 15,
    fontWeight: 600,
    color: EXPORT_PALETTE.ink,
    marginBottom: 10,
  },
  benchmarkBox: {
    backgroundColor: EXPORT_PALETTE.canvas,
    borderWidth: 0.75,
    borderColor: EXPORT_PALETTE.border,
    borderRadius: EXPORT_RADIUS.radiusCard,
    paddingVertical: 7,
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  benchmarkText: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 8.2,
    fontWeight: 600,
    color: EXPORT_PALETTE.ink,
  },
  benchmarkValue: {
    fontFamily: PDF_FONT_MONO,
    fontSize: 8,
    fontWeight: 600,
    color: EXPORT_PALETTE.pine,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: EXPORT_PALETTE.pineTint,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: EXPORT_PALETTE.pineBorder,
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  row: {
    flexDirection: "row",
    borderBottomWidth: 0.6,
    borderBottomColor: EXPORT_PALETTE.border,
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  rowAlt: {
    backgroundColor: EXPORT_PALETTE.canvas,
  },
  labelCol: { width: "22%", paddingRight: 6 },
  itemCol: { flex: 1, paddingHorizontal: 4 },
  thLabel: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 8,
    fontWeight: 600,
    color: EXPORT_PALETTE.pine,
  },
  thProject: {
    fontFamily: PDF_FONT_HEADING,
    fontSize: 8.8,
    fontWeight: 600,
    color: EXPORT_PALETTE.pine,
  },
  labelText: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 7.8,
    fontWeight: 600,
    color: EXPORT_PALETTE.body,
  },
  cellText: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 7.8,
    color: EXPORT_PALETTE.ink,
  },
  cellMono: {
    fontFamily: PDF_FONT_MONO,
    fontSize: 7.3,
    fontWeight: 500,
    color: EXPORT_PALETTE.ink,
  },
  mutedText: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 7,
    color: EXPORT_PALETTE.muted,
    marginTop: 1.5,
  },
});

interface ComparisonReportPdfProps {
  items: readonly ProjectComparisonItem[];
  benchmark: ProjectComparisonBenchmark;
}

export function ComparisonReportPdf({
  items,
  benchmark,
}: ComparisonReportPdfProps) {
  const generatedAt = new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date());

  return (
    <PdfDocumentShell
      title={`Bảng So Sánh Dự Án BĐS — ${EXPORT_BRAND.name}`}
      docTypeLabel="Bảng So Sánh Dự Án · Bản in Light Mode chuẩn"
      orientation="landscape"
      generatedAt={`Ngày xuất: ${generatedAt}`}
      disclaimer="Tài liệu tổng hợp phục vụ đối chiếu cá nhân; không thay thế tư vấn pháp lý hoặc tài chính chính thức."
    >
      <View style={styles.content}>
        <Text style={styles.title}>So sánh {items.length} dự án lựa chọn</Text>

        {benchmark.averagePricePerSqm !== null ? (
          <View style={styles.benchmarkBox} wrap={false}>
            <Text style={styles.benchmarkText}>
              Đơn giá tham chiếu trung bình nhóm ({benchmark.itemsWithPriceCount}/
              {items.length} dự án):{" "}
              <Text style={styles.benchmarkValue}>
                {formatVND(benchmark.averagePricePerSqm)}/m²
              </Text>
            </Text>
          </View>
        ) : null}

        <View style={styles.tableHeader} wrap={false}>
          <View style={styles.labelCol}>
            <Text style={styles.thLabel}>Tiêu chí</Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              <Text style={styles.thProject}>{item.name}</Text>
              <Text style={styles.mutedText}>
                {item.productTypeLabel} · {item.location || "Hà Nội"}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.row} wrap={false}>
          <View style={styles.labelCol}>
            <Text style={styles.labelText}>Khoảng giá thực tế</Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              <Text style={styles.cellMono}>
                {item.priceRange || "Chưa đủ dữ liệu"}
              </Text>
            </View>
          ))}
        </View>

        <View style={[styles.row, styles.rowAlt]} wrap={false}>
          <View style={styles.labelCol}>
            <Text style={styles.labelText}>Trạng thái bán</Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              <Text style={styles.cellText}>{item.salesStatusLabel}</Text>
            </View>
          ))}
        </View>

        <View style={styles.row} wrap={false}>
          <View style={styles.labelCol}>
            <Text style={styles.labelText}>Pháp lý 6 mốc</Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              {item.legalVerifiedCount !== null &&
              item.legalApplicableCount !== null ? (
                <Text style={styles.cellMono}>
                  {item.legalVerifiedCount}/{item.legalApplicableCount} mốc đã xác minh
                </Text>
              ) : (
                <Text style={styles.cellText}>
                  {item.legalStatus || "Đang chuẩn hóa"}
                </Text>
              )}
            </View>
          ))}
        </View>

        <View style={[styles.row, styles.rowAlt]} wrap={false}>
          <View style={styles.labelCol}>
            <Text style={styles.labelText}>Lợi suất cho thuê</Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              <Text style={item.expectedYield ? styles.cellMono : styles.cellText}>
                {item.expectedYield || "Chưa công bố"}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.row} wrap={false}>
          <View style={styles.labelCol}>
            <Text style={styles.labelText}>Mật độ &amp; Diện tích</Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              <Text style={item.areaRangeLabel ? styles.cellMono : styles.cellText}>
                {item.areaRangeLabel || "Chưa cập nhật"}
              </Text>
              <Text style={styles.mutedText}>
                {item.unitDensitySummary || "Chưa rõ mật độ"}
              </Text>
            </View>
          ))}
        </View>

        <View style={[styles.row, styles.rowAlt]} wrap={false}>
          <View style={styles.labelCol}>
            <Text style={styles.labelText}>Không phù hợp nếu</Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              <Text style={styles.cellText}>
                {item.notSuitableFor[0] ||
                  item.cons[0] ||
                  "Chưa có ghi chú loại trừ"}
              </Text>
            </View>
          ))}
        </View>
      </View>
    </PdfDocumentShell>
  );
}
