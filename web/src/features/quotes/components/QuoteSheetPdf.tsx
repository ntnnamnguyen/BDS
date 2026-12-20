import { Document, Page, StyleSheet, Text, View } from "@react-pdf/renderer";

import { formatVND } from "@/features/investment/amortization";
import type { PublicQuoteSnapshot } from "@/features/quotes/schemas";
import { formatViDate } from "@/lib/format";
import { PDF_FONT_FAMILY } from "@/lib/pdf/download-pdf";

export interface QuoteSheetPdfProps {
  quote: PublicQuoteSnapshot;
}

const styles = StyleSheet.create({
  page: {
    paddingTop: 32,
    paddingBottom: 52,
    paddingHorizontal: 36,
    backgroundColor: "#FFFFFF",
    fontFamily: PDF_FONT_FAMILY,
    color: "#161817",
    lineHeight: 1.35,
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
  brandName: {
    fontSize: 12.5,
    fontWeight: 700,
    color: "#183930",
    letterSpacing: 0.4,
  },
  reportTag: {
    fontSize: 7.5,
    fontWeight: 600,
    color: "#6B4723",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    marginTop: 2,
  },
  headerMeta: { alignItems: "flex-end" },
  metaText: { fontSize: 7.5, color: "#4F4C46" },
  codeText: {
    fontSize: 8.5,
    fontWeight: 700,
    color: "#183930",
    marginTop: 2,
  },
  titleBlock: { marginBottom: 12 },
  projectTitle: { fontSize: 14, fontWeight: 700, color: "#161817" },
  subtitle: { fontSize: 8.5, color: "#4F4C46", marginTop: 2 },
  section: { marginBottom: 12 },
  sectionHeading: {
    fontSize: 8,
    fontWeight: 700,
    color: "#183930",
    textTransform: "uppercase",
    letterSpacing: 0.5,
    backgroundColor: "#E8F0ED",
    borderLeftWidth: 2.5,
    borderLeftColor: "#183930",
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginBottom: 5,
  },
  kvRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    paddingVertical: 4,
    borderBottomWidth: 0.5,
    borderBottomColor: "#DED9CE",
  },
  kvLabel: { fontSize: 8, color: "#4F4C46", flex: 1.2 },
  kvValue: {
    fontSize: 8.2,
    fontWeight: 600,
    color: "#161817",
    textAlign: "right",
    flex: 1,
  },
  highlightRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6,
    paddingHorizontal: 8,
    backgroundColor: "#F5F3EE",
    borderWidth: 0.75,
    borderColor: "#E5D4BD",
    marginTop: 4,
    borderRadius: 3,
  },
  highlightLabel: { fontSize: 8.5, fontWeight: 700, color: "#183930" },
  highlightValue: { fontSize: 10.5, fontWeight: 700, color: "#6B4723" },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: "#183930",
    paddingVertical: 4.5,
    paddingHorizontal: 6,
  },
  thText: {
    fontSize: 6.8,
    fontWeight: 700,
    color: "#FFFFFF",
    textTransform: "uppercase",
  },
  tableRow: {
    flexDirection: "row",
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: "#DED9CE",
  },
  tableRowAlt: { backgroundColor: "#F9F8F5" },
  tableTotalRow: {
    flexDirection: "row",
    paddingVertical: 5,
    paddingHorizontal: 6,
    borderTopWidth: 1,
    borderTopColor: "#183930",
    backgroundColor: "#E8F0ED",
  },
  tdText: { fontSize: 7.2, color: "#161817" },
  tdMuted: { fontSize: 6.5, color: "#66625B", marginTop: 1 },
  tdBold: { fontSize: 7.3, fontWeight: 700, color: "#183930" },
  colInstallment: { flex: 1.8, paddingRight: 4 },
  colTiming: { flex: 1.15, paddingRight: 4 },
  colMoney: { flex: 1.05, textAlign: "right" },
  noteBox: {
    marginTop: 6,
    padding: 7,
    backgroundColor: "#FCF6EC",
    borderLeftWidth: 2,
    borderLeftColor: "#8E6338",
  },
  noteText: { fontSize: 7.1, color: "#6B4723" },
  kpiGrid: { flexDirection: "row", gap: 8, marginTop: 4 },
  kpiCard: {
    flex: 1,
    padding: 8,
    backgroundColor: "#F5F3EE",
    borderWidth: 0.75,
    borderColor: "#DED9CE",
    borderRadius: 3,
  },
  kpiLabel: { fontSize: 6.8, color: "#4F4C46", textTransform: "uppercase" },
  kpiValue: {
    fontSize: 9.5,
    fontWeight: 700,
    color: "#183930",
    marginTop: 2,
  },
  footer: {
    position: "absolute",
    bottom: 20,
    left: 36,
    right: 36,
    borderTopWidth: 0.75,
    borderTopColor: "#DED9CE",
    paddingTop: 6,
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "flex-end",
    gap: 10,
  },
  footerLeft: { flex: 1 },
  footerAdvisor: { fontSize: 6.8, color: "#183930", fontWeight: 600 },
  footerDisclaimer: { fontSize: 6.5, color: "#66625B", marginTop: 2 },
  pageNumber: { fontSize: 7, color: "#4F4C46", fontWeight: 600 },
});

function formatMoneyOrDash(amount: number): string {
  return amount > 0 ? formatVND(amount) : "—";
}

export function QuoteSheetPdf({ quote }: QuoteSheetPdfProps) {
  const { pricing, schedule, yearlySummary, loan, pvCost, totalBuyerEquity } =
    quote.computedSnapshot;

  const totalBuyer = schedule.reduce((sum, r) => sum + r.buyerAmount, 0);
  const totalBank = schedule.reduce((sum, r) => sum + r.bankAmount, 0);
  const totalKpbt = schedule.reduce((sum, r) => sum + r.kpbtAmount, 0);
  const grandTotal = schedule.reduce((sum, r) => sum + r.totalAmount, 0);

  return (
    <Document title={`Phiếu tính giá ${quote.projectName} - ${quote.unitCode}`}>
      <Page size="A4" style={styles.page}>
        {/* Header */}
        <View style={styles.header}>
          <View>
            <Text style={styles.brandName}>THẾ NAM ADVISORY</Text>
            <Text style={styles.reportTag}>
              Phiếu tính giá cố định · Thẩm định dòng tiền
            </Text>
          </View>
          <View style={styles.headerMeta}>
            <Text style={styles.metaText}>
              Lập ngày {formatViDate(quote.createdAt)}
            </Text>
            <Text style={styles.codeText}>
              Mã phiếu: {quote.shortCode.toUpperCase()}
            </Text>
          </View>
        </View>

        <View style={styles.titleBlock}>
          <Text style={styles.projectTitle}>
            {quote.projectName} — Căn {quote.unitCode}
          </Text>
          <Text style={styles.subtitle}>
            Phương án: {quote.computedSnapshot.schemeName} · CSBH:{" "}
            {quote.policyVersionCode} ({quote.policyTitle})
          </Text>
        </View>

        {/* Table 1: Pricing breakdown */}
        <View style={styles.section}>
          <Text style={styles.sectionHeading}>
            1. Thông tin căn hộ &amp; Bóc tách giá
          </Text>
          {quote.customerName ? (
            <View style={styles.kvRow}>
              <Text style={styles.kvLabel}>Kính gửi khách hàng</Text>
              <Text style={styles.kvValue}>{quote.customerName}</Text>
            </View>
          ) : null}
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Mã căn / Loại căn / Diện tích</Text>
            <Text style={styles.kvValue}>
              {[
                quote.unitCode,
                quote.unitType ?? "",
                quote.areaNetSqm ? `${quote.areaNetSqm} m²` : "",
              ]
                .filter(Boolean)
                .join(" · ")}
            </Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>Giá niêm yết gồm VAT</Text>
            <Text style={styles.kvValue}>
              {formatVND(pricing.listedPriceWithVat)}
            </Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>
              Giá trước VAT{" "}
              {pricing.isKpbtEstimated ? "(tạm tính theo VAT)" : "(theo bảng hàng gốc)"}
            </Text>
            <Text style={styles.kvValue}>
              {formatVND(pricing.listedPriceBeforeVat)}
            </Text>
          </View>
          {pricing.discounts.map((discount, idx) => (
            <View key={`${discount.order}-${idx}`} style={styles.kvRow}>
              <Text style={styles.kvLabel}>
                Chiết khấu: {discount.label}
              </Text>
              <Text style={styles.kvValue}>
                -{formatVND(discount.amountWithVat)}
              </Text>
            </View>
          ))}
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>
              Giá thực trả HĐMB (sau chiết khấu)
            </Text>
            <Text style={styles.kvValue}>
              {formatVND(pricing.effectivePriceWithVat)}
            </Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>
              Kinh phí bảo trì ({pricing.kpbtPercent}%{" "}
              {pricing.isKpbtEstimated ? "— tạm tính" : "— theo giá tách thuế"})
            </Text>
            <Text style={styles.kvValue}>{formatVND(pricing.kpbtAmount)}</Text>
          </View>
          <View style={styles.highlightRow}>
            <Text style={styles.highlightLabel}>
              Tổng thanh toán gồm {pricing.kpbtPercent}% KPBT
            </Text>
            <Text style={styles.highlightValue}>
              {formatVND(pricing.totalPayableWithKpbt)}
            </Text>
          </View>
        </View>

        {/* Table 2: Installment schedule */}
        <View style={styles.section}>
          <Text style={styles.sectionHeading}>
            2. Lộ trình thanh toán chi tiết ({schedule.length} dòng)
          </Text>
          <View style={styles.tableHeader} wrap={false}>
            <Text style={[styles.thText, styles.colInstallment]}>Đợt</Text>
            <Text style={[styles.thText, styles.colTiming]}>Mốc</Text>
            <Text style={[styles.thText, styles.colMoney]}>Khách tự đóng</Text>
            <Text style={[styles.thText, styles.colMoney]}>NH giải ngân</Text>
            <Text style={[styles.thText, styles.colMoney]}>KPBT</Text>
            <Text style={[styles.thText, styles.colMoney]}>Tổng đợt</Text>
          </View>
          {schedule.map((row, index) => (
            <View
              key={`${row.order}-${index}`}
              style={[styles.tableRow, index % 2 === 1 ? styles.tableRowAlt : {}]}
              wrap={false}
            >
              <View style={styles.colInstallment}>
                <Text style={styles.tdText}>{row.label}</Text>
                {row.buyerPercent + row.bankPercent > 0 ? (
                  <Text style={styles.tdMuted}>
                    {row.buyerPercent}% khách · {row.bankPercent}% NH
                  </Text>
                ) : null}
              </View>
              <Text style={[styles.tdText, styles.colTiming]}>
                {row.timingLabel}
              </Text>
              <Text style={[styles.tdText, styles.colMoney]}>
                {formatMoneyOrDash(row.buyerAmount)}
              </Text>
              <Text style={[styles.tdText, styles.colMoney]}>
                {formatMoneyOrDash(row.bankAmount)}
              </Text>
              <Text style={[styles.tdText, styles.colMoney]}>
                {formatMoneyOrDash(row.kpbtAmount)}
              </Text>
              <Text style={[styles.tdBold, styles.colMoney]}>
                {formatVND(row.totalAmount)}
              </Text>
            </View>
          ))}
          <View style={styles.tableTotalRow} wrap={false}>
            <Text style={[styles.tdBold, styles.colInstallment]}>Tổng cộng</Text>
            <Text style={[styles.tdMuted, styles.colTiming]}>
              Tất cả các đợt
            </Text>
            <Text style={[styles.tdBold, styles.colMoney]}>
              {formatVND(totalBuyer)}
            </Text>
            <Text style={[styles.tdBold, styles.colMoney]}>
              {formatVND(totalBank)}
            </Text>
            <Text style={[styles.tdBold, styles.colMoney]}>
              {formatVND(totalKpbt)}
            </Text>
            <Text style={[styles.tdBold, styles.colMoney]}>
              {formatVND(grandTotal)}
            </Text>
          </View>
          {pricing.isKpbtEstimated ? (
            <View style={styles.noteBox} wrap={false}>
              <Text style={styles.noteText}>
                Lưu ý: {pricing.kpbtPercent}% KPBT đang tạm tính theo giá trước VAT ước tính (chưa có
                giá tách thuế chính thức từ CĐT).
              </Text>
            </View>
          ) : null}
        </View>

        {/* Table 3: Yearly summary + Loan / Stress test + PV_cost */}
        <View style={styles.section}>
          <Text style={styles.sectionHeading}>
            3. Gom vốn theo năm &amp; Hiệu quả chi phí vốn
          </Text>
          <View style={styles.tableHeader} wrap={false}>
            <Text style={[styles.thText, styles.colInstallment]}>Năm</Text>
            <Text style={[styles.thText, styles.colTiming]}>Tỷ trọng</Text>
            <Text style={[styles.thText, styles.colMoney]}>Khách tự đóng</Text>
            <Text style={[styles.thText, styles.colMoney]}>NH giải ngân</Text>
            <Text style={[styles.thText, styles.colMoney]}>KPBT</Text>
            <Text style={[styles.thText, styles.colMoney]}>Tổng năm</Text>
          </View>
          {yearlySummary.map((bucket, index) => (
            <View
              key={bucket.yearKey}
              style={[styles.tableRow, index % 2 === 1 ? styles.tableRowAlt : {}]}
              wrap={false}
            >
              <Text style={[styles.tdText, styles.colInstallment]}>
                {bucket.label}
              </Text>
              <Text style={[styles.tdText, styles.colTiming]}>
                {bucket.totalPercent}%
              </Text>
              <Text style={[styles.tdText, styles.colMoney]}>
                {formatMoneyOrDash(bucket.buyerAmount)}
              </Text>
              <Text style={[styles.tdText, styles.colMoney]}>
                {formatMoneyOrDash(bucket.bankAmount)}
              </Text>
              <Text style={[styles.tdText, styles.colMoney]}>
                {formatMoneyOrDash(bucket.kpbtAmount)}
              </Text>
              <Text style={[styles.tdBold, styles.colMoney]}>
                {formatVND(bucket.totalAmount)}
              </Text>
            </View>
          ))}

          <View style={styles.kpiGrid} wrap={false}>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>Tổng vốn tự có (gồm KPBT)</Text>
              <Text style={styles.kpiValue}>{formatVND(totalBuyerEquity)}</Text>
            </View>
            <View style={styles.kpiCard}>
              <Text style={styles.kpiLabel}>
                Chi phí thực quy đổi ({quote.opportunityRatePercent}%/năm)
              </Text>
              <Text style={styles.kpiValue}>{formatVND(pvCost)}</Text>
            </View>
          </View>
        </View>

        {loan ? (
          <View style={styles.section} wrap={false}>
            <Text style={styles.sectionHeading}>
              4. Phương án vay &amp; Stress-test sau ân hạn
            </Text>
            <View style={styles.kvRow}>
              <Text style={styles.kvLabel}>
                Khoản vay / Tỷ lệ vay / Kỳ hạn
              </Text>
              <Text style={styles.kvValue}>
                {formatVND(loan.totalLoanAmount)} ({loan.selectedLtvPercent}% ·{" "}
                {loan.loanTermYears} năm)
              </Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={styles.kvLabel}>
                Hỗ trợ lãi suất ({loan.htlsMonths} tháng @ {loan.htlsRate}%)
              </Text>
              <Text style={styles.kvValue}>
                {formatVND(loan.promoMonthlyPayment)}/tháng
              </Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={styles.kvLabel}>{loan.postGraceBase.label}</Text>
              <Text style={styles.kvValue}>
                {formatVND(loan.postGraceBase.monthlyPayment)}/tháng
              </Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={styles.kvLabel}>{loan.postGracePlus2.label}</Text>
              <Text style={styles.kvValue}>
                {formatVND(loan.postGracePlus2.monthlyPayment)}/tháng
              </Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={styles.kvLabel}>{loan.postGracePlus4.label}</Text>
              <Text style={styles.kvValue}>
                {formatVND(loan.postGracePlus4.monthlyPayment)}/tháng
              </Text>
            </View>
          </View>
        ) : null}

        {/* Fixed footer */}
        <View style={styles.footer} fixed>
          <View style={styles.footerLeft}>
            {quote.advisorNote ? (
              <Text style={styles.footerAdvisor}>
                Ghi chú tư vấn: {quote.advisorNote}
              </Text>
            ) : null}
            <Text style={styles.footerDisclaimer}>
              Tài liệu mang tính chất tham khảo dựa trên CSBH {quote.policyVersionCode} tại thời điểm lập phiếu — không phải cam kết lợi nhuận hay chào bán chính thức từ CĐT.
            </Text>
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
