import { StyleSheet, Text, View } from "@react-pdf/renderer";

import { formatVND } from "@/features/investment/calculator";
import type {
  ProjectComparisonBenchmark,
  ProjectComparisonItem,
} from "@/features/projects/compare";
import {
  COMPARE_PAYMENT_MODE_LABELS,
  formatCashflowBillion,
  formatCashflowMonthlyMillions,
  formatCashflowPercent,
  type ComparePaymentMode,
  type ProjectComparisonCashflowResult,
  type ProjectComparisonCashflowWinners,
} from "@/features/projects/compare-cashflow";
import { getSalesStatusLabel } from "@/features/projects/schemas";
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

function formatMillionPerSqm(value: number): string {
  const millions = value / 1_000_000;
  return `${millions.toFixed(1).replace(/\.0$/, "").replace(".", ",")} tr/m²`;
}

const styles = StyleSheet.create({
  content: {
    fontFamily: PDF_FONT_BODY,
    color: EXPORT_PALETTE.ink,
  },
  title: {
    fontFamily: PDF_FONT_HEADING,
    fontSize: 18,
    fontWeight: 700,
    lineHeight: 1.25,
    color: EXPORT_PALETTE.ink,
    paddingLeft: 0.5,
    marginBottom: 10,
  },
  summaryPairRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
    alignItems: "stretch",
  },
  benchmarkBox: {
    backgroundColor: EXPORT_PALETTE.canvas,
    borderWidth: 0.75,
    borderColor: EXPORT_PALETTE.border,
    borderRadius: EXPORT_RADIUS.radiusCard,
    paddingVertical: 7,
    paddingHorizontal: 10,
    marginBottom: 8,
    justifyContent: "center",
  },
  benchmarkBoxFlex: {
    flex: 1,
    marginBottom: 0,
  },
  benchmarkText: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 9.5,
    fontWeight: 600,
    lineHeight: 1.35,
    color: EXPORT_PALETTE.ink,
  },
  benchmarkValue: {
    fontFamily: PDF_FONT_MONO,
    fontSize: 9.5,
    fontWeight: 600,
    lineHeight: 1.35,
    color: EXPORT_PALETTE.pine,
  },
  highlightsRow: {
    flexDirection: "row",
    gap: 8,
    marginBottom: 10,
  },
  highlightCard: {
    flex: 1,
    backgroundColor: EXPORT_PALETTE.surface,
    borderWidth: 0.75,
    borderColor: EXPORT_PALETTE.border,
    borderRadius: EXPORT_RADIUS.radiusCard,
    paddingVertical: 7,
    paddingHorizontal: 10,
    justifyContent: "center",
  },
  highlightLabel: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 8.5,
    lineHeight: 1.3,
    color: EXPORT_PALETTE.muted,
  },
  highlightBottom: {
    flexDirection: "row",
    justifyContent: "space-between",
    alignItems: "baseline",
    marginTop: 2.5,
    gap: 6,
  },
  highlightName: {
    fontFamily: PDF_FONT_HEADING,
    fontSize: 10.5,
    fontWeight: 600,
    lineHeight: 1.25,
    color: EXPORT_PALETTE.ink,
    flexShrink: 1,
  },
  highlightMetric: {
    fontFamily: PDF_FONT_MONO,
    fontSize: 9.5,
    fontWeight: 600,
    lineHeight: 1.25,
    color: EXPORT_PALETTE.pine,
    flexShrink: 0,
  },
  tableHeader: {
    flexDirection: "row",
    backgroundColor: EXPORT_PALETTE.pineTint,
    borderTopWidth: 1,
    borderBottomWidth: 1,
    borderColor: EXPORT_PALETTE.pineBorder,
    paddingVertical: 7,
    paddingHorizontal: 8,
  },
  row: {
    flexDirection: "row",
    borderBottomWidth: 0.6,
    borderBottomColor: EXPORT_PALETTE.border,
    paddingVertical: 7,
    paddingHorizontal: 8,
  },
  rowAlt: {
    backgroundColor: EXPORT_PALETTE.canvas,
  },
  rowRisk: {
    backgroundColor: EXPORT_PALETTE.riskBg,
  },
  labelCol: {
    width: "21%",
    paddingRight: 8,
  },
  itemCol: {
    flex: 1,
    paddingHorizontal: 6,
  },
  thLabel: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 9.5,
    fontWeight: 600,
    lineHeight: 1.3,
    color: EXPORT_PALETTE.pine,
  },
  thProject: {
    fontFamily: PDF_FONT_HEADING,
    fontSize: 11.5,
    fontWeight: 600,
    lineHeight: 1.25,
    color: EXPORT_PALETTE.pine,
  },
  thMeta: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 8.5,
    lineHeight: 1.3,
    color: EXPORT_PALETTE.muted,
    marginTop: 2,
  },
  labelText: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 9.5,
    fontWeight: 600,
    lineHeight: 1.35,
    color: EXPORT_PALETTE.body,
  },
  labelSafe: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 9.5,
    fontWeight: 600,
    lineHeight: 1.35,
    color: EXPORT_PALETTE.safeText,
  },
  labelWarn: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 9.5,
    fontWeight: 600,
    lineHeight: 1.35,
    color: EXPORT_PALETTE.warnText,
  },
  labelRisk: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 9.5,
    fontWeight: 600,
    lineHeight: 1.35,
    color: EXPORT_PALETTE.riskText,
  },
  cellText: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 9.5,
    lineHeight: 1.38,
    color: EXPORT_PALETTE.ink,
  },
  cellMono: {
    fontFamily: PDF_FONT_MONO,
    fontSize: 9.5,
    fontWeight: 500,
    lineHeight: 1.35,
    color: EXPORT_PALETTE.ink,
  },
  cellStrong: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 9.5,
    fontWeight: 600,
    lineHeight: 1.35,
    color: EXPORT_PALETTE.ink,
  },
  badgeSafeBox: {
    alignSelf: "flex-start",
    backgroundColor: EXPORT_PALETTE.safeBg,
    borderWidth: 0.6,
    borderColor: EXPORT_PALETTE.safeBorder,
    borderRadius: EXPORT_RADIUS.radiusCard,
    paddingVertical: 2,
    paddingHorizontal: 5,
    marginTop: 3.5,
  },
  badgeSafeText: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 8,
    fontWeight: 600,
    lineHeight: 1.2,
    color: EXPORT_PALETTE.safeText,
  },
  mutedText: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 8.5,
    lineHeight: 1.35,
    color: EXPORT_PALETTE.muted,
    marginTop: 2.5,
  },
  bulletText: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 9.2,
    lineHeight: 1.38,
    color: EXPORT_PALETTE.body,
    marginBottom: 2.5,
  },
  bulletRiskText: {
    fontFamily: PDF_FONT_BODY,
    fontSize: 9.2,
    lineHeight: 1.38,
    color: EXPORT_PALETTE.ink,
    marginBottom: 2.5,
  },
});

interface ComparisonReportPdfProps {
  items: readonly ProjectComparisonItem[];
  benchmark: ProjectComparisonBenchmark;
  unitCategoryLabel?: string | null;
  paymentMode?: ComparePaymentMode;
  cashflowBySlug?: Readonly<Record<string, ProjectComparisonCashflowResult>>;
  cashflowWinners?: ProjectComparisonCashflowWinners;
}

function SafeBadge({ label }: { label: string }) {
  return (
    <View style={styles.badgeSafeBox}>
      <Text style={styles.badgeSafeText}>{label}</Text>
    </View>
  );
}

export function ComparisonReportPdf({
  items,
  benchmark,
  unitCategoryLabel = null,
  paymentMode = "none",
  cashflowBySlug,
  cashflowWinners,
}: ComparisonReportPdfProps) {
  const generatedAt = new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(new Date());
  const isCashflowActive =
    Boolean(unitCategoryLabel) &&
    paymentMode !== "none" &&
    Boolean(cashflowBySlug);
  const startRestWithAlt =
    Boolean(unitCategoryLabel) &&
    !(isCashflowActive && paymentMode !== "htls_loan");
  const payModeLabel = isCashflowActive
    ? COMPARE_PAYMENT_MODE_LABELS[paymentMode]
    : null;
  const showBenchmarkBox =
    benchmark.averagePricePerSqm !== null &&
    (!unitCategoryLabel || benchmark.itemsWithPriceCount >= 2);
  const titleText = `So sánh ${items.length} dự án lựa chọn${
    unitCategoryLabel
      ? ` · Phân khúc ${unitCategoryLabel}${payModeLabel ? ` · ${payModeLabel}` : ""}`
      : ""
  }`;
  const isCompactSummaryPair =
    showBenchmarkBox && benchmark.highlights.length === 1;
  const singleHighlight = isCompactSummaryPair
    ? benchmark.highlights[0]
    : null;

  return (
    <PdfDocumentShell
      title={`Bảng So Sánh Dự Án BĐS — ${EXPORT_BRAND.name}`}
      docTypeLabel="Bảng So Sánh Dự Án · Bản in Light Mode chuẩn"
      orientation="landscape"
      generatedAt={`Ngày xuất: ${generatedAt}`}
      disclaimer={
        isCashflowActive
          ? "Số liệu dòng tiền mô phỏng tham khảo theo căn mẫu và CSBH đang chọn; không thay thế Phiếu tính giá chính thức (/q/[code]) hoặc tư vấn pháp lý/tài chính."
          : "Tài liệu tổng hợp phục vụ đối chiếu cá nhân; không thay thế tư vấn pháp lý hoặc tài chính chính thức."
      }
    >
      <View style={styles.content}>
        <Text style={styles.title}>{titleText}</Text>

        {isCompactSummaryPair && singleHighlight ? (
          <View style={styles.summaryPairRow} wrap={false}>
            <View style={[styles.benchmarkBox, styles.benchmarkBoxFlex]}>
              <Text style={styles.benchmarkText}>
                Đơn giá TB nhóm
                {unitCategoryLabel ? ` (${unitCategoryLabel})` : ""} (
                {benchmark.itemsWithPriceCount}/{items.length} dự án):{" "}
                <Text style={styles.benchmarkValue}>
                  {formatVND(benchmark.averagePricePerSqm!)}/m²
                </Text>
              </Text>
            </View>
            <View style={styles.highlightCard}>
              <Text style={styles.highlightLabel}>{singleHighlight.label}</Text>
              <View style={styles.highlightBottom}>
                <Text style={styles.highlightName}>
                  {singleHighlight.projectName}
                </Text>
                <Text style={styles.highlightMetric}>
                  {singleHighlight.metric}
                </Text>
              </View>
            </View>
          </View>
        ) : (
          <>
            {showBenchmarkBox ? (
              <View style={styles.benchmarkBox} wrap={false}>
                <Text style={styles.benchmarkText}>
                  Đơn giá tham chiếu trung bình nhóm
                  {unitCategoryLabel ? ` (${unitCategoryLabel})` : ""} (
                  {benchmark.itemsWithPriceCount}/{items.length} dự án):{" "}
                  <Text style={styles.benchmarkValue}>
                    {formatVND(benchmark.averagePricePerSqm!)}/m²
                  </Text>
                </Text>
              </View>
            ) : null}

            {benchmark.highlights.length > 0 ? (
              <View style={styles.highlightsRow} wrap={false}>
                {benchmark.highlights.map((highlight) => (
                  <View key={highlight.key} style={styles.highlightCard}>
                    <Text style={styles.highlightLabel}>{highlight.label}</Text>
                    <View style={styles.highlightBottom}>
                      <Text style={styles.highlightName}>
                        {highlight.projectName}
                      </Text>
                      <Text style={styles.highlightMetric}>
                        {highlight.metric}
                      </Text>
                    </View>
                  </View>
                ))}
              </View>
            ) : null}
          </>
        )}

        <View style={styles.tableHeader} fixed>
          <View style={styles.labelCol}>
            <Text style={styles.thLabel}>Tiêu chí thẩm định</Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              <Text style={styles.thProject}>{item.name}</Text>
              <Text style={styles.thMeta}>{item.productTypeLabel}</Text>
            </View>
          ))}
        </View>

        {unitCategoryLabel ? (
          <View style={styles.row} wrap={false}>
            <View style={styles.labelCol}>
              <Text style={styles.labelText}>
                {`Tổng tiền ước tính (${unitCategoryLabel})`}
              </Text>
            </View>
            {items.map((item) => {
              const breakdown = item.activeUnitBreakdown;
              return (
                <View key={item.slug} style={styles.itemCol}>
                  {breakdown ? (
                    <>
                      <Text style={styles.cellMono}>
                        {breakdown.totalPriceLabel || "Chưa có giá theo căn"}
                      </Text>
                      {breakdown.estimatedEquityLabel ? (
                        <Text style={styles.mutedText}>
                          {`Vốn ban đầu (${
                            breakdown.equitySource === "ACTIVE_POLICY"
                              ? `${breakdown.equityRatioPercent}%`
                              : `tham khảo ${breakdown.equityRatioPercent}%`
                          }): ${breakdown.estimatedEquityLabel}`}
                        </Text>
                      ) : null}
                    </>
                  ) : (
                    <Text style={styles.mutedText}>
                      {`Không có loại căn ${unitCategoryLabel}`}
                    </Text>
                  )}
                </View>
              );
            })}
          </View>
        ) : null}

        {isCashflowActive && cashflowBySlug ? (
          <>
            <View style={[styles.row, styles.rowAlt]} wrap={false}>
              <View style={styles.labelCol}>
                <Text style={styles.labelText}>Căn &amp; gói mô phỏng</Text>
              </View>
              {items.map((item) => {
                const cf = cashflowBySlug[item.slug];
                return (
                  <View key={item.slug} style={styles.itemCol}>
                    {!item.activeUnitBreakdown ? (
                      <Text style={styles.mutedText}>
                        {`Không có loại căn ${unitCategoryLabel}`}
                      </Text>
                    ) : (
                      <>
                        <Text style={styles.cellStrong}>
                          {cf?.unit?.label || `Căn mẫu ${unitCategoryLabel}`}
                        </Text>
                        {cf?.schemeName ? (
                          <Text style={styles.mutedText}>{cf.schemeName}</Text>
                        ) : null}
                        {cf?.policyLabel ? (
                          <Text style={styles.mutedText}>{cf.policyLabel}</Text>
                        ) : null}
                        {cf?.unavailableReason ? (
                          <Text style={styles.mutedText}>
                            {cf.unavailableReason}
                          </Text>
                        ) : null}
                      </>
                    )}
                  </View>
                );
              })}
            </View>

            <View style={styles.row} wrap={false}>
              <View style={styles.labelCol}>
                <Text style={styles.labelText}>Giá thực trả (+ KPBT)</Text>
              </View>
              {items.map((item) => {
                const cf = cashflowBySlug[item.slug];
                const isBest =
                  item.slug === cashflowWinners?.bestEffectivePriceSlug;
                return (
                  <View key={item.slug} style={styles.itemCol}>
                    {!item.activeUnitBreakdown ? (
                      <Text style={styles.mutedText}>
                        {`Không có loại căn ${unitCategoryLabel}`}
                      </Text>
                    ) : !cf ||
                      cf.unavailableReason ||
                      cf.totalPayableWithKpbt === null ? (
                      <Text style={styles.mutedText}>
                        {cf?.unavailableReason || "Chưa đủ dữ liệu"}
                      </Text>
                    ) : (
                      <>
                        <Text style={styles.cellMono}>
                          {formatCashflowBillion(cf.totalPayableWithKpbt)}
                        </Text>
                        {cf.listedPriceWithVat !== null ? (
                          <Text style={styles.mutedText}>
                            {`Niêm yết ${formatCashflowBillion(cf.listedPriceWithVat)}${
                              cf.discountPercentLabel
                                ? ` · ${cf.discountPercentLabel}`
                                : ""
                            }`}
                          </Text>
                        ) : null}
                        {isBest ? <SafeBadge label="Thực trả thấp nhất" /> : null}
                      </>
                    )}
                  </View>
                );
              })}
            </View>

            <View style={[styles.row, styles.rowAlt]} wrap={false}>
              <View style={styles.labelCol}>
                <Text style={styles.labelText}>
                  {paymentMode === "early_payment"
                    ? "Vốn TTS cần sẵn (≤ 60 ngày)"
                    : "Vốn tự có đến ký HĐMB"}
                </Text>
              </View>
              {items.map((item) => {
                const cf = cashflowBySlug[item.slug];
                const isBestEquity =
                  paymentMode !== "early_payment" &&
                  item.slug === cashflowWinners?.bestEquitySlug;
                return (
                  <View key={item.slug} style={styles.itemCol}>
                    {!item.activeUnitBreakdown ? (
                      <Text style={styles.mutedText}>
                        {`Không có loại căn ${unitCategoryLabel}`}
                      </Text>
                    ) : !cf ||
                      cf.unavailableReason ||
                      cf.primaryEquityRequired === null ? (
                      <Text style={styles.mutedText}>
                        {cf?.unavailableReason || "Chưa đủ dữ liệu"}
                      </Text>
                    ) : (
                      <>
                        <Text style={styles.cellMono}>
                          {formatCashflowBillion(cf.primaryEquityRequired)}
                        </Text>
                        {cf.equityNote ? (
                          <Text style={styles.mutedText}>{cf.equityNote}</Text>
                        ) : null}
                        {paymentMode === "htls_loan" &&
                        cf.htlsMonths !== null &&
                        cf.htlsLtvPercent !== null ? (
                          <Text style={styles.mutedText}>
                            {`Vay ${formatCashflowPercent(cf.htlsLtvPercent)}% · HTLS ${formatCashflowPercent(cf.htlsRate ?? 0)}% (${cf.htlsMonths} tháng)`}
                          </Text>
                        ) : null}
                        {isBestEquity ? (
                          <SafeBadge label="Vốn ký HĐMB thấp nhất" />
                        ) : null}
                      </>
                    )}
                  </View>
                );
              })}
            </View>

            {paymentMode === "htls_loan" ? (
              <View style={styles.row} wrap={false}>
                <View style={styles.labelCol}>
                  <Text style={styles.labelText}>Áp lực trả góp / tháng</Text>
                </View>
                {items.map((item) => {
                  const cf = cashflowBySlug[item.slug];
                  const isBestMonthly =
                    item.slug === cashflowWinners?.bestMonthlyPaymentSlug;
                  return (
                    <View key={item.slug} style={styles.itemCol}>
                      {!item.activeUnitBreakdown ? (
                        <Text style={styles.mutedText}>
                          {`Không có loại căn ${unitCategoryLabel}`}
                        </Text>
                      ) : !cf ||
                        cf.unavailableReason ||
                        cf.postGraceMonthlyPayment === null ? (
                        <Text style={styles.mutedText}>
                          {cf?.unavailableReason || "Chưa có dữ liệu vay"}
                        </Text>
                      ) : (
                        <>
                          <Text style={styles.cellMono}>
                            {formatCashflowMonthlyMillions(
                              cf.postGraceMonthlyPayment,
                            )}
                          </Text>
                          {cf.stressPlus2MonthlyPayment !== null ? (
                            <Text style={styles.mutedText}>
                              {`Stress-test (+2%): ${formatCashflowMonthlyMillions(cf.stressPlus2MonthlyPayment)}`}
                            </Text>
                          ) : null}
                          {cf.estimatedRentMonthly !== null &&
                          cf.netMonthlyRent !== null &&
                          cf.netMonthlyCashflowBase !== null ? (
                            <Text style={styles.mutedText}>
                              {`Thuê ròng ${formatCashflowMonthlyMillions(cf.netMonthlyRent, true)} (−10% VH) · ${
                                cf.netMonthlyCashflowBase < 0
                                  ? `Bù ${formatCashflowMonthlyMillions(Math.abs(cf.netMonthlyCashflowBase), true)}`
                                  : `Dư ${formatCashflowMonthlyMillions(cf.netMonthlyCashflowBase, true)}`
                              }`}
                            </Text>
                          ) : null}
                          {isBestMonthly ? (
                            <SafeBadge label="Trả góp nhẹ nhất" />
                          ) : null}
                        </>
                      )}
                    </View>
                  );
                })}
              </View>
            ) : null}
          </>
        ) : null}

        <View
          style={startRestWithAlt ? [styles.row, styles.rowAlt] : styles.row}
          wrap={false}
        >
          <View style={styles.labelCol}>
            <Text style={styles.labelText}>Khoảng giá &amp; Cập nhật</Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              <Text style={styles.cellMono}>
                {item.priceRange || "Chưa đủ dữ liệu"}
              </Text>
              <Text style={styles.mutedText}>
                {`Cập nhật: ${formatViDate(item.priceAsOf)}`}
              </Text>
            </View>
          ))}
        </View>

        <View
          style={startRestWithAlt ? styles.row : [styles.row, styles.rowAlt]}
          wrap={false}
        >
          <View style={styles.labelCol}>
            <Text style={styles.labelText}>Đơn giá tham chiếu</Text>
          </View>
          {items.map((item) => {
            const isBestPrice = item.slug === benchmark.bestPriceSlug;
            const deltaPct =
              item.referencePricePerSqm &&
              benchmark.averagePricePerSqm &&
              (!unitCategoryLabel || benchmark.itemsWithPriceCount >= 2)
                ? Math.round(
                    ((item.referencePricePerSqm - benchmark.averagePricePerSqm) /
                      benchmark.averagePricePerSqm) *
                      100,
                  )
                : null;
            return (
              <View key={item.slug} style={styles.itemCol}>
                {item.referencePricePerSqm ? (
                  <>
                    <Text style={styles.cellMono}>
                      {`${formatMillionPerSqm(item.referencePricePerSqm)}${
                        deltaPct !== null
                          ? ` (${deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`} vs TB)`
                          : ""
                      }`}
                    </Text>
                    {isBestPrice ? <SafeBadge label="Mềm nhất nhóm" /> : null}
                    {item.pricePerSqmRange &&
                    item.pricePerSqmRange.min !== item.pricePerSqmRange.max ? (
                      <Text style={styles.mutedText}>
                        {`Biên độ: ${formatMillionPerSqm(item.pricePerSqmRange.min)} – ${formatMillionPerSqm(item.pricePerSqmRange.max)}`}
                      </Text>
                    ) : null}
                  </>
                ) : (
                  <Text style={styles.mutedText}>
                    {unitCategoryLabel && !item.activeUnitBreakdown
                      ? `Không có loại căn ${unitCategoryLabel}`
                      : "Chưa gán đơn giá theo căn"}
                  </Text>
                )}
              </View>
            );
          })}
        </View>

        <View
          style={startRestWithAlt ? [styles.row, styles.rowAlt] : styles.row}
          wrap={false}
        >
          <View style={styles.labelCol}>
            <Text style={styles.labelText}>Chính sách bán hàng</Text>
          </View>
          {items.map((item) => {
            const summary = item.salesPolicySummary;
            const isBestPolicy =
              item.slug === benchmark.bestDiscountSlug ||
              item.slug === benchmark.bestHtlsSlug;
            return (
              <View key={item.slug} style={styles.itemCol}>
                {summary && summary.highlights.length > 0 ? (
                  <>
                    {summary.highlights.slice(0, 3).map((bullet) => (
                      <Text key={bullet} style={styles.bulletText}>
                        {`• ${bullet}`}
                      </Text>
                    ))}
                    {isBestPolicy ? <SafeBadge label="Ưu đãi nổi bật" /> : null}
                    {summary.source === "ACTIVE_POLICY" &&
                    summary.versionLabel ? (
                      <Text style={styles.mutedText}>
                        {`CSBH: ${summary.versionLabel}`}
                      </Text>
                    ) : null}
                  </>
                ) : (
                  <Text style={styles.mutedText}>Chưa cập nhật CSBH</Text>
                )}
              </View>
            );
          })}
        </View>

        <View
          style={startRestWithAlt ? styles.row : [styles.row, styles.rowAlt]}
          wrap={false}
        >
          <View style={styles.labelCol}>
            <Text style={styles.labelText}>Lợi suất cho thuê</Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              <Text style={item.expectedYield ? styles.cellMono : styles.cellText}>
                {item.expectedYield || "Chưa công bố"}
              </Text>
              {item.yieldAssumptions ? (
                <Text style={styles.mutedText}>{item.yieldAssumptions}</Text>
              ) : null}
            </View>
          ))}
        </View>

        <View
          style={startRestWithAlt ? [styles.row, styles.rowAlt] : styles.row}
          wrap={false}
        >
          <View style={styles.labelCol}>
            <Text style={styles.labelText}>Tiến độ &amp; Bàn giao</Text>
          </View>
          {items.map((item) => {
            const statusLabel = getSalesStatusLabel(item.salesStatus);
            const distinctHandover =
              item.handoverLabel && item.handoverLabel !== statusLabel
                ? item.handoverLabel
                : null;
            return (
              <View key={item.slug} style={styles.itemCol}>
                <Text style={styles.cellStrong}>{statusLabel}</Text>
                {distinctHandover ? (
                  <Text style={styles.mutedText}>{distinctHandover}</Text>
                ) : null}
              </View>
            );
          })}
        </View>

        <View
          style={startRestWithAlt ? styles.row : [styles.row, styles.rowAlt]}
          wrap={false}
        >
          <View style={styles.labelCol}>
            <Text style={styles.labelText}>Pháp lý 6 mốc &amp; Kiểm chứng</Text>
          </View>
          {items.map((item) => {
            const isBestLegal = item.slug === benchmark.bestLegalSlug;
            return (
              <View key={item.slug} style={styles.itemCol}>
                {item.legalVerifiedCount !== null &&
                item.legalApplicableCount !== null ? (
                  <>
                    <Text style={styles.cellMono}>
                      {`${item.legalVerifiedCount}/${item.legalApplicableCount} mốc đã xác minh`}
                    </Text>
                    {isBestLegal ? (
                      <SafeBadge label="Xác minh cao nhất" />
                    ) : null}
                  </>
                ) : (
                  <Text style={styles.cellText}>Đang chuẩn hóa 6 mốc</Text>
                )}
                <Text style={styles.mutedText}>
                  {item.legalStatus || "Chưa xác minh"}
                </Text>
                <Text style={styles.mutedText}>
                  {`Kiểm tra: ${formatViDate(item.legalCheckedAt)}`}
                </Text>
              </View>
            );
          })}
        </View>

        <View
          style={startRestWithAlt ? [styles.row, styles.rowAlt] : styles.row}
          wrap={false}
        >
          <View style={styles.labelCol}>
            <Text style={styles.labelText}>Vị trí &amp; Quy mô</Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              <Text style={styles.cellStrong}>
                {item.location || "Hà Nội"}
              </Text>
              {item.towerCount > 0 ? (
                <Text style={styles.mutedText}>
                  {`${item.zoneCount} phân khu · ${item.towerCount} tòa/tiểu khu${
                    item.floorsSummary ? ` · ${item.floorsSummary}` : ""
                  }`}
                </Text>
              ) : (
                <Text style={styles.mutedText}>Chưa có dữ liệu mặt bằng</Text>
              )}
            </View>
          ))}
        </View>

        <View
          style={startRestWithAlt ? styles.row : [styles.row, styles.rowAlt]}
          wrap={false}
        >
          <View style={styles.labelCol}>
            <Text style={styles.labelText}>
              Mật độ, Thang máy &amp; Diện tích
            </Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              <Text
                style={item.areaRangeLabel ? styles.cellMono : styles.cellText}
              >
                {item.areaRangeLabel || "Chưa cập nhật diện tích"}
              </Text>
              {item.unitDensitySummary ? (
                <Text style={styles.mutedText}>{item.unitDensitySummary}</Text>
              ) : null}
              {item.elevatorSummary ? (
                <Text style={styles.mutedText}>{item.elevatorSummary}</Text>
              ) : null}
              {!item.unitDensitySummary && !item.elevatorSummary ? (
                <Text style={styles.mutedText}>Chưa công bố mật độ</Text>
              ) : null}
            </View>
          ))}
        </View>

        <View
          style={startRestWithAlt ? [styles.row, styles.rowAlt] : styles.row}
          wrap={false}
        >
          <View style={styles.labelCol}>
            <Text style={styles.labelSafe}>Ưu điểm nổi bật</Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              {item.pros.length > 0 ? (
                item.pros.slice(0, 3).map((pro) => (
                  <Text key={pro} style={styles.bulletText}>
                    {`• ${pro}`}
                  </Text>
                ))
              ) : (
                <Text style={styles.mutedText}>Chưa có dữ liệu</Text>
              )}
            </View>
          ))}
        </View>

        <View
          style={startRestWithAlt ? styles.row : [styles.row, styles.rowAlt]}
          wrap={false}
        >
          <View style={styles.labelCol}>
            <Text style={styles.labelWarn}>Lưu ý rủi ro</Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              {item.cons.length > 0 ? (
                item.cons.slice(0, 3).map((con) => (
                  <Text key={con} style={styles.bulletText}>
                    {`• ${con}`}
                  </Text>
                ))
              ) : (
                <Text style={styles.mutedText}>Chưa có dữ liệu</Text>
              )}
            </View>
          ))}
        </View>

        <View style={[styles.row, styles.rowRisk]} wrap={false}>
          <View style={styles.labelCol}>
            <Text style={styles.labelRisk}>Không phù hợp nếu</Text>
          </View>
          {items.map((item) => (
            <View key={item.slug} style={styles.itemCol}>
              {item.notSuitableFor.length > 0 ? (
                item.notSuitableFor.slice(0, 3).map((note) => (
                  <Text key={note} style={styles.bulletRiskText}>
                    {`• ${note}`}
                  </Text>
                ))
              ) : (
                <Text style={styles.mutedText}>
                  Chưa bổ sung tiêu chí loại trừ
                </Text>
              )}
            </View>
          ))}
        </View>
      </View>
    </PdfDocumentShell>
  );
}
