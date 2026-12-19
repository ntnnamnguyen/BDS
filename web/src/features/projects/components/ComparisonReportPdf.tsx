import {
  Document,
  Page,
  StyleSheet,
  Text,
  View,
} from "@react-pdf/renderer";

import { formatVND } from "@/features/investment/calculator";
import type {
  ProjectComparisonBenchmark,
  ProjectComparisonItem,
} from "@/features/projects/compare";
import { PDF_FONT_FAMILY } from "@/lib/pdf/download-pdf";

// Always render printable Light Mode aligned with Gallery Pine & Bronze (#FFFFFF + #183930 Pine + #6B4723 Bronze)
const styles = StyleSheet.create({
  page: {
    paddingTop: 26,
    paddingBottom: 38,
    paddingHorizontal: 32,
    backgroundColor: "#FFFFFF",
    fontFamily: PDF_FONT_FAMILY,
    color: "#161817",
    lineHeight: 1.38,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderBottomWidth: 1.5,
    borderBottomColor: "#183930",
    paddingBottom: 9,
    marginBottom: 12,
  },
  brand: { fontSize: 12.5, fontWeight: 700, color: "#183930" },
  subtitle: { fontSize: 7.5, fontWeight: 600, color: "#6B4723", marginTop: 2 },
  date: { fontSize: 8, color: "#4F4C46" },
  benchmarkBox: {
    backgroundColor: "#F5F3EE",
    borderWidth: 0.75,
    borderColor: "#DED9CE",
    borderRadius: 4,
    paddingVertical: 7,
    paddingHorizontal: 10,
    marginBottom: 10,
  },
  benchmarkText: { fontSize: 8, fontWeight: 600, color: "#161817" },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#E8F0ED",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#C4D6CE",
    paddingVertical: 6,
    paddingHorizontal: 6,
  },
  row: {
    flexDirection: "row",
    borderBottomWidth: 0.6,
    borderBottomColor: "#DED9CE",
    paddingVertical: 5.5,
    paddingHorizontal: 6,
  },
  labelCol: { width: "21%", paddingRight: 6 },
  itemCol: { flex: 1, paddingHorizontal: 4 },
  thText: { fontSize: 8, fontWeight: 700, color: "#183930" },
  labelText: { fontSize: 8, fontWeight: 700, color: "#4F4C46" },
  cellText: { fontSize: 8, color: "#161817" },
  mutedText: { fontSize: 7.2, color: "#66625B", marginTop: 1.5 },
  footer: {
    position: "absolute",
    bottom: 18,
    left: 32,
    right: 32,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    borderTopWidth: 0.6,
    borderTopColor: "#DED9CE",
    paddingTop: 6,
    fontSize: 6.8,
    color: "#66625B",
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
    <Document title="Bảng So Sánh Dự Án BĐS — Thế Nam Advisory">
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.header} wrap={false}>
          <View>
            <Text style={styles.brand}>Thế Nam Advisory — Bảng So Sánh Dự Án</Text>
            <Text style={styles.subtitle}>
              Thẩm định độc lập &amp; Công cụ so sánh BĐS Hà Nội · Bản in Light Mode chuẩn
            </Text>
          </View>
          <Text style={styles.date}>Ngày xuất: {generatedAt}</Text>
        </View>

        {benchmark.averagePricePerSqm !== null && (
          <View style={styles.benchmarkBox} wrap={false}>
            <Text style={styles.benchmarkText}>
              Đơn giá tham chiếu trung bình nhóm ({benchmark.itemsWithPriceCount}/
              {items.length} dự án): {formatVND(benchmark.averagePricePerSqm)}/m²
            </Text>
          </View>
        )}

        <View style={styles.tableHeader} wrap={false}>
          <View style={styles.labelCol}>
            <Text style={styles.thText}>Tiêu chí</Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              <Text style={styles.thText}>{item.name}</Text>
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
              <Text style={styles.cellText}>
                {item.priceRange || "Chưa đủ dữ liệu"}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.row} wrap={false}>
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
              <Text style={styles.cellText}>
                {item.legalVerifiedCount !== null &&
                item.legalApplicableCount !== null
                  ? `${item.legalVerifiedCount}/${item.legalApplicableCount} mốc đã xác minh`
                  : item.legalStatus || "Đang chuẩn hóa"}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.row} wrap={false}>
          <View style={styles.labelCol}>
            <Text style={styles.labelText}>Lợi suất cho thuê</Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              <Text style={styles.cellText}>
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
              <Text style={styles.cellText}>
                {item.areaRangeLabel || "Chưa cập nhật"}
              </Text>
              <Text style={styles.mutedText}>
                {item.unitDensitySummary || "Chưa rõ mật độ"}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.row} wrap={false}>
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

        <View style={styles.footer} fixed>
          <Text>
            Tài liệu tổng hợp từ hồ sơ Thế Nam Advisory phục vụ đối chiếu cá nhân;
            không thay thế tư vấn pháp lý hoặc tài chính chính thức.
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
