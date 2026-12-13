import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

import type { InvestmentReportData } from "@/features/investment/calculator";
import { PDF_FONT_FAMILY } from "@/lib/pdf/download-pdf";

// Printable Light-Mode tokens aligned with Tay Ho Luxury Clarity (#FFFFFF + #1F3A32 Pine + #8C6239 Bronze)
const styles = StyleSheet.create({
  page: {
    paddingTop: 34,
    paddingBottom: 46,
    paddingHorizontal: 40,
    backgroundColor: "#FFFFFF",
    fontFamily: PDF_FONT_FAMILY,
    color: "#1A1A1A",
    lineHeight: 1.4,
  },
  header: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    borderBottomWidth: 1.5,
    borderBottomColor: "#1F3A32",
    paddingBottom: 10,
    marginBottom: 16,
  },
  brandGroup: { flexDirection: "column" },
  brandName: {
    fontSize: 13,
    fontWeight: 700,
    color: "#1F3A32",
    letterSpacing: 0.5,
  },
  reportTag: {
    fontSize: 7.5,
    fontWeight: 600,
    color: "#8C6239",
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginTop: 2,
  },
  date: { fontSize: 8, color: "#5C5852" },

  section: { marginBottom: 13 },
  sectionHeading: {
    fontSize: 8.5,
    color: "#1F3A32",
    fontWeight: 700,
    textTransform: "uppercase",
    letterSpacing: 0.6,
    marginBottom: 6,
    backgroundColor: "#EDF3F0",
    paddingVertical: 4,
    paddingHorizontal: 8,
    borderLeftWidth: 2.5,
    borderLeftColor: "#1F3A32",
  },

  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 5.5,
    borderBottomWidth: 0.5,
    borderBottomColor: "#E4E2DC",
  },
  label: { fontSize: 8.5, color: "#5C5852" },
  value: { fontSize: 9, color: "#1A1A1A", fontWeight: 600 },

  cashflowCard: {
    marginTop: 8,
    paddingVertical: 11,
    paddingHorizontal: 14,
    backgroundColor: "#1F3A32",
    borderRadius: 4,
  },
  cashflowLabel: {
    fontSize: 7.5,
    color: "#DCEAE3",
    fontWeight: 600,
    textTransform: "uppercase",
    letterSpacing: 0.5,
  },
  cashflowValue: {
    fontSize: 16,
    color: "#FFFFFF",
    fontWeight: 700,
    marginTop: 3,
  },

  statsContainer: { flexDirection: "row", gap: 10, marginTop: 6 },
  statBox: {
    flex: 1,
    padding: 10,
    borderWidth: 0.75,
    borderColor: "#D6C5B3",
    backgroundColor: "#F7F6F3",
    borderRadius: 4,
  },
  statLabel: {
    fontSize: 7,
    fontWeight: 600,
    color: "#5C5852",
    textTransform: "uppercase",
    marginBottom: 3,
  },
  statValue: { fontSize: 12, color: "#1F3A32", fontWeight: 700 },

  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1.25,
    borderTopColor: "#1F3A32",
  },
  totalLabel: { fontSize: 9.5, fontWeight: 700, color: "#1F3A32" },
  totalValue: { fontSize: 13.5, fontWeight: 700, color: "#8C6239" },

  footer: {
    position: "absolute",
    bottom: 20,
    left: 40,
    right: 40,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    fontSize: 7,
    color: "#5C5852",
    borderTopWidth: 0.5,
    borderTopColor: "#E4E2DC",
    paddingTop: 7,
  },
});

export const InvestmentReport = ({ data }: { data: InvestmentReportData }) => {
  const formattedDate = new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date());
  const formattedRoe = Number.isFinite(data.roe)
    ? data.roe.toFixed(2).replace(/\.00$/, "")
    : "0";

  return (
    <Document title={`Báo cáo dòng tiền BĐS ${data.forecastYears} năm — Thế Nam Advisory`}>
      <Page size="A4" style={styles.page}>
        <View style={styles.header} wrap={false}>
          <View style={styles.brandGroup}>
            <Text style={styles.brandName}>Thế Nam Advisory</Text>
            <Text style={styles.reportTag}>
              Báo cáo Thẩm định Dòng tiền &amp; Stress-Test Lãi vay
            </Text>
          </View>
          <Text style={styles.date}>Ngày lập: {formattedDate}</Text>
        </View>

        {/* 1. THÔNG SỐ ĐẦU VÀO */}
        <View style={styles.section} wrap={false}>
          <Text style={styles.sectionHeading}>
            1. Thông số tài sản &amp; Giả định tài chính
          </Text>
          <View style={styles.row}>
            <Text style={styles.label}>Giá trị bất động sản</Text>
            <Text style={styles.value}>{data.formatPrice}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Vốn tự có (Equity)</Text>
            <Text style={styles.value}>{data.formatEquity}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Khoản vay ngân hàng</Text>
            <Text style={styles.value}>
              {data.loanPcnt}% ({data.formatLoan})
            </Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Lãi suất tham chiếu &amp; Kỳ hạn vay</Text>
            <Text style={styles.value}>
              {data.interest}%/năm · {data.loanTerm} năm
            </Text>
          </View>
        </View>

        {/* 2. DÒNG TIỀN VẬN HÀNH */}
        <View style={styles.section} wrap={false}>
          <Text style={styles.sectionHeading}>
            2. Dòng tiền vận hành hàng tháng
          </Text>
          <View style={styles.row}>
            <Text style={styles.label}>Doanh thu cho thuê kỳ vọng</Text>
            <Text style={styles.value}>{data.formatRent}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>
              Thuế &amp; Chi phí vận hành ({data.opexPcnt}%)
            </Text>
            <Text style={styles.value}>- {data.formatOpex}</Text>
          </View>
          <View style={styles.row}>
            <Text style={styles.label}>Nghĩa vụ Gốc + Lãi trả ngân hàng</Text>
            <Text style={styles.value}>- {data.formatMonthlyPayment}</Text>
          </View>

          <View style={styles.cashflowCard}>
            <Text style={styles.cashflowLabel}>
              Dòng tiền thuần hàng tháng (Net Cashflow)
            </Text>
            <Text style={styles.cashflowValue}>{data.formatNetCashflow}</Text>
          </View>
        </View>

        {/* 3. HIỆU QUẢ CHIẾN LƯỢC DÀI HẠN */}
        <View style={styles.section} wrap={false}>
          <Text style={styles.sectionHeading}>
            3. Dự phóng hiệu quả tích sản sau {data.forecastYears} năm
          </Text>
          <View style={styles.statsContainer}>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>Tỷ suất lợi nhuận vốn (ROE)</Text>
              <Text style={styles.statValue}>{formattedRoe}% / năm</Text>
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>
                Giá trị tài sản ước tính năm thứ {data.forecastYears}
              </Text>
              <Text style={styles.statValue}>{data.formatFutureValue}</Text>
            </View>
          </View>

          <View style={{ marginTop: 8 }}>
            <View style={styles.row}>
              <Text style={styles.label}>Lợi nhuận gộp từ tăng giá vốn</Text>
              <Text style={styles.value}>{data.formatCapitalGain}</Text>
            </View>
            <View style={styles.row}>
              <Text style={styles.label}>Tổng dòng tiền thuê ròng cộng dồn</Text>
              <Text style={styles.value}>{data.formatAccumulatedRent}</Text>
            </View>

            <View style={styles.totalRow}>
              <Text style={styles.totalLabel}>
                TỔNG LỢI NHUẬN RÒNG DỰ KIẾN ({data.forecastYears} NĂM)
              </Text>
              <Text style={styles.totalValue}>{data.formatTotalProfit}</Text>
            </View>
          </View>
        </View>

        <View style={styles.footer} fixed>
          <Text>
            Báo cáo mô phỏng dựa trên giả định tài chính cá nhân; không thay thế
            cam kết tín dụng ngân hàng.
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
};
