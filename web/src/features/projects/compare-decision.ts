import type {
  ProjectComparisonBenchmark,
  ProjectComparisonItem,
} from "@/features/projects/compare";
import {
  formatCashflowBillion,
  formatCashflowMonthlyMillions,
  type CompareBudgetAssessment,
  type CompareBudgetFitStatus,
  type CompareBudgetInput,
  type ComparePaymentMode,
  type ProjectComparisonCashflowResult,
  type ProjectComparisonCashflowWinners,
} from "@/features/projects/compare-cashflow";

export type {
  CompareBudgetAssessment,
  CompareBudgetFitStatus,
  CompareBudgetInput,
};

export interface QuickDecisionTakeaway {
  key: string;
  label: string;
  projectName: string;
  detail: string;
}

function formatDecimalVi(value: number, maxDecimals: number): string {
  const factor = Math.pow(10, maxDecimals);
  const rounded = Math.round(value * factor) / factor;
  return rounded
    .toFixed(maxDecimals)
    .replace(/\.?0+$/, "")
    .replace(".", ",");
}

function formatShortfallBillions(amount: number): string {
  const abs = Math.abs(amount);
  const billions = Math.max(abs / 1_000_000_000, 0.01);
  return formatDecimalVi(billions, 2);
}

function formatOverageMillions(amount: number): string {
  const abs = Math.abs(amount);
  const millions = abs / 1_000_000;
  if (millions >= 10) {
    return String(Math.round(millions));
  }
  return formatDecimalVi(Math.max(millions, 0.1), 1);
}

function formatAreaCompact(areaSqm: number): string {
  return Number.isInteger(areaSqm)
    ? String(areaSqm)
    : formatDecimalVi(areaSqm, 1);
}

function isPositiveFinite(value: number | null | undefined): value is number {
  return typeof value === "number" && Number.isFinite(value) && value > 0;
}

function createUnassessed(): CompareBudgetAssessment {
  return {
    status: "unassessed",
    equityGap: null,
    monthlyGap: null,
    summaryLabel: "",
  };
}

export function evaluateCompareBudgetFit(
  cashflow: ProjectComparisonCashflowResult | null | undefined,
  budget: CompareBudgetInput,
  paymentMode: ComparePaymentMode,
): CompareBudgetAssessment {
  const maxEquity = isPositiveFinite(budget.maxEquityUntilContract)
    ? budget.maxEquityUntilContract
    : null;
  const maxMonthly = isPositiveFinite(budget.maxMonthlyPayment)
    ? budget.maxMonthlyPayment
    : null;

  if (
    (maxEquity === null && maxMonthly === null) ||
    !cashflow ||
    Boolean(cashflow.unavailableReason) ||
    paymentMode === "none"
  ) {
    return createUnassessed();
  }

  const requiredEquity = isPositiveFinite(cashflow.primaryEquityRequired)
    ? cashflow.primaryEquityRequired
    : null;
  const equityGap =
    maxEquity !== null && requiredEquity !== null
      ? Math.round(maxEquity - requiredEquity)
      : null;

  const requiredMonthly =
    paymentMode === "htls_loan" &&
    isPositiveFinite(cashflow.postGraceMonthlyPayment)
      ? cashflow.postGraceMonthlyPayment
      : null;
  const monthlyGap =
    maxMonthly !== null && requiredMonthly !== null
      ? Math.round(maxMonthly - requiredMonthly)
      : null;

  if (equityGap === null && monthlyGap === null) {
    return createUnassessed();
  }

  if (equityGap !== null && equityGap < 0) {
    const shortfall = formatShortfallBillions(equityGap);
    return {
      status: "over_budget",
      equityGap,
      monthlyGap,
      summaryLabel:
        paymentMode === "early_payment"
          ? `Thiếu vốn TTS (-${shortfall} tỷ)`
          : `Thiếu vốn HĐMB (-${shortfall} tỷ)`,
    };
  }

  if (monthlyGap !== null && monthlyGap < 0) {
    const overage = formatOverageMillions(monthlyGap);
    return {
      status: "tight",
      equityGap,
      monthlyGap,
      summaryLabel: `Căng dòng tiền (+${overage} tr/tháng)`,
    };
  }

  return {
    status: "fit",
    equityGap,
    monthlyGap,
    summaryLabel: "Vừa sức",
  };
}

interface AreaCandidate {
  slug: string;
  unitId: string;
  areaSqm: number;
  projectIndex: number;
}

export function matchComparableUnitsByArea(
  items: readonly ProjectComparisonItem[],
): Record<string, string> {
  const eligible: Array<{
    slug: string;
    units: Array<{ unitId: string; areaSqm: number }>;
  }> = [];

  for (const item of items) {
    const selectable = item.activeUnitBreakdown?.selectableUnits ?? [];
    const validUnits = selectable
      .filter((unit) => {
        const hasArea = isPositiveFinite(unit.areaSqm);
        const hasPrice =
          isPositiveFinite(unit.estimatedPrice) ||
          isPositiveFinite(unit.pricePerSqm);
        return Boolean(unit.id) && hasArea && hasPrice;
      })
      .map((unit) => ({
        unitId: unit.id,
        areaSqm: unit.areaSqm as number,
      }));

    if (validUnits.length > 0) {
      eligible.push({ slug: item.slug, units: validUnits });
    }
  }

  if (eligible.length === 0) return {};

  if (eligible.length === 1) {
    const only = eligible[0];
    const firstUnit = only?.units[0];
    return only && firstUnit ? { [only.slug]: firstUnit.unitId } : {};
  }

  const allCandidates: AreaCandidate[] = [];
  eligible.forEach((group, projectIndex) => {
    for (const unit of group.units) {
      allCandidates.push({
        slug: group.slug,
        unitId: unit.unitId,
        areaSqm: unit.areaSqm,
        projectIndex,
      });
    }
  });
  allCandidates.sort((a, b) => a.areaSqm - b.areaSqm);

  const requiredCount = eligible.length;
  const projectCounts = new Array<number>(requiredCount).fill(0);
  const windowUnitIds = new Array<string>(requiredCount).fill("");
  let coveredProjects = 0;
  let left = 0;

  let bestSpread = Number.POSITIVE_INFINITY;
  let bestSelection: Record<string, string> | null = null;

  for (let right = 0; right < allCandidates.length; right += 1) {
    const rightItem = allCandidates[right];
    if (!rightItem) continue;

    if (projectCounts[rightItem.projectIndex] === 0) {
      coveredProjects += 1;
    }
    projectCounts[rightItem.projectIndex] =
      (projectCounts[rightItem.projectIndex] ?? 0) + 1;
    windowUnitIds[rightItem.projectIndex] = rightItem.unitId;

    while (coveredProjects === requiredCount && left <= right) {
      const leftItem = allCandidates[left];
      if (!leftItem) break;

      const spread = rightItem.areaSqm - leftItem.areaSqm;
      if (spread < bestSpread) {
        bestSpread = spread;
        const nextSelection: Record<string, string> = {};
        for (let i = 0; i < requiredCount; i += 1) {
          const group = eligible[i];
          const unitId = windowUnitIds[i];
          if (group && unitId) {
            nextSelection[group.slug] = unitId;
          }
        }
        bestSelection = nextSelection;
      }

      const nextCount = (projectCounts[leftItem.projectIndex] ?? 0) - 1;
      projectCounts[leftItem.projectIndex] = nextCount;
      if (nextCount === 0) {
        coveredProjects -= 1;
      }
      left += 1;
    }
  }

  return bestSelection ?? {};
}

export function detectAreaMismatchWarning(
  items: readonly ProjectComparisonItem[],
  cashflowBySlug: Readonly<Record<string, ProjectComparisonCashflowResult>>,
  thresholdPercent = 15,
): string | null {
  const areas: number[] = [];

  for (const item of items) {
    const areaSqm = cashflowBySlug[item.slug]?.unit?.areaSqm;
    if (isPositiveFinite(areaSqm)) {
      areas.push(areaSqm);
    }
  }

  if (areas.length < 2) return null;

  const minArea = Math.min(...areas);
  const maxArea = Math.max(...areas);
  if (minArea <= 0) return null;

  if ((maxArea - minArea) / minArea > thresholdPercent / 100) {
    return `Lệch diện tích: ${formatAreaCompact(minArea)} m² vs ${formatAreaCompact(maxArea)} m²`;
  }

  return null;
}

export function summarizeCashflowByYear(
  yearlySummary: readonly { label: string; amount: number }[],
): string | null {
  const validRows = yearlySummary.filter(
    (row) => row.label.trim().length > 0 && isPositiveFinite(row.amount),
  );
  if (validRows.length === 0) return null;

  const picked =
    validRows.length <= 3
      ? validRows
      : [
          validRows[0] as { label: string; amount: number },
          validRows[1] as { label: string; amount: number },
          validRows[validRows.length - 1] as { label: string; amount: number },
        ];

  return picked
    .map((row) => `${row.label.trim()}: ${formatCashflowBillion(row.amount)}`)
    .join(" · ");
}

function findLowestPositiveSlug(
  entries: ReadonlyArray<{ slug: string; value: number }>,
): { slug: string; value: number } | null {
  if (entries.length === 0) return null;
  const sorted = [...entries].sort((a, b) => a.value - b.value);
  return sorted[0] ?? null;
}

export function buildQuickDecisionTakeaways(input: {
  items: readonly ProjectComparisonItem[];
  benchmark: ProjectComparisonBenchmark;
  cashflowBySlug: Readonly<Record<string, ProjectComparisonCashflowResult>>;
  cashflowWinners: ProjectComparisonCashflowWinners;
  budgetAssessments: Readonly<Record<string, CompareBudgetAssessment>>;
  paymentMode: ComparePaymentMode;
}): QuickDecisionTakeaway[] {
  const {
    items,
    benchmark,
    cashflowBySlug,
    cashflowWinners,
    budgetAssessments,
    paymentMode,
  } = input;

  if (items.length < 2) return [];

  const bySlug = new Map(items.map((item) => [item.slug, item]));
  const takeaways: QuickDecisionTakeaway[] = [];

  // 1. Vốn ban đầu nhẹ nhất
  if (paymentMode !== "none") {
    const preferredSlug =
      paymentMode !== "early_payment" ? cashflowWinners.bestEquitySlug : null;
    let equitySlug = preferredSlug;
    let equityAmount: number | null =
      preferredSlug &&
      isPositiveFinite(cashflowBySlug[preferredSlug]?.primaryEquityRequired)
        ? (cashflowBySlug[preferredSlug]?.primaryEquityRequired as number)
        : null;

    if (!equitySlug || equityAmount === null) {
      const candidates: Array<{ slug: string; value: number }> = [];
      for (const item of items) {
        const cf = cashflowBySlug[item.slug];
        if (
          cf &&
          !cf.unavailableReason &&
          isPositiveFinite(cf.primaryEquityRequired)
        ) {
          candidates.push({ slug: item.slug, value: cf.primaryEquityRequired });
        }
      }
      const lowest = findLowestPositiveSlug(candidates);
      if (lowest) {
        equitySlug = lowest.slug;
        equityAmount = lowest.value;
      }
    }

    const winner = equitySlug ? bySlug.get(equitySlug) : undefined;
    if (winner && equityAmount !== null) {
      const assessment = budgetAssessments[winner.slug];
      const statusSuffix =
        assessment?.status === "fit" ? " (Vừa sức)" : "";
      takeaways.push({
        key: "equity",
        label: "Vốn ban đầu nhẹ nhất",
        projectName: winner.name,
        detail: `${formatCashflowBillion(equityAmount)}${statusSuffix}`,
      });
    }
  }

  // 2. Trả góp an toàn nhất
  if (paymentMode === "htls_loan") {
    let monthlySlug = cashflowWinners.bestMonthlyPaymentSlug;
    let monthlyAmount: number | null =
      monthlySlug &&
      isPositiveFinite(cashflowBySlug[monthlySlug]?.postGraceMonthlyPayment)
        ? (cashflowBySlug[monthlySlug]?.postGraceMonthlyPayment as number)
        : null;

    if (!monthlySlug || monthlyAmount === null) {
      const candidates: Array<{ slug: string; value: number }> = [];
      for (const item of items) {
        const cf = cashflowBySlug[item.slug];
        if (
          cf &&
          !cf.unavailableReason &&
          isPositiveFinite(cf.postGraceMonthlyPayment)
        ) {
          candidates.push({
            slug: item.slug,
            value: cf.postGraceMonthlyPayment,
          });
        }
      }
      const lowest = findLowestPositiveSlug(candidates);
      if (lowest) {
        monthlySlug = lowest.slug;
        monthlyAmount = lowest.value;
      }
    }

    const winner = monthlySlug ? bySlug.get(monthlySlug) : undefined;
    if (winner && monthlyAmount !== null) {
      takeaways.push({
        key: "monthly",
        label: "Trả góp an toàn nhất",
        projectName: winner.name,
        detail: formatCashflowMonthlyMillions(monthlyAmount, true),
      });
    }
  }

  // 3. Pháp lý xác minh cao nhất
  const legalHighlight = benchmark.highlights.find(
    (highlight) => highlight.key === "legal",
  );
  if (legalHighlight) {
    takeaways.push({
      key: "legal",
      label: "Pháp lý xác minh cao nhất",
      projectName: legalHighlight.projectName,
      detail: legalHighlight.metric,
    });
  } else {
    const legalCandidates = items
      .filter(
        (item) =>
          item.legalVerifiedCount !== null &&
          item.legalApplicableCount !== null &&
          item.legalApplicableCount > 0 &&
          item.legalVerifiedCount > 0,
      )
      .sort((a, b) => {
        const ratioA =
          (a.legalVerifiedCount as number) / (a.legalApplicableCount as number);
        const ratioB =
          (b.legalVerifiedCount as number) / (b.legalApplicableCount as number);
        if (ratioA !== ratioB) return ratioB - ratioA;
        return (
          (b.legalVerifiedCount as number) - (a.legalVerifiedCount as number)
        );
      });

    const first = legalCandidates[0];
    const second = legalCandidates[1];
    if (first) {
      const firstVerified = first.legalVerifiedCount ?? 0;
      const firstApplicable = first.legalApplicableCount ?? 1;
      const secondVerified = second?.legalVerifiedCount ?? 0;
      const secondApplicable = second?.legalApplicableCount ?? 1;
      const isStrictWinner =
        !second ||
        firstVerified / firstApplicable > secondVerified / secondApplicable ||
        firstVerified > secondVerified;

      if (isStrictWinner) {
        takeaways.push({
          key: "legal",
          label: "Pháp lý xác minh cao nhất",
          projectName: first.name,
          detail: `${firstVerified}/${firstApplicable} mốc`,
        });
      }
    }
  }

  return takeaways.slice(0, 3);
}
