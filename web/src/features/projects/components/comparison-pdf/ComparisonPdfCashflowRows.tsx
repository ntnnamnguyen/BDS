import { Text, View } from "@react-pdf/renderer";

import type { ProjectComparisonItem } from "@/features/projects/compare";
import {
  formatCashflowBillion,
  formatCashflowMonthlyMillions,
  formatCashflowPercent,
  type ComparePaymentMode,
  type ProjectComparisonCashflowResult,
  type ProjectComparisonCashflowWinners,
} from "@/features/projects/compare-cashflow";
import { comparisonPdfStyles as styles } from "@/features/projects/components/comparison-pdf/ComparisonPdfStyles";

export function ComparisonPdfSafeBadge({ label }: { label: string }) {
  return (
    <View style={styles.badgeSafeBox}>
      <Text style={styles.badgeSafeText}>{label}</Text>
    </View>
  );
}

interface ComparisonPdfUnitTotalRowProps {
  items: readonly ProjectComparisonItem[];
  unitCategoryLabel: string;
}

export function ComparisonPdfUnitTotalRow({
  items,
  unitCategoryLabel,
}: ComparisonPdfUnitTotalRowProps) {
  return (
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
  );
}

interface ComparisonPdfCashflowRowsProps {
  items: readonly ProjectComparisonItem[];
  unitCategoryLabel: string;
  paymentMode: ComparePaymentMode;
  cashflowBySlug: Readonly<Record<string, ProjectComparisonCashflowResult>>;
  cashflowWinners?: ProjectComparisonCashflowWinners;
}

export function ComparisonPdfCashflowRows({
  items,
  unitCategoryLabel,
  paymentMode,
  cashflowBySlug,
  cashflowWinners,
}: ComparisonPdfCashflowRowsProps) {
  return (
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
                    <Text style={styles.mutedText}>{cf.unavailableReason}</Text>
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
          const isBest = item.slug === cashflowWinners?.bestEffectivePriceSlug;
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
                  {isBest ? (
                    <ComparisonPdfSafeBadge label="Thực trả thấp nhất" />
                  ) : null}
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
                    <ComparisonPdfSafeBadge label="Vốn ký HĐMB thấp nhất" />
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
                      <ComparisonPdfSafeBadge label="Trả góp nhẹ nhất" />
                    ) : null}
                  </>
                )}
              </View>
            );
          })}
        </View>
      ) : null}
    </>
  );
}
