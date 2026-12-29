import { StyleSheet, Text, View } from "@react-pdf/renderer";

import type { InvestmentReportData } from "@/features/investment/calculator";
import {
  EXPORT_BRAND,
  EXPORT_PALETTE,
  EXPORT_RADIUS,
} from "@/lib/export/brand-contract";
import { formatViDate } from "@/lib/format";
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
    lineHeight: 1.4,
  },
  section: { marginBottom: 14 },
  sectionHeading: {
    fontFamily: PDF_FONT_HEADING,
    fontSize: 10,
    fontWeight: 600,
    color: EXPORT_PALETTE.pine,
    marginBottom: 6,
    backgroundColor: EXPORT_PALETTE.pineTint,
    paddingVertical: 4.5,
    paddingHorizontal: 8,
    borderLeftWidth: 2.5,
    borderLeftColor: EXPORT_PALETTE.pine,
  },
  row: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 5.5,
    borderBottomWidth: 0.5,
    borderBottomColor: EXPORT_PALETTE.border,
  },
  label: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 8.5,
    color: EXPORT_PALETTE.body,
  },
  value: {
    fontFamily: PDF_FONT_MONO,
    fontSize: 8.4,
    fontWeight: 500,
    color: EXPORT_PALETTE.ink,
  },
  cashflowCard: {
    marginTop: 8,
    paddingVertical: 11,
    paddingHorizontal: 14,
    backgroundColor: EXPORT_PALETTE.pine,
    borderRadius: EXPORT_RADIUS.radiusCard,
  },
  cashflowLabel: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 8,
    fontWeight: 500,
    color: EXPORT_PALETTE.onPineSoft,
  },
  cashflowValue: {
    fontFamily: PDF_FONT_MONO,
    fontSize: 15,
    fontWeight: 600,
    color: EXPORT_PALETTE.onPine,
    marginTop: 3,
  },
  statsContainer: { flexDirection: "row", gap: 10, marginTop: 6 },
  statBox: {
    flex: 1,
    padding: 10,
    borderWidth: 0.75,
    borderColor: EXPORT_PALETTE.warnBorder,
    backgroundColor: EXPORT_PALETTE.canvas,
    borderRadius: EXPORT_RADIUS.radiusCard,
  },
  statLabel: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 7.4,
    fontWeight: 500,
    color: EXPORT_PALETTE.body,
    marginBottom: 3,
  },
  statValue: {
    fontFamily: PDF_FONT_MONO,
    fontSize: 11.2,
    fontWeight: 600,
    color: EXPORT_PALETTE.pine,
  },
  statSubtext: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 7.2,
    color: EXPORT_PALETTE.body,
    marginTop: 2,
  },
  summaryRows: { marginTop: 8 },
  totalRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    marginTop: 10,
    paddingTop: 8,
    borderTopWidth: 1.25,
    borderTopColor: EXPORT_PALETTE.pine,
  },
  totalLabel: {
    fontFamily: PDF_FONT_HEADING,
    fontSize: 10,
    fontWeight: 600,
    color: EXPORT_PALETTE.pine,
  },
  totalValue: {
    fontFamily: PDF_FONT_MONO,
    fontSize: 13,
    fontWeight: 600,
    color: EXPORT_PALETTE.bronzeText,
  },
});

export const InvestmentReport = ({ data }: { data: InvestmentReportData }) => {
  const formattedDate = formatViDate(new Date());
  const formattedRoe = Number.isFinite(data.roe)
    ? data.roe.toFixed(2).replace(/\.00$/, "")
    : "0";
  const showEffectiveRoe =
    typeof data.effectiveRoeOnTotalCash === "number" &&
    Number.isFinite(data.effectiveRoeOnTotalCash) &&
    Math.abs(data.effectiveRoeOnTotalCash - data.roe) >= 0.1;
  const formattedEffectiveRoe = showEffectiveRoe
    ? data.effectiveRoeOnTotalCash!.toFixed(2).replace(/\.00$/, "")
    : null;

  return (
    <PdfDocumentShell
      title={`Báo cáo dòng tiền chung cư ${data.forecastYears} năm — ${EXPORT_BRAND.name}`}
      docTypeLabel="Báo cáo Thẩm định Dòng tiền & Stress-Test Lãi vay"
      generatedAt={`Ngày lập: ${formattedDate}`}
      disclaimer="Báo cáo mô phỏng dựa trên giả định tài chính cá nhân; không thay thế cam kết tín dụng ngân hàng."
    >
      <View style={styles.content}>
        {/* 1. THÔNG SỐ ĐẦU VÀO */}
        <View style={styles.section} wrap={false}>
          <Text style={styles.sectionHeading}>
            1. Thông số tài sản &amp; Giả định tài chính
          </Text>
          <View style={styles.row}>
            <Text style={styles.label}>Giá trị căn hộ</Text>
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
              <Text style={styles.statLabel}>
                ROE vốn ban đầu (trước thuế TNCN 2% &amp; phí bán)
              </Text>
              <Text style={styles.statValue}>{formattedRoe}% / năm</Text>
              {formattedEffectiveRoe ? (
                <Text style={styles.statSubtext}>
                  Trên tổng tiền túi: {formattedEffectiveRoe}% / năm
                </Text>
              ) : null}
            </View>
            <View style={styles.statBox}>
              <Text style={styles.statLabel}>
                Giá trị tài sản ước tính năm thứ {data.forecastYears}
              </Text>
              <Text style={styles.statValue}>{data.formatFutureValue}</Text>
            </View>
          </View>

          <View style={styles.summaryRows}>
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
                Tổng lợi nhuận ròng dự kiến ({data.forecastYears} năm)
              </Text>
              <Text style={styles.totalValue}>{data.formatTotalProfit}</Text>
            </View>
          </View>
        </View>
      </View>
    </PdfDocumentShell>
  );
};
