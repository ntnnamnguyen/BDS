import { StyleSheet, Text, View } from "@react-pdf/renderer";

import { formatVND } from "@/features/investment/amortization";
import type { PublicQuoteSnapshot } from "@/features/quotes/schemas";
import {
  EXPORT_PALETTE,
  EXPORT_RADIUS,
} from "@/lib/export/brand-contract";
import { formatViDate } from "@/lib/format";
import {
  PDF_FONT_FAMILY,
  PDF_FONT_HEADING,
  PDF_FONT_MONO,
} from "@/lib/pdf/download-pdf";
import { PdfDocumentShell } from "@/lib/pdf/PdfDocumentShell";

export interface QuoteSheetPdfProps {
  quote: PublicQuoteSnapshot;
}

const styles = StyleSheet.create({
  content: {
    fontFamily: PDF_FONT_FAMILY,
    color: EXPORT_PALETTE.ink,
    lineHeight: 1.35,
  },
  titleBlock: { marginBottom: 12 },
  projectTitle: {
    fontFamily: PDF_FONT_HEADING,
    fontSize: 15,
    fontWeight: 600,
    color: EXPORT_PALETTE.ink,
  },
  subtitle: {
    fontFamily: PDF_FONT_FAMILY,
    fontSize: 8.5,
    color: EXPORT_PALETTE.body,
    marginTop: 2,
  },
  section: { marginBottom: 12 },
  sectionHeading: {
    fontFamily: PDF_FONT_HEADING,
    fontSize: 9.2,
    fontWeight: 600,
    color: EXPORT_PALETTE.pine,
    backgroundColor: EXPORT_PALETTE.pineTint,
    borderLeftWidth: 2.5,
    borderLeftColor: EXPORT_PALETTE.pine,
    paddingVertical: 4,
    paddingHorizontal: 8,
    marginBottom: 5,
  },
  kvRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 4,
    borderBottomWidth: 0.5,
    borderBottomColor: EXPORT_PALETTE.border,
  },
  kvLabel: {
    fontFamily: PDF_FONT_FAMILY,
    fontSize: 8,
    color: EXPORT_PALETTE.body,
    flex: 1.2,
  },
  kvValue: {
    fontFamily: PDF_FONT_FAMILY,
    fontSize: 8.1,
    fontWeight: 600,
    color: EXPORT_PALETTE.ink,
    textAlign: "right",
    flex: 1,
  },
  kvValueMono: {
    fontFamily: PDF_FONT_MONO,
    fontSize: 7.8,
    fontWeight: 500,
    color: EXPORT_PALETTE.ink,
    textAlign: "right",
    flex: 1,
  },
  highlightRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "center",
    paddingVertical: 6.5,
    paddingHorizontal: 8,
    backgroundColor: EXPORT_PALETTE.canvas,
    borderWidth: 0.75,
    borderColor: EXPORT_PALETTE.warnBorder,
    marginTop: 4,
    borderRadius: EXPORT_RADIUS.radiusCard,
  },
  highlightLabel: {
    fontFamily: PDF_FONT_FAMILY,
    fontSize: 8.4,
    fontWeight: 600,
    color: EXPORT_PALETTE.pine,
  },
  highlightValue: {
    fontFamily: PDF_FONT_MONO,
    fontSize: 9.8,
    fontWeight: 600,
    color: EXPORT_PALETTE.bronzeText,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: EXPORT_PALETTE.pine,
    paddingVertical: 4.5,
    paddingHorizontal: 6,
  },
  thText: {
    fontFamily: PDF_FONT_FAMILY,
    fontSize: 6.8,
    fontWeight: 600,
    color: EXPORT_PALETTE.onPine,
  },
  tableRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 4,
    paddingHorizontal: 6,
    borderBottomWidth: 0.5,
    borderBottomColor: EXPORT_PALETTE.border,
  },
  tableRowAlt: { backgroundColor: EXPORT_PALETTE.canvas },
  tableTotalRow: {
    flexDirection: "row",
    alignItems: "center",
    paddingVertical: 5,
    paddingHorizontal: 6,
    borderTopWidth: 1,
    borderTopColor: EXPORT_PALETTE.pine,
    backgroundColor: EXPORT_PALETTE.pineTint,
  },
  tdText: {
    fontFamily: PDF_FONT_FAMILY,
    fontSize: 7.2,
    color: EXPORT_PALETTE.ink,
  },
  tdMuted: {
    fontFamily: PDF_FONT_FAMILY,
    fontSize: 6.4,
    color: EXPORT_PALETTE.muted,
    marginTop: 1,
  },
  tdBold: {
    fontFamily: PDF_FONT_FAMILY,
    fontSize: 7.2,
    fontWeight: 600,
    color: EXPORT_PALETTE.pine,
  },
  tdMoney: {
    fontFamily: PDF_FONT_MONO,
    fontSize: 6.6,
    color: EXPORT_PALETTE.ink,
  },
  tdMoneyBold: {
    fontFamily: PDF_FONT_MONO,
    fontSize: 6.6,
    fontWeight: 600,
    color: EXPORT_PALETTE.pine,
  },
  colInstallment: { flex: 1.7, paddingRight: 4 },
  colTiming: { flex: 1.05, paddingRight: 4 },
  colMoney: { flex: 1.15, textAlign: "right" },
  noteBox: {
    marginTop: 6,
    padding: 7,
    backgroundColor: EXPORT_PALETTE.warnBg,
    borderLeftWidth: 2,
    borderLeftColor: EXPORT_PALETTE.bronze,
    borderRadius: EXPORT_RADIUS.radiusSharp,
  },
  noteText: {
    fontFamily: PDF_FONT_FAMILY,
    fontSize: 7.1,
    color: EXPORT_PALETTE.bronzeText,
  },
  advisorBox: {
    marginTop: 4,
    padding: 8,
    backgroundColor: EXPORT_PALETTE.canvas,
    borderLeftWidth: 2.5,
    borderLeftColor: EXPORT_PALETTE.pine,
    borderRadius: EXPORT_RADIUS.radiusSharp,
  },
  advisorLabel: {
    fontFamily: PDF_FONT_FAMILY,
    fontSize: 7.2,
    fontWeight: 600,
    color: EXPORT_PALETTE.pine,
    marginBottom: 2,
  },
  advisorText: {
    fontFamily: PDF_FONT_FAMILY,
    fontSize: 7.4,
    color: EXPORT_PALETTE.body,
  },
  kpiGrid: { flexDirection: "row", gap: 8, marginTop: 6 },
  kpiCard: {
    flex: 1,
    padding: 8,
    backgroundColor: EXPORT_PALETTE.canvas,
    borderWidth: 0.75,
    borderColor: EXPORT_PALETTE.border,
    borderRadius: EXPORT_RADIUS.radiusCard,
  },
  kpiLabel: {
    fontFamily: PDF_FONT_FAMILY,
    fontSize: 7,
    color: EXPORT_PALETTE.body,
  },
  kpiValue: {
    fontFamily: PDF_FONT_MONO,
    fontSize: 9.2,
    fontWeight: 600,
    color: EXPORT_PALETTE.pine,
    marginTop: 2.5,
  },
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
    <PdfDocumentShell
      title={`Phiếu tính giá ${quote.projectName} - ${quote.unitCode}`}
      docTypeLabel="Phiếu tính giá cố định · Thẩm định dòng tiền"
      generatedAt={`Lập ngày ${formatViDate(quote.createdAt)}`}
      docCode={`Mã phiếu: ${quote.shortCode.toUpperCase()}`}
      disclaimer={`Tài liệu mang tính chất tham khảo dựa trên CSBH ${quote.policyVersionCode} tại thời điểm lập phiếu — không phải cam kết lợi nhuận hay chào bán chính thức từ CĐT.`}
    >
      <View style={styles.content}>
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
            <Text style={styles.kvValueMono}>
              {formatVND(pricing.listedPriceWithVat)}
            </Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>
              Giá trước VAT{" "}
              {pricing.isKpbtEstimated
                ? "(tạm tính theo VAT)"
                : "(theo bảng hàng gốc)"}
            </Text>
            <Text style={styles.kvValueMono}>
              {formatVND(pricing.listedPriceBeforeVat)}
            </Text>
          </View>
          {pricing.discounts.map((discount, idx) => (
            <View key={`${discount.order}-${idx}`} style={styles.kvRow}>
              <Text style={styles.kvLabel}>Chiết khấu: {discount.label}</Text>
              <Text style={styles.kvValueMono}>
                -{formatVND(discount.amountWithVat)}
              </Text>
            </View>
          ))}
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>
              Giá thực trả HĐMB (sau chiết khấu)
            </Text>
            <Text style={styles.kvValueMono}>
              {formatVND(pricing.effectivePriceWithVat)}
            </Text>
          </View>
          <View style={styles.kvRow}>
            <Text style={styles.kvLabel}>
              Kinh phí bảo trì ({pricing.kpbtPercent}%{" "}
              {pricing.isKpbtEstimated ? "— tạm tính" : "— theo giá tách thuế"})
            </Text>
            <Text style={styles.kvValueMono}>
              {formatVND(pricing.kpbtAmount)}
            </Text>
          </View>
          <View style={styles.highlightRow} wrap={false}>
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
              <Text style={[styles.tdMoney, styles.colMoney]}>
                {formatMoneyOrDash(row.buyerAmount)}
              </Text>
              <Text style={[styles.tdMoney, styles.colMoney]}>
                {formatMoneyOrDash(row.bankAmount)}
              </Text>
              <Text style={[styles.tdMoney, styles.colMoney]}>
                {formatMoneyOrDash(row.kpbtAmount)}
              </Text>
              <Text style={[styles.tdMoneyBold, styles.colMoney]}>
                {formatVND(row.totalAmount)}
              </Text>
            </View>
          ))}
          <View style={styles.tableTotalRow} wrap={false}>
            <Text style={[styles.tdBold, styles.colInstallment]}>Tổng cộng</Text>
            <Text style={[styles.tdMuted, styles.colTiming]}>
              Tất cả các đợt
            </Text>
            <Text style={[styles.tdMoneyBold, styles.colMoney]}>
              {formatVND(totalBuyer)}
            </Text>
            <Text style={[styles.tdMoneyBold, styles.colMoney]}>
              {formatVND(totalBank)}
            </Text>
            <Text style={[styles.tdMoneyBold, styles.colMoney]}>
              {formatVND(totalKpbt)}
            </Text>
            <Text style={[styles.tdMoneyBold, styles.colMoney]}>
              {formatVND(grandTotal)}
            </Text>
          </View>
          {pricing.isKpbtEstimated ? (
            <View style={styles.noteBox} wrap={false}>
              <Text style={styles.noteText}>
                Lưu ý: {pricing.kpbtPercent}% KPBT đang tạm tính theo giá trước
                VAT ước tính (chưa có giá tách thuế chính thức từ CĐT).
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
              <Text style={[styles.tdMoney, styles.colTiming]}>
                {bucket.totalPercent}%
              </Text>
              <Text style={[styles.tdMoney, styles.colMoney]}>
                {formatMoneyOrDash(bucket.buyerAmount)}
              </Text>
              <Text style={[styles.tdMoney, styles.colMoney]}>
                {formatMoneyOrDash(bucket.bankAmount)}
              </Text>
              <Text style={[styles.tdMoney, styles.colMoney]}>
                {formatMoneyOrDash(bucket.kpbtAmount)}
              </Text>
              <Text style={[styles.tdMoneyBold, styles.colMoney]}>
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
              <Text style={styles.kvLabel}>Khoản vay / Tỷ lệ vay / Kỳ hạn</Text>
              <Text style={styles.kvValueMono}>
                {formatVND(loan.totalLoanAmount)} ({loan.selectedLtvPercent}% ·{" "}
                {loan.loanTermYears} năm)
              </Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={styles.kvLabel}>
                Hỗ trợ lãi suất ({loan.htlsMonths} tháng @ {loan.htlsRate}%)
              </Text>
              <Text style={styles.kvValueMono}>
                {formatVND(loan.promoMonthlyPayment)}/tháng
              </Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={styles.kvLabel}>{loan.postGraceBase.label}</Text>
              <Text style={styles.kvValueMono}>
                {formatVND(loan.postGraceBase.monthlyPayment)}/tháng
              </Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={styles.kvLabel}>{loan.postGracePlus2.label}</Text>
              <Text style={styles.kvValueMono}>
                {formatVND(loan.postGracePlus2.monthlyPayment)}/tháng
              </Text>
            </View>
            <View style={styles.kvRow}>
              <Text style={styles.kvLabel}>{loan.postGracePlus4.label}</Text>
              <Text style={styles.kvValueMono}>
                {formatVND(loan.postGracePlus4.monthlyPayment)}/tháng
              </Text>
            </View>
          </View>
        ) : null}

        {quote.advisorNote ? (
          <View style={styles.advisorBox} wrap={false}>
            <Text style={styles.advisorLabel}>Ghi chú tư vấn</Text>
            <Text style={styles.advisorText}>{quote.advisorNote}</Text>
          </View>
        ) : null}
      </View>
    </PdfDocumentShell>
  );
}
