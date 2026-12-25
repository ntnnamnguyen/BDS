import type { LeadInterestPrimitive } from "@/features/leads/components/PrivateContactFormClient";
import {
  buildCompareProjectsHref,
  type CompareUnitCategory,
  type ProjectComparisonBenchmark,
  type ProjectComparisonHighlightItem,
  type ProjectComparisonItem,
} from "@/features/projects/compare";
import {
  buildCompareSummaryCashflowLine,
  COMPARE_PAYMENT_MODE_LABELS,
  formatCashflowBillion,
  formatCashflowMonthlyMillions,
  type ComparePaymentMode,
  type ProjectComparisonCashflowResult,
  type ProjectComparisonCashflowWinners,
} from "@/features/projects/compare-cashflow";
import { formatMillionPerSqm } from "@/features/projects/components/compare/ComparisonTablePrimitives";
import type { CompareSummaryCardPayload } from "@/lib/share/summary-card";

interface BuildActiveBenchmarkInput {
  baseBenchmark: ProjectComparisonBenchmark;
  activeItems: readonly ProjectComparisonItem[];
  activePaymentMode: ComparePaymentMode;
  cashflowBySlug: Readonly<Record<string, ProjectComparisonCashflowResult>>;
  cashflowWinners: ProjectComparisonCashflowWinners;
}

/** Replaces the "policy" highlight with the winning cashflow metric when a payment mode is active (capped at 3). */
export function buildActiveBenchmarkWithCashflow({
  baseBenchmark,
  activeItems,
  activePaymentMode,
  cashflowBySlug,
  cashflowWinners,
}: BuildActiveBenchmarkInput): ProjectComparisonBenchmark {
  if (activePaymentMode === "none") {
    return baseBenchmark;
  }

  const bySlug = new Map(activeItems.map((item) => [item.slug, item]));
  let cashflowHighlight: ProjectComparisonHighlightItem | null = null;

  if (
    activePaymentMode === "htls_loan" &&
    cashflowWinners.bestMonthlyPaymentSlug
  ) {
    const winner = bySlug.get(cashflowWinners.bestMonthlyPaymentSlug);
    const cf = winner ? cashflowBySlug[winner.slug] : undefined;
    if (
      winner &&
      cf?.postGraceMonthlyPayment !== null &&
      cf?.postGraceMonthlyPayment !== undefined
    ) {
      cashflowHighlight = {
        key: "policy",
        label: "Trả góp nhẹ nhất",
        projectSlug: winner.slug,
        projectName: winner.name,
        metric: formatCashflowMonthlyMillions(cf.postGraceMonthlyPayment, true),
      };
    }
  } else if (cashflowWinners.bestEffectivePriceSlug) {
    const winner = bySlug.get(cashflowWinners.bestEffectivePriceSlug);
    const cf = winner ? cashflowBySlug[winner.slug] : undefined;
    if (
      winner &&
      cf?.totalPayableWithKpbt !== null &&
      cf?.totalPayableWithKpbt !== undefined
    ) {
      cashflowHighlight = {
        key: "policy",
        label: "Thực trả thấp nhất",
        projectSlug: winner.slug,
        projectName: winner.name,
        metric: formatCashflowBillion(cf.totalPayableWithKpbt),
      };
    }
  } else if (
    activePaymentMode !== "early_payment" &&
    cashflowWinners.bestEquitySlug
  ) {
    const winner = bySlug.get(cashflowWinners.bestEquitySlug);
    const cf = winner ? cashflowBySlug[winner.slug] : undefined;
    if (
      winner &&
      cf?.primaryEquityRequired !== null &&
      cf?.primaryEquityRequired !== undefined
    ) {
      cashflowHighlight = {
        key: "policy",
        label: "Vốn ký HĐMB thấp nhất",
        projectSlug: winner.slug,
        projectName: winner.name,
        metric: formatCashflowBillion(cf.primaryEquityRequired),
      };
    }
  }

  if (!cashflowHighlight) {
    return baseBenchmark;
  }

  const otherHighlights = baseBenchmark.highlights.filter(
    (highlight) => highlight.key !== "policy",
  );
  return {
    ...baseBenchmark,
    highlights: [...otherHighlights, cashflowHighlight].slice(0, 3),
  };
}

interface BuildComparisonLeadContextInput {
  activeItems: readonly ProjectComparisonItem[];
  activeBenchmark: ProjectComparisonBenchmark;
  effectiveUnitCategory: CompareUnitCategory;
  activeUnitLabel: string | null;
  activePaymentMode: ComparePaymentMode;
  activePayLabel: string | null;
  cashflowBySlug: Readonly<Record<string, ProjectComparisonCashflowResult>>;
}

/** Builds structured lead interest metadata and readable scenario summary for advisor consultation. */
export function buildComparisonLeadContext({
  activeItems,
  activeBenchmark,
  effectiveUnitCategory,
  activeUnitLabel,
  activePaymentMode,
  activePayLabel,
  cashflowBySlug,
}: BuildComparisonLeadContextInput): {
  interestData: Record<string, LeadInterestPrimitive>;
  scenarioSummary: string;
} {
  const selectedUnitsSummary =
    activePaymentMode !== "none"
      ? activeItems
          .map((item) => {
            const unitLabel = cashflowBySlug[item.slug]?.unit?.label;
            return unitLabel ? `${item.name}: ${unitLabel}` : "";
          })
          .filter(Boolean)
          .join(" | ")
      : "";
  const selectedSchemesSummary =
    activePaymentMode !== "none"
      ? activeItems
          .map((item) => {
            const cf = cashflowBySlug[item.slug];
            return cf?.schemeName ? `${item.name}: ${cf.schemeName}` : "";
          })
          .filter(Boolean)
          .join(" | ")
      : "";
  const estimatedPrimaryEquitySummary =
    activePaymentMode !== "none"
      ? activeItems
          .map((item) => {
            const eq = cashflowBySlug[item.slug]?.primaryEquityRequired;
            return eq !== null && eq !== undefined
              ? `${item.name}: ${formatCashflowBillion(eq)}`
              : "";
          })
          .filter(Boolean)
          .join(" | ")
      : "";
  const estimatedMonthlyPaymentSummary =
    activePaymentMode === "htls_loan"
      ? activeItems
          .map((item) => {
            const mp = cashflowBySlug[item.slug]?.postGraceMonthlyPayment;
            return mp !== null && mp !== undefined
              ? `${item.name}: ${formatCashflowMonthlyMillions(mp, true)}`
              : "";
          })
          .filter(Boolean)
          .join(" | ")
      : "";

  const interestData: Record<string, LeadInterestPrimitive> = {
    kind: "project_comparison_scenario",
    comparedSlugs: activeItems.map((item) => item.slug).join(","),
    comparedProjects: activeItems.map((item) => item.name).join(" vs "),
    projectCount: activeItems.length,
    unitCategory: effectiveUnitCategory,
    paymentMode: activePaymentMode,
    ...(selectedUnitsSummary ? { selectedUnits: selectedUnitsSummary } : {}),
    ...(selectedSchemesSummary
      ? { selectedSchemes: selectedSchemesSummary }
      : {}),
    ...(estimatedPrimaryEquitySummary
      ? { estimatedPrimaryEquity: estimatedPrimaryEquitySummary }
      : {}),
    ...(estimatedMonthlyPaymentSummary
      ? { estimatedMonthlyPayment: estimatedMonthlyPaymentSummary }
      : {}),
    averagePricePerSqm:
      activeBenchmark.averagePricePerSqm &&
      activeBenchmark.itemsWithPriceCount >= 2
        ? Math.round(activeBenchmark.averagePricePerSqm)
        : null,
  };

  const scenarioSummary = `Đối chiếu ${activeItems.length} dự án${activeUnitLabel ? ` (phân khúc ${activeUnitLabel}${activePayLabel ? ` · ${activePayLabel}` : ""})` : ""}: ${activeItems.map((item) => item.name).join(" · ")}${selectedSchemesSummary ? ` · Gói: ${selectedSchemesSummary}` : ""}${estimatedPrimaryEquitySummary ? ` · Vốn: ${estimatedPrimaryEquitySummary}` : ""}${estimatedMonthlyPaymentSummary ? ` · Trả góp: ${estimatedMonthlyPaymentSummary}` : ""}${activeBenchmark.averagePricePerSqm && activeBenchmark.itemsWithPriceCount >= 2 ? ` · Đơn giá tham chiếu TB ${formatMillionPerSqm(activeBenchmark.averagePricePerSqm)}` : ""}`;

  return { interestData, scenarioSummary };
}

interface BuildComparisonShareConfigInput {
  activeItems: readonly ProjectComparisonItem[];
  effectiveUnitCategory: CompareUnitCategory;
  activeUnitLabel: string | null;
  activePaymentMode: ComparePaymentMode;
  unitOverrides: Readonly<Record<string, string>>;
  schemeOverrides: Readonly<Record<string, string>>;
}

/** Builds the canonical share button configuration for the current comparison scenario. */
export function buildComparisonShareConfig({
  activeItems,
  effectiveUnitCategory,
  activeUnitLabel,
  activePaymentMode,
  unitOverrides,
  schemeOverrides,
}: BuildComparisonShareConfigInput) {
  const activePayLabel =
    activePaymentMode !== "none"
      ? COMPARE_PAYMENT_MODE_LABELS[activePaymentMode]
      : null;
  const comparePath = buildCompareProjectsHref(
    activeItems.map((item) => item.slug),
    effectiveUnitCategory,
    activePaymentMode,
    unitOverrides,
    schemeOverrides,
  );
  const shareTitle = `So sánh dự án: ${activeItems.map((item) => item.name).join(" vs ")}${activeUnitLabel ? ` (${activeUnitLabel}${activePayLabel ? ` · ${activePayLabel}` : ""})` : ""}`;

  return {
    activePayLabel,
    shareConfig: {
      label: "Chia sẻ",
      title: shareTitle,
      path: comparePath,
      buildSummaryText: (absoluteUrl: string) =>
        `[Hồ Sơ Chung Cư] ${shareTitle}\n${absoluteUrl}`,
      copyLinkToast: "Đã sao chép liên kết so sánh dự án.",
      copySummaryToast: "Đã sao chép tóm tắt so sánh kèm liên kết.",
    },
  };
}

interface BuildCompareSummaryCardPayloadInput {
  activeItems: readonly ProjectComparisonItem[];
  activeUnitLabel: string | null;
  activePaymentMode: ComparePaymentMode;
  activePayLabel: string | null;
  cashflowBySlug: Readonly<Record<string, ProjectComparisonCashflowResult>>;
}

/** Builds the PNG summary card payload for up to 3 compared projects. */
export function buildCompareSummaryCardPayload({
  activeItems,
  activeUnitLabel,
  activePaymentMode,
  activePayLabel,
  cashflowBySlug,
}: BuildCompareSummaryCardPayloadInput): CompareSummaryCardPayload {
  return {
    kind: "compare",
    title: `So sánh ${activeItems.map((item) => item.name).join(" vs. ")}${activeUnitLabel ? ` · ${activeUnitLabel}` : ""}${activePayLabel ? ` · ${activePayLabel}` : ""}`,
    subtitle: activeUnitLabel
      ? activePayLabel
        ? `Đối chiếu ${activeUnitLabel} (${activePayLabel}): giá thực trả, vốn cần chuẩn bị, pháp lý gốc và điểm lưu ý`
        : `Đối chiếu phân khúc ${activeUnitLabel}: tổng tiền dự kiến, pháp lý gốc và điểm cần lưu ý`
      : "Đối chiếu nhanh giá thực tế, hồ sơ pháp lý gốc và điểm cần lưu ý của từng dự án",
    badge: activeUnitLabel
      ? activePayLabel
        ? `${activeItems.length} dự án · ${activePayLabel}`
        : `So sánh ${activeItems.length} dự án · ${activeUnitLabel}`
      : `So sánh ${activeItems.length} dự án`,
    projects: activeItems.slice(0, 3).map((item) => {
      const cashflowLabel = buildCompareSummaryCashflowLine(
        cashflowBySlug[item.slug],
        activePaymentMode,
      );
      return {
        name: item.name,
        priceLabel: activeUnitLabel
          ? item.activeUnitBreakdown?.totalPriceLabel ||
            (item.referencePricePerSqm
              ? `~${formatMillionPerSqm(item.referencePricePerSqm)}`
              : `Không có ${activeUnitLabel}`)
          : item.priceRange?.trim() ||
            (item.referencePricePerSqm
              ? `~${formatMillionPerSqm(item.referencePricePerSqm)}`
              : "Đang cập nhật"),
        legalLabel:
          item.legalVerifiedCount !== null && item.legalApplicableCount !== null
            ? `${item.legalVerifiedCount}/${item.legalApplicableCount} mốc pháp lý đã xác minh`
            : item.legalStatus?.trim() || "Chưa cập nhật hồ sơ",
        ...(cashflowLabel ? { cashflowLabel } : {}),
        cautionLabel:
          item.cons[0] ||
          item.notSuitableFor[0] ||
          "Cần đối chiếu hồ sơ pháp lý gốc và bảng phí vận hành thực tế trước khi đặt cọc.",
      };
    }),
    warning:
      "Mức giá và trạng thái pháp lý có thể thay đổi theo từng đợt mở bán. Hãy kiểm tra văn bản gốc và dòng tiền trước khi xuống tiền.",
  };
}
