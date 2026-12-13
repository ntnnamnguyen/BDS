import {
  Document,
  Font,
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

Font.register({
  family: "Montserrat",
  fonts: [
    { src: "/fonts/Montserrat-VariableFont_wght.ttf", fontWeight: 400 },
    { src: "/fonts/Montserrat-VariableFont_wght.ttf", fontWeight: 700 },
  ],
});

// Always render printable Light Mode (#FFFFFF + #1F3A32 Pine) per Dual-Theme spec
const styles = StyleSheet.create({
  page: {
    padding: 36,
    backgroundColor: "#FFFFFF",
    fontFamily: "Montserrat",
    color: "#18181B",
    lineHeight: 1.4,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderBottomWidth: 1.5,
    borderBottomColor: "#1F3A32",
    paddingBottom: 12,
    marginBottom: 18,
  },
  brand: { fontSize: 13, fontWeight: 700, color: "#1F3A32" },
  subtitle: { fontSize: 8, color: "#6B655E", marginTop: 2 },
  date: { fontSize: 8, color: "#6B655E" },
  benchmarkBox: {
    backgroundColor: "#F7F6F3",
    borderWidth: 1,
    borderColor: "#E4E2DC",
    borderRadius: 4,
    padding: 10,
    marginBottom: 14,
  },
  benchmarkText: { fontSize: 8.5, color: "#18181B" },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#EDF3F0",
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: "#C2D6CD",
    paddingVertical: 7,
    paddingHorizontal: 6,
  },
  row: {
    flexDirection: "row",
    borderBottomWidth: 0.75,
    borderBottomColor: "#E4E2DC",
    paddingVertical: 7,
    paddingHorizontal: 6,
  },
  labelCol: { width: "22%", paddingRight: 6 },
  itemCol: { flex: 1, paddingHorizontal: 4 },
  thText: { fontSize: 8, fontWeight: 700, color: "#1F3A32" },
  labelText: { fontSize: 8, fontWeight: 700, color: "#44403C" },
  cellText: { fontSize: 8, color: "#18181B" },
  mutedText: { fontSize: 7.5, color: "#6B655E", marginTop: 2 },
  footer: {
    marginTop: 18,
    borderTopWidth: 1,
    borderTopColor: "#E4E2DC",
    paddingTop: 8,
    fontSize: 7,
    color: "#6B655E",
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
    <Document>
      <Page size="A4" orientation="landscape" style={styles.page}>
        <View style={styles.header}>
          <View>
            <Text style={styles.brand}>Hanoi Estate — Bảng So Sánh Dự Án</Text>
            <Text style={styles.subtitle}>
              Thẩm định độc lập BĐS Tây Hồ &amp; Hà Nội · Xuất bản in Light Mode
            </Text>
          </View>
          <Text style={styles.date}>Ngày xuất: {generatedAt}</Text>
        </View>

        {benchmark.averagePricePerSqm !== null && (
          <View style={styles.benchmarkBox}>
            <Text style={styles.benchmarkText}>
              Đơn giá tham chiếu trung bình nhóm ({benchmark.itemsWithPriceCount}/
              {items.length} dự án): {formatVND(benchmark.averagePricePerSqm)}/m²
            </Text>
          </View>
        )}

        <View style={styles.tableHeader}>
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

        <View style={styles.row}>
          <View style={styles.labelCol}>
            <Text style={styles.labelText}>Khoảng giá</Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              <Text style={styles.cellText}>
                {item.priceRange || "Chưa đủ dữ liệu"}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.row}>
          <View style={styles.labelCol}>
            <Text style={styles.labelText}>Trạng thái bán</Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              <Text style={styles.cellText}>{item.salesStatusLabel}</Text>
            </View>
          ))}
        </View>

        <View style={styles.row}>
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

        <View style={styles.row}>
          <View style={styles.labelCol}>
            <Text style={styles.labelText}>Lợi suất dự kiến</Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              <Text style={styles.cellText}>
                {item.expectedYield || "Chưa công bố"}
              </Text>
            </View>
          ))}
        </View>

        <View style={styles.row}>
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

        <View style={styles.row}>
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

        <Text style={styles.footer}>
          Tài liệu tổng hợp từ hồ sơ Hanoi Estate để tham khảo đối chiếu cá nhân;
          không thay thế tư vấn pháp lý hoặc tài chính chính thức.
        </Text>
      </Page>
    </Document>
  );
}
