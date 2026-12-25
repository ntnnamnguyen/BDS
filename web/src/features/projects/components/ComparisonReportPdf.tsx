import type { ReactNode } from "react";
import { Text, View } from "@react-pdf/renderer";

import { formatVND } from "@/features/investment/calculator";
import type {
  ProjectComparisonBenchmark,
  ProjectComparisonItem,
} from "@/features/projects/compare";
import {
  COMPARE_PAYMENT_MODE_LABELS,
  type ComparePaymentMode,
  type ProjectComparisonCashflowResult,
  type ProjectComparisonCashflowWinners,
} from "@/features/projects/compare-cashflow";
import {
  ComparisonPdfCashflowRows,
  ComparisonPdfSafeBadge as SafeBadge,
  ComparisonPdfUnitTotalRow,
} from "@/features/projects/components/comparison-pdf/ComparisonPdfCashflowRows";
import { comparisonPdfStyles as styles } from "@/features/projects/components/comparison-pdf/ComparisonPdfStyles";
import { getSalesStatusLabel } from "@/features/projects/schemas";
import { EXPORT_BRAND } from "@/lib/export/brand-contract";
import { formatMillionPerSqm, formatViDate } from "@/lib/format";
import { PdfDocumentShell } from "@/lib/pdf/PdfDocumentShell";

interface ComparisonReportPdfProps {
  items: readonly ProjectComparisonItem[];
  benchmark: ProjectComparisonBenchmark;
  unitCategoryLabel?: string | null;
  paymentMode?: ComparePaymentMode;
  cashflowBySlug?: Readonly<Record<string, ProjectComparisonCashflowResult>>;
  cashflowWinners?: ProjectComparisonCashflowWinners;
}

type Highlight = ProjectComparisonBenchmark["highlights"][number];
type PdfRowStyle =
  | typeof styles.row
  | [typeof styles.row, typeof styles.rowAlt]
  | [typeof styles.row, typeof styles.rowRisk];
type PdfLabelStyle =
  | typeof styles.labelText
  | typeof styles.labelSafe
  | typeof styles.labelWarn
  | typeof styles.labelRisk;
type PdfBulletStyle = typeof styles.bulletText | typeof styles.bulletRiskText;

function HighlightCard({ highlight }: { highlight: Highlight }) {
  return (
    <View style={styles.highlightCard}>
      <Text style={styles.highlightLabel}>{highlight.label}</Text>
      <View style={styles.highlightBottom}>
        <Text style={styles.highlightName}>{highlight.projectName}</Text>
        <Text style={styles.highlightMetric}>{highlight.metric}</Text>
      </View>
    </View>
  );
}

function PdfMatrixRow({
  label,
  labelStyle = styles.labelText,
  rowStyle,
  items,
  renderCell,
}: {
  label: string;
  labelStyle?: PdfLabelStyle;
  rowStyle: PdfRowStyle;
  items: readonly ProjectComparisonItem[];
  renderCell: (item: ProjectComparisonItem) => ReactNode;
}) {
  return (
    <View style={rowStyle} wrap={false}>
      <View style={styles.labelCol}>
        <Text style={labelStyle}>{label}</Text>
      </View>
      {items.map((item) => (
        <View key={item.slug} style={styles.itemCol}>
          {renderCell(item)}
        </View>
      ))}
    </View>
  );
}

function renderBulletList(
  lines: readonly string[],
  bulletStyle: PdfBulletStyle,
  emptyText: string,
) {
  if (lines.length === 0) return <Text style={styles.mutedText}>{emptyText}</Text>;
  return lines.slice(0, 3).map((line) => (
    <Text key={line} style={bulletStyle}>{`• ${line}`}</Text>
  ));
}

function getPriceDeltaPct(
  item: ProjectComparisonItem,
  benchmark: ProjectComparisonBenchmark,
  unitCategoryLabel: string | null,
): number | null {
  if (!item.referencePricePerSqm || !benchmark.averagePricePerSqm) return null;
  if (unitCategoryLabel && benchmark.itemsWithPriceCount < 2) return null;
  return Math.round(
    ((item.referencePricePerSqm - benchmark.averagePricePerSqm) /
      benchmark.averagePricePerSqm) *
      100,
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
    Boolean(unitCategoryLabel) && paymentMode !== "none" && Boolean(cashflowBySlug);
  const startRestWithAlt =
    Boolean(unitCategoryLabel) && !(isCashflowActive && paymentMode !== "htls_loan");
  const altRow: PdfRowStyle = startRestWithAlt ? [styles.row, styles.rowAlt] : styles.row;
  const stdRow: PdfRowStyle = startRestWithAlt ? styles.row : [styles.row, styles.rowAlt];
  const payModeLabel = isCashflowActive ? COMPARE_PAYMENT_MODE_LABELS[paymentMode] : null;
  const showBenchmarkBox =
    benchmark.averagePricePerSqm !== null &&
    (!unitCategoryLabel || benchmark.itemsWithPriceCount >= 2);
  const titleText = `So sánh ${items.length} dự án lựa chọn${
    unitCategoryLabel
      ? ` · Phân khúc ${unitCategoryLabel}${payModeLabel ? ` · ${payModeLabel}` : ""}`
      : ""
  }`;
  const isCompactSummaryPair = showBenchmarkBox && benchmark.highlights.length === 1;
  const singleHighlight = isCompactSummaryPair ? benchmark.highlights[0] : null;
  const avgPriceText =
    benchmark.averagePricePerSqm !== null
      ? `${formatVND(benchmark.averagePricePerSqm)}/m²`
      : "";
  const segLabel = unitCategoryLabel ? ` (${unitCategoryLabel})` : "";
  const disclaimer = isCashflowActive
    ? "Số liệu dòng tiền mô phỏng tham khảo theo căn mẫu và CSBH đang chọn; không thay thế Phiếu tính giá chính thức (/q/[code]) hoặc tư vấn pháp lý/tài chính."
    : "Tài liệu tổng hợp phục vụ đối chiếu cá nhân; không thay thế tư vấn pháp lý hoặc tài chính chính thức.";

  return (
    <PdfDocumentShell
      title={`Bảng So Sánh Dự Án BĐS — ${EXPORT_BRAND.name}`}
      docTypeLabel="Bảng So Sánh Dự Án · Bản in Light Mode chuẩn"
      orientation="landscape"
      generatedAt={`Ngày xuất: ${generatedAt}`}
      disclaimer={disclaimer}
    >
      <View style={styles.content}>
        <Text style={styles.title}>{titleText}</Text>

        {isCompactSummaryPair && singleHighlight ? (
          <View style={styles.summaryPairRow} wrap={false}>
            <View style={[styles.benchmarkBox, styles.benchmarkBoxFlex]}>
              <Text style={styles.benchmarkText}>
                {`Đơn giá TB nhóm${segLabel} (${benchmark.itemsWithPriceCount}/${items.length} dự án): `}
                <Text style={styles.benchmarkValue}>{avgPriceText}</Text>
              </Text>
            </View>
            <HighlightCard highlight={singleHighlight} />
          </View>
        ) : (
          <>
            {showBenchmarkBox ? (
              <View style={styles.benchmarkBox} wrap={false}>
                <Text style={styles.benchmarkText}>
                  {`Đơn giá tham chiếu trung bình nhóm${segLabel} (${benchmark.itemsWithPriceCount}/${items.length} dự án): `}
                  <Text style={styles.benchmarkValue}>{avgPriceText}</Text>
                </Text>
              </View>
            ) : null}
            {benchmark.highlights.length > 0 ? (
              <View style={styles.highlightsRow} wrap={false}>
                {benchmark.highlights.map((h) => (
                  <HighlightCard key={h.key} highlight={h} />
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
          <ComparisonPdfUnitTotalRow items={items} unitCategoryLabel={unitCategoryLabel} />
        ) : null}
        {isCashflowActive && cashflowBySlug && unitCategoryLabel ? (
          <ComparisonPdfCashflowRows
            items={items}
            unitCategoryLabel={unitCategoryLabel}
            paymentMode={paymentMode}
            cashflowBySlug={cashflowBySlug}
            cashflowWinners={cashflowWinners}
          />
        ) : null}

        <PdfMatrixRow
          label="Khoảng giá & Cập nhật"
          rowStyle={altRow}
          items={items}
          renderCell={(item) => (
            <>
              <Text style={styles.cellMono}>{item.priceRange || "Chưa đủ dữ liệu"}</Text>
              <Text style={styles.mutedText}>{`Cập nhật: ${formatViDate(item.priceAsOf)}`}</Text>
            </>
          )}
        />

        <PdfMatrixRow
          label="Đơn giá tham chiếu"
          rowStyle={stdRow}
          items={items}
          renderCell={(item) => {
            if (!item.referencePricePerSqm) {
              return (
                <Text style={styles.mutedText}>
                  {unitCategoryLabel && !item.activeUnitBreakdown
                    ? `Không có loại căn ${unitCategoryLabel}`
                    : "Chưa gán đơn giá theo căn"}
                </Text>
              );
            }
            const deltaPct = getPriceDeltaPct(item, benchmark, unitCategoryLabel);
            const deltaLabel =
              deltaPct !== null ? ` (${deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`} vs TB)` : "";
            return (
              <>
                <Text style={styles.cellMono}>
                  {`${formatMillionPerSqm(item.referencePricePerSqm)}${deltaLabel}`}
                </Text>
                {item.slug === benchmark.bestPriceSlug ? <SafeBadge label="Mềm nhất nhóm" /> : null}
                {item.pricePerSqmRange && item.pricePerSqmRange.min !== item.pricePerSqmRange.max ? (
                  <Text style={styles.mutedText}>
                    {`Biên độ: ${formatMillionPerSqm(item.pricePerSqmRange.min)} – ${formatMillionPerSqm(item.pricePerSqmRange.max)}`}
                  </Text>
                ) : null}
              </>
            );
          }}
        />

        <PdfMatrixRow
          label="Chính sách bán hàng"
          rowStyle={altRow}
          items={items}
          renderCell={(item) => {
            const summary = item.salesPolicySummary;
            if (!summary || summary.highlights.length === 0) {
              return <Text style={styles.mutedText}>Chưa cập nhật CSBH</Text>;
            }
            const isBest =
              item.slug === benchmark.bestDiscountSlug || item.slug === benchmark.bestHtlsSlug;
            return (
              <>
                {renderBulletList(summary.highlights, styles.bulletText, "")}
                {isBest ? <SafeBadge label="Ưu đãi nổi bật" /> : null}
                {summary.source === "ACTIVE_POLICY" && summary.versionLabel ? (
                  <Text style={styles.mutedText}>{`CSBH: ${summary.versionLabel}`}</Text>
                ) : null}
              </>
            );
          }}
        />

        <PdfMatrixRow
          label="Lợi suất cho thuê"
          rowStyle={stdRow}
          items={items}
          renderCell={(item) => (
            <>
              <Text style={item.expectedYield ? styles.cellMono : styles.cellText}>
                {item.expectedYield || "Chưa công bố"}
              </Text>
              {item.yieldAssumptions ? <Text style={styles.mutedText}>{item.yieldAssumptions}</Text> : null}
            </>
          )}
        />

        <PdfMatrixRow
          label="Tiến độ & Bàn giao"
          rowStyle={altRow}
          items={items}
          renderCell={(item) => {
            const statusLabel = getSalesStatusLabel(item.salesStatus);
            return (
              <>
                <Text style={styles.cellStrong}>{statusLabel}</Text>
                {item.handoverLabel && item.handoverLabel !== statusLabel ? (
                  <Text style={styles.mutedText}>{item.handoverLabel}</Text>
                ) : null}
              </>
            );
          }}
        />

        <PdfMatrixRow
          label="Pháp lý 6 mốc & Kiểm chứng"
          rowStyle={stdRow}
          items={items}
          renderCell={(item) => (
            <>
              {item.legalVerifiedCount !== null && item.legalApplicableCount !== null ? (
                <>
                  <Text style={styles.cellMono}>
                    {`${item.legalVerifiedCount}/${item.legalApplicableCount} mốc đã xác minh`}
                  </Text>
                  {item.slug === benchmark.bestLegalSlug ? <SafeBadge label="Xác minh cao nhất" /> : null}
                </>
              ) : (
                <Text style={styles.cellText}>Đang chuẩn hóa 6 mốc</Text>
              )}
              <Text style={styles.mutedText}>{item.legalStatus || "Chưa xác minh"}</Text>
              <Text style={styles.mutedText}>{`Kiểm tra: ${formatViDate(item.legalCheckedAt)}`}</Text>
            </>
          )}
        />

        <PdfMatrixRow
          label="Vị trí & Quy mô"
          rowStyle={altRow}
          items={items}
          renderCell={(item) => (
            <>
              <Text style={styles.cellStrong}>{item.location || "Hà Nội"}</Text>
              <Text style={styles.mutedText}>
                {item.towerCount > 0
                  ? `${item.zoneCount} phân khu · ${item.towerCount} tòa/tiểu khu${item.floorsSummary ? ` · ${item.floorsSummary}` : ""}`
                  : "Chưa có dữ liệu mặt bằng"}
              </Text>
            </>
          )}
        />

        <PdfMatrixRow
          label="Mật độ, Thang máy & Diện tích"
          rowStyle={stdRow}
          items={items}
          renderCell={(item) => (
            <>
              <Text style={item.areaRangeLabel ? styles.cellMono : styles.cellText}>
                {item.areaRangeLabel || "Chưa cập nhật diện tích"}
              </Text>
              {item.unitDensitySummary ? <Text style={styles.mutedText}>{item.unitDensitySummary}</Text> : null}
              {item.elevatorSummary ? <Text style={styles.mutedText}>{item.elevatorSummary}</Text> : null}
              {!item.unitDensitySummary && !item.elevatorSummary ? (
                <Text style={styles.mutedText}>Chưa công bố mật độ</Text>
              ) : null}
            </>
          )}
        />

        <PdfMatrixRow
          label="Ưu điểm nổi bật"
          labelStyle={styles.labelSafe}
          rowStyle={altRow}
          items={items}
          renderCell={(item) => renderBulletList(item.pros, styles.bulletText, "Chưa có dữ liệu")}
        />

        <PdfMatrixRow
          label="Lưu ý rủi ro"
          labelStyle={styles.labelWarn}
          rowStyle={stdRow}
          items={items}
          renderCell={(item) => renderBulletList(item.cons, styles.bulletText, "Chưa có dữ liệu")}
        />

        <PdfMatrixRow
          label="Không phù hợp nếu"
          labelStyle={styles.labelRisk}
          rowStyle={[styles.row, styles.rowRisk]}
          items={items}
          renderCell={(item) =>
            renderBulletList(item.notSuitableFor, styles.bulletRiskText, "Chưa bổ sung tiêu chí loại trừ")
          }
        />
      </View>
    </PdfDocumentShell>
  );
}
