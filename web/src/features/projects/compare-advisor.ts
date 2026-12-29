import {
  calculateReverseSafeBudget,
  formatBudgetRangeLabel,
} from "@/features/investment/reverse-budget";
import { buildAnalysisSharePath } from "@/features/investment/share-params";
import type { ProjectComparisonItem } from "@/features/projects/compare-benchmark";
import {
  COMPARE_PAYMENT_MODE_LABELS,
  COMPARE_PAYMENT_MODE_ORDER,
  evaluateComparisonItemCashflow,
  formatCashflowBillion,
  formatCashflowMonthlyMillions,
  resolveComparisonUnitListedPrice,
  type ActiveComparePaymentMode,
  type CompareBudgetAssessment,
  type CompareBudgetInput,
  type ComparePaymentMode,
  type ProjectComparisonCashflowResult,
  type ProjectComparisonCashflowSource,
  type ProjectComparisonSelectableUnit,
} from "@/features/projects/compare-cashflow";
import {
  COMPARE_UNIT_CATEGORY_LABELS,
  type CompareUnitCategory,
  type SpecificCompareUnitCategory,
} from "@/features/projects/compare-unit-buckets";
import { resolveBudgetBucketForPrice } from "@/features/projects/filters";

export type CompareAdviceTier =
  | "safe_fit"
  | "tight_fit"
  | "stretch"
  | "out_of_budget"
  | "unassessed";

export interface CompareSchemeEvaluationCandidate {
  mode: ActiveComparePaymentMode;
  tier: CompareAdviceTier;
  schemeCode: string | null;
  schemeName: string | null;
  source: ProjectComparisonCashflowSource;
  cashflow: ProjectComparisonCashflowResult;
  equityGap: number | null;
  handoverEquityGap: number | null;
  monthlyGap: number | null;
  stressPlus2Gap: number | null;
  monthlyAccumulationRequired: number | null;
  presentValueCost: number | null;
  rejectionReason: string | null;
}

export type CompareRecoveryAction =
  | {
      kind: "smaller_unit";
      unitId: string;
      unitLabel: string;
      areaLabel: string | null;
      recommendedMode: ActiveComparePaymentMode;
      schemeCode: string | null;
      label: string;
    }
  | {
      kind: "lower_category";
      unitCategory: SpecificCompareUnitCategory;
      unitCategoryLabel: string;
      label: string;
    }
  | {
      kind: "browse_budget";
      href: string;
      safeBudgetLabel: string;
      label: string;
    };

export interface CompareProjectCrossPaymentAdvice {
  slug: string;
  projectName: string;
  tier: CompareAdviceTier;
  tierLabel: string;
  isReferenceEstimate: boolean;
  recommendedMode: ActiveComparePaymentMode | null;
  recommendedSchemeCode: string | null;
  recommendedSchemeLabel: string | null;
  currentModeCandidate: CompareSchemeEvaluationCandidate | null;
  headline: string;
  reasons: string[];
  recoveryAction: CompareRecoveryAction | null;
}

const TIER_RANK: Record<CompareAdviceTier, number> = {
  safe_fit: 4,
  tight_fit: 3,
  stretch: 2,
  out_of_budget: 1,
  unassessed: 0,
};

const TIER_LABELS: Record<CompareAdviceTier, string> = {
  safe_fit: "Vừa sức",
  tight_fit: "Căng dòng tiền",
  stretch: "Cần cố nhẹ",
  out_of_budget: "Ngoài tầm",
  unassessed: "Chưa đủ dữ liệu",
};

const LOWER_CATEGORY_FALLBACK: Record<
  SpecificCompareUnitCategory,
  readonly SpecificCompareUnitCategory[]
> = {
  low_rise: ["4pn_plus", "3pn", "2pn", "1pn"],
  "4pn_plus": ["3pn", "2pn", "1pn"],
  "3pn": ["2pn", "1pn"],
  "2pn": ["1pn"],
  "1pn": [],
};

const STRETCH_OVERRUN_LIMIT = 0.15;
const PV_TIE_BREAK_TOLERANCE = 0.03;

function normalizePositiveBudget(value: number | null | undefined): number | null {
  if (typeof value !== "number" || !Number.isFinite(value) || value <= 0) {
    return null;
  }
  return value;
}

function formatMonthlyCompact(amount: number): string {
  return formatCashflowMonthlyMillions(Math.abs(amount), true).replace(/^~/, "");
}

function formatMonthlyFull(amount: number): string {
  return formatCashflowMonthlyMillions(Math.abs(amount), false).replace(/^~/, "");
}

function buildShortAreaLabel(unit: ProjectComparisonSelectableUnit): string | null {
  if (typeof unit.areaSqm === "number" && Number.isFinite(unit.areaSqm) && unit.areaSqm > 0) {
    const rounded = Math.round(unit.areaSqm * 10) / 10;
    return `${String(rounded).replace(".", ",")} m²`;
  }
  const trimmed = unit.areaNet?.trim();
  return trimmed ? trimmed : null;
}

function evaluateCandidateMetrics(
  mode: ActiveComparePaymentMode,
  cashflow: ProjectComparisonCashflowResult,
  maxEquity: number | null,
  maxMonthly: number | null,
): CompareSchemeEvaluationCandidate {
  if (cashflow.unavailableReason || cashflow.source === "NONE") {
    return {
      mode,
      tier: "unassessed",
      schemeCode: cashflow.schemeCode,
      schemeName: cashflow.schemeName,
      source: cashflow.source,
      cashflow,
      equityGap: null,
      handoverEquityGap: null,
      monthlyGap: null,
      stressPlus2Gap: null,
      monthlyAccumulationRequired: null,
      presentValueCost: cashflow.presentValueCost,
      rejectionReason: cashflow.unavailableReason ?? "Chưa đủ dữ liệu",
    };
  }

  const requiredEquity = cashflow.primaryEquityRequired;
  const equityGap =
    maxEquity !== null &&
    typeof requiredEquity === "number" &&
    Number.isFinite(requiredEquity)
      ? maxEquity - requiredEquity
      : null;

  const equityUntilHandover = cashflow.equityUntilHandover;
  const handoverEquityGap =
    maxEquity !== null &&
    typeof equityUntilHandover === "number" &&
    Number.isFinite(equityUntilHandover)
      ? maxEquity - equityUntilHandover
      : null;

  const hasLoanMonthly =
    mode === "htls_loan" &&
    typeof cashflow.postGraceMonthlyPayment === "number" &&
    Number.isFinite(cashflow.postGraceMonthlyPayment) &&
    cashflow.postGraceMonthlyPayment > 0;
  const monthlyGap =
    maxMonthly !== null && hasLoanMonthly
      ? maxMonthly - (cashflow.postGraceMonthlyPayment as number)
      : null;

  const hasStressMonthly =
    mode === "htls_loan" &&
    typeof cashflow.stressPlus2MonthlyPayment === "number" &&
    Number.isFinite(cashflow.stressPlus2MonthlyPayment) &&
    cashflow.stressPlus2MonthlyPayment > 0;
  const stressPlus2Gap =
    maxMonthly !== null && hasStressMonthly
      ? maxMonthly - (cashflow.stressPlus2MonthlyPayment as number)
      : null;

  // Guard: never let a candidate with zero evaluated gates pass as safe_fit (e.g. only budgetPay set).
  if (equityGap === null && monthlyGap === null) {
    return {
      mode,
      tier: "unassessed",
      schemeCode: cashflow.schemeCode,
      schemeName: cashflow.schemeName,
      source: cashflow.source,
      cashflow,
      equityGap: null,
      handoverEquityGap,
      monthlyGap: null,
      stressPlus2Gap: null,
      monthlyAccumulationRequired: null,
      presentValueCost: cashflow.presentValueCost,
      rejectionReason: "Cần nhập vốn sẵn có để chấm phương án này",
    };
  }

  let tier: CompareAdviceTier = "safe_fit";
  let monthlyAccumulationRequired: number | null = null;
  let rejectionReason: string | null = null;

  if (mode === "early_payment") {
    if (equityGap !== null && equityGap < 0 && requiredEquity && requiredEquity > 0) {
      const overrun = Math.abs(equityGap) / requiredEquity;
      tier = overrun <= STRETCH_OVERRUN_LIMIT ? "stretch" : "out_of_budget";
      rejectionReason = `Thiếu ${formatCashflowBillion(Math.abs(equityGap))} vốn TTS`;
    }
  } else if (mode === "installment") {
    if (equityGap !== null && equityGap < 0 && requiredEquity && requiredEquity > 0) {
      const overrun = Math.abs(equityGap) / requiredEquity;
      tier = overrun <= STRETCH_OVERRUN_LIMIT ? "stretch" : "out_of_budget";
      rejectionReason = `Thiếu ${formatCashflowBillion(Math.abs(equityGap))} vốn ký HĐMB`;
    } else if (
      maxEquity !== null &&
      equityUntilHandover !== null &&
      equityUntilHandover > maxEquity
    ) {
      const gapToHandover = equityUntilHandover - maxEquity;
      if (maxMonthly !== null && maxMonthly > 0) {
        const rawMonths =
          typeof cashflow.handoverMonths === "number" &&
          Number.isFinite(cashflow.handoverMonths) &&
          cashflow.handoverMonths > 0
            ? cashflow.handoverMonths
            : 24;
        const clampedMonths = Math.min(36, Math.max(12, rawMonths));
        monthlyAccumulationRequired = gapToHandover / clampedMonths;

        if (monthlyAccumulationRequired <= maxMonthly * 0.6) {
          tier = "safe_fit";
        } else if (monthlyAccumulationRequired <= maxMonthly * 0.85) {
          tier = "tight_fit";
          rejectionReason = `Cần tích lũy ${formatMonthlyCompact(monthlyAccumulationRequired)} đến bàn giao`;
        } else if (monthlyAccumulationRequired <= maxMonthly) {
          tier = "stretch";
          rejectionReason = `Cần tích lũy ${formatMonthlyCompact(monthlyAccumulationRequired)} (sát trần ngân sách)`;
        } else {
          tier = "out_of_budget";
          rejectionReason = `Cần tích lũy ${formatMonthlyCompact(monthlyAccumulationRequired)} vượt ngân sách tháng`;
        }
      } else {
        tier = "tight_fit";
        rejectionReason = `Đủ vốn ký HĐMB, cần chuẩn bị thêm ${formatCashflowBillion(gapToHandover)} đến bàn giao`;
      }
    }
  } else {
    // htls_loan
    const eqOverrun =
      equityGap !== null && equityGap < 0 && requiredEquity && requiredEquity > 0
        ? Math.abs(equityGap) / requiredEquity
        : 0;
    const mOverrun =
      monthlyGap !== null &&
      monthlyGap < 0 &&
      typeof cashflow.postGraceMonthlyPayment === "number" &&
      cashflow.postGraceMonthlyPayment > 0
        ? Math.abs(monthlyGap) / cashflow.postGraceMonthlyPayment
        : 0;

    if (eqOverrun > STRETCH_OVERRUN_LIMIT || mOverrun > STRETCH_OVERRUN_LIMIT) {
      tier = "out_of_budget";
      rejectionReason =
        eqOverrun > STRETCH_OVERRUN_LIMIT && equityGap !== null
          ? `Thiếu ${formatCashflowBillion(Math.abs(equityGap))} vốn ký HĐMB`
          : `Vượt trần trả góp ${formatMonthlyCompact(Math.abs(monthlyGap ?? 0))}`;
    } else if (eqOverrun > 0 || mOverrun > 0) {
      tier = "stretch";
      rejectionReason =
        eqOverrun > 0 && equityGap !== null
          ? `Thiếu nhẹ ${formatCashflowBillion(Math.abs(equityGap))} vốn ký HĐMB`
          : `Vượt nhẹ ${formatMonthlyCompact(Math.abs(monthlyGap ?? 0))} sau ân hạn`;
    } else if (stressPlus2Gap !== null && stressPlus2Gap < 0) {
      tier = "tight_fit";
      rejectionReason = `Lãi suất +2% vượt trần ${formatMonthlyCompact(Math.abs(stressPlus2Gap))}`;
    } else if (
      maxEquity !== null &&
      equityUntilHandover !== null &&
      equityUntilHandover > maxEquity
    ) {
      tier = "tight_fit";
      rejectionReason = `Cần bổ sung ${formatCashflowBillion(equityUntilHandover - maxEquity)} đến bàn giao`;
    }
  }

  return {
    mode,
    tier,
    schemeCode: cashflow.schemeCode,
    schemeName: cashflow.schemeName,
    source: cashflow.source,
    cashflow,
    equityGap,
    handoverEquityGap,
    monthlyGap,
    stressPlus2Gap,
    monthlyAccumulationRequired,
    presentValueCost: cashflow.presentValueCost,
    rejectionReason,
  };
}

function collectAllCandidatesForUnit(
  item: ProjectComparisonItem,
  unitId: string | null,
  maxEquity: number | null,
  maxMonthly: number | null,
): CompareSchemeEvaluationCandidate[] {
  const breakdown = item.activeUnitBreakdown;
  if (!breakdown) return [];

  const selectableUnits = breakdown.selectableUnits ?? [];
  const baseInput = {
    policySource: item.cashflowPolicySource ?? null,
    selectableUnits,
    representativeUnitId: breakdown.representativeUnitId ?? null,
    fallbackTotalPriceMin: breakdown.totalPriceRange?.min ?? null,
    unitOverrideId: unitId,
  };

  const candidates: CompareSchemeEvaluationCandidate[] = [];

  for (const mode of COMPARE_PAYMENT_MODE_ORDER) {
    const firstCf = evaluateComparisonItemCashflow({
      ...baseInput,
      paymentMode: mode,
    });
    const seenSchemeCodes = new Set<string>();
    const firstCode = firstCf.schemeCode ?? "__default__";
    seenSchemeCodes.add(firstCode);
    candidates.push(evaluateCandidateMetrics(mode, firstCf, maxEquity, maxMonthly));

    if (firstCf.availableSchemes.length >= 2) {
      for (const scheme of firstCf.availableSchemes) {
        if (seenSchemeCodes.has(scheme.code)) continue;
        seenSchemeCodes.add(scheme.code);
        const overrideCf = evaluateComparisonItemCashflow({
          ...baseInput,
          paymentMode: mode,
          schemeOverrideCode: scheme.code,
        });
        candidates.push(
          evaluateCandidateMetrics(mode, overrideCf, maxEquity, maxMonthly),
        );
      }
    }
  }

  return candidates;
}

function getEffectiveMonthlyOutflow(candidate: CompareSchemeEvaluationCandidate): number {
  if (candidate.mode === "htls_loan") {
    return candidate.cashflow.postGraceMonthlyPayment ?? 0;
  }
  return candidate.monthlyAccumulationRequired ?? 0;
}

function pickBestCandidate(
  candidates: readonly CompareSchemeEvaluationCandidate[],
): CompareSchemeEvaluationCandidate | null {
  const assessed = candidates.filter((c) => c.tier !== "unassessed");
  if (assessed.length === 0) return null;

  let bestTierRank = -1;
  for (const c of assessed) {
    bestTierRank = Math.max(bestTierRank, TIER_RANK[c.tier]);
  }
  const topTier = assessed.filter((c) => TIER_RANK[c.tier] === bestTierRank);
  if (topTier.length === 1) return topTier[0] ?? null;

  // Tie-break: prefer larger monthly payment safety margin (0 bank payment non-loan preferred if PV within 3%),
  // then lowest presentValueCost.
  const pvValues = topTier
    .map((c) => c.presentValueCost)
    .filter((v): v is number => typeof v === "number" && Number.isFinite(v) && v > 0);
  const minPv = pvValues.length > 0 ? Math.min(...pvValues) : null;

  const sorted = [...topTier].sort((a, b) => {
    const pvA = a.presentValueCost ?? Number.POSITIVE_INFINITY;
    const pvB = b.presentValueCost ?? Number.POSITIVE_INFINITY;
    const outA = getEffectiveMonthlyOutflow(a);
    const outB = getEffectiveMonthlyOutflow(b);
    const aIsNoLoan = a.mode !== "htls_loan";
    const bIsNoLoan = b.mode !== "htls_loan";

    if (aIsNoLoan !== bIsNoLoan && minPv !== null) {
      const noLoan = aIsNoLoan ? a : b;
      const loan = aIsNoLoan ? b : a;
      const noLoanPv = noLoan.presentValueCost ?? Number.POSITIVE_INFINITY;
      const loanPv = loan.presentValueCost ?? Number.POSITIVE_INFINITY;
      if (noLoanPv <= loanPv * (1 + PV_TIE_BREAK_TOLERANCE)) {
        return aIsNoLoan ? -1 : 1;
      }
    }

    if (outA !== outB) {
      return outA - outB;
    }

    if (pvA !== pvB) {
      return pvA - pvB;
    }

    return (
      COMPARE_PAYMENT_MODE_ORDER.indexOf(a.mode) -
      COMPARE_PAYMENT_MODE_ORDER.indexOf(b.mode)
    );
  });

  return sorted[0] ?? null;
}

function formatHeadline(
  best: CompareSchemeEvaluationCandidate,
): string {
  const modeLabel = COMPARE_PAYMENT_MODE_LABELS[best.mode];
  const cf = best.cashflow;

  if (best.tier === "out_of_budget" || best.tier === "stretch") {
    const detail = best.rejectionReason ?? "Cần điều chỉnh phương án";
    const areaPart = cf.unit ? buildShortAreaLabel(cf.unit) : null;
    const prefix =
      best.tier === "out_of_budget"
        ? `Ngoài tầm${areaPart ? ` căn ${areaPart}` : ""}`
        : `Cần cố nhẹ (${modeLabel})`;
    return `${prefix} · ${detail}`;
  }

  if (best.mode === "htls_loan" && cf.postGraceMonthlyPayment !== null) {
    return `Gợi ý: ${modeLabel} · Trả ${formatMonthlyCompact(cf.postGraceMonthlyPayment)}`;
  }
  if (best.mode === "installment" && cf.primaryEquityRequired !== null) {
    return `Gợi ý: ${modeLabel} · HĐMB ${formatCashflowBillion(cf.primaryEquityRequired)}`;
  }
  if (cf.primaryEquityRequired !== null) {
    return `Gợi ý: ${modeLabel} · Cần ${formatCashflowBillion(cf.primaryEquityRequired)}`;
  }
  return `Gợi ý: ${modeLabel}`;
}

function buildReasons(
  best: CompareSchemeEvaluationCandidate,
  allCandidates: readonly CompareSchemeEvaluationCandidate[],
  maxEquity: number | null,
): string[] {
  const reasons: string[] = [];
  const cf = best.cashflow;
  const modeLabel = COMPARE_PAYMENT_MODE_LABELS[best.mode];

  // Reason 1: why selected
  if (best.mode === "htls_loan") {
    const parts: string[] = [];
    if (cf.primaryEquityRequired !== null) {
      parts.push(`vốn HĐMB ${formatCashflowBillion(cf.primaryEquityRequired)}`);
    }
    if (cf.postGraceMonthlyPayment !== null) {
      parts.push(`sau ưu đãi ${formatMonthlyCompact(cf.postGraceMonthlyPayment)}`);
    }
    reasons.push(
      `${modeLabel}${cf.schemeName ? ` (${cf.schemeName})` : ""}: ${parts.join(", ")}.`,
    );
  } else if (best.mode === "installment") {
    const eqText =
      cf.primaryEquityRequired !== null
        ? `vốn HĐMB ${formatCashflowBillion(cf.primaryEquityRequired)}`
        : "theo tiến độ thi công";
    reasons.push(
      `${modeLabel}${cf.schemeName ? ` (${cf.schemeName})` : ""}: ${eqText}, không áp lực lãi vay ngân hàng.`,
    );
  } else {
    reasons.push(
      `${modeLabel}${cf.schemeName ? ` (${cf.schemeName})` : ""}: ${cf.discountPercentLabel ? `${cf.discountPercentLabel}, ` : ""}tối ưu tổng giá thực trả.`,
    );
  }

  // Reason 2: brief rejection/comparison note for other modes
  const otherModeNotes: string[] = [];
  for (const mode of COMPARE_PAYMENT_MODE_ORDER) {
    if (mode === best.mode) continue;
    const modeBest = pickBestCandidate(
      allCandidates.filter((c) => c.mode === mode),
    );
    if (!modeBest) continue;
    if (modeBest.rejectionReason) {
      otherModeNotes.push(
        `${COMPARE_PAYMENT_MODE_LABELS[mode]}: ${modeBest.rejectionReason}`,
      );
    } else if (
      typeof modeBest.presentValueCost === "number" &&
      typeof best.presentValueCost === "number" &&
      modeBest.presentValueCost > best.presentValueCost
    ) {
      const pvBasisSuffix =
        mode === "htls_loan"
          ? " (vay hết kỳ)"
          : best.mode === "htls_loan"
            ? " (so với vay hết kỳ)"
            : "";
      otherModeNotes.push(
        `${COMPARE_PAYMENT_MODE_LABELS[mode]}: chi phí quy đổi cao hơn ${formatCashflowBillion(modeBest.presentValueCost - best.presentValueCost)}${pvBasisSuffix}`,
      );
    }
  }
  if (otherModeNotes.length > 0) {
    reasons.push(otherModeNotes.slice(0, 2).join(" · ") + ".");
  }

  // Reason 3: stress +2% or handover accumulation reminder
  if (
    best.mode === "htls_loan" &&
    best.stressPlus2Gap !== null &&
    best.stressPlus2Gap < 0
  ) {
    reasons.push(
      `Lưu ý Stress +2%: vượt trần trả góp ${formatMonthlyCompact(Math.abs(best.stressPlus2Gap))}.`,
    );
  } else if (
    best.mode === "installment" &&
    maxEquity !== null &&
    cf.equityUntilHandover !== null &&
    cf.equityUntilHandover > maxEquity
  ) {
    const gap = cf.equityUntilHandover - maxEquity;
    reasons.push(
      best.monthlyAccumulationRequired !== null
        ? `Cần tích lũy thêm ${formatCashflowBillion(gap)} (~${formatMonthlyCompact(best.monthlyAccumulationRequired)}) đến bàn giao.`
        : `Đủ vốn ký HĐMB, cần chuẩn bị thêm ${formatCashflowBillion(gap)} đến bàn giao.`,
    );
  } else if (
    best.mode === "htls_loan" &&
    maxEquity !== null &&
    cf.equityUntilHandover !== null &&
    cf.equityUntilHandover > maxEquity
  ) {
    reasons.push(
      `Cần bổ sung thêm ${formatCashflowBillion(cf.equityUntilHandover - maxEquity)} đến bàn giao (gồm KPBT).`,
    );
  }

  return reasons.slice(0, 3);
}

function buildRecoveryAction(input: {
  item: ProjectComparisonItem;
  activeUnitCategory: CompareUnitCategory;
  currentPaymentMode: ActiveComparePaymentMode;
  currentUnit: ProjectComparisonSelectableUnit | null;
  maxEquity: number | null;
  maxMonthly: number | null;
}): CompareRecoveryAction | null {
  const {
    item,
    activeUnitCategory,
    currentPaymentMode,
    currentUnit,
    maxEquity,
    maxMonthly,
  } = input;

  const breakdown = item.activeUnitBreakdown;
  const selectableUnits = breakdown?.selectableUnits ?? [];
  const currentPrice = resolveComparisonUnitListedPrice(
    currentUnit,
    breakdown?.totalPriceRange?.min ?? null,
  );

  // Tier 1: smaller/lower-priced unit in the same category reaching safe_fit or tight_fit
  if (currentPrice !== null && selectableUnits.length >= 2) {
    let bestUnitAction: {
      unit: ProjectComparisonSelectableUnit;
      area: number;
      candidate: CompareSchemeEvaluationCandidate;
    } | null = null;

    for (const unit of selectableUnits) {
      if (currentUnit && unit.id === currentUnit.id) continue;
      const unitPrice = resolveComparisonUnitListedPrice(unit, null);
      if (unitPrice === null || unitPrice >= currentPrice) continue;
      const unitCandidates = collectAllCandidatesForUnit(
        item,
        unit.id,
        maxEquity,
        maxMonthly,
      );
      const unitBest = pickBestCandidate(unitCandidates);
      if (
        !unitBest ||
        (unitBest.tier !== "safe_fit" && unitBest.tier !== "tight_fit")
      ) {
        continue;
      }
      const area =
        typeof unit.areaSqm === "number" && Number.isFinite(unit.areaSqm)
          ? unit.areaSqm
          : 0;
      if (!bestUnitAction || area > bestUnitAction.area) {
        bestUnitAction = { unit, area, candidate: unitBest };
      }
    }

    if (bestUnitAction) {
      const areaLabel = buildShortAreaLabel(bestUnitAction.unit);
      return {
        kind: "smaller_unit",
        unitId: bestUnitAction.unit.id,
        unitLabel: bestUnitAction.unit.label,
        areaLabel,
        recommendedMode: bestUnitAction.candidate.mode,
        schemeCode: bestUnitAction.candidate.schemeCode,
        label: areaLabel
          ? `Thử căn ${areaLabel} →`
          : "Thử căn nhỏ hơn →",
      };
    }
  }

  // Tier 2: lower unit category available in item.unitBreakdowns
  if (activeUnitCategory !== "all") {
    const fallbacks = LOWER_CATEGORY_FALLBACK[activeUnitCategory];
    for (const cat of fallbacks) {
      if (item.unitBreakdowns?.[cat]) {
        const catLabel = COMPARE_UNIT_CATEGORY_LABELS[cat];
        return {
          kind: "lower_category",
          unitCategory: cat,
          unitCategoryLabel: catLabel,
          label: `Thử nhóm ${catLabel} →`,
        };
      }
    }
  }

  // Tier 3: browse by safe budget (or redirect to /analysis when only monthly cap exists)
  if (maxEquity !== null && maxMonthly !== null) {
    const reverse = calculateReverseSafeBudget({
      equity: maxEquity,
      maxMonthlyPayment: maxMonthly,
      loanTermYears: 20,
    });
    const safeBudgetLabel = formatBudgetRangeLabel(
      reverse.safeBudgetMin,
      reverse.safeBudgetMax,
    );
    const bucket = resolveBudgetBucketForPrice(reverse.safeBudgetMax);
    return {
      kind: "browse_budget",
      href: `/projects?budget=${bucket}`,
      safeBudgetLabel,
      label: "Xem dự án trong tầm giá →",
    };
  }

  if (maxEquity !== null) {
    const targetPrice =
      currentPaymentMode === "early_payment" ? maxEquity : maxEquity * 2;
    const bucket = resolveBudgetBucketForPrice(targetPrice);
    return {
      kind: "browse_budget",
      href: `/projects?budget=${bucket}`,
      safeBudgetLabel: `~${formatCashflowBillion(targetPrice)}`,
      label: "Xem dự án trong tầm giá →",
    };
  }

  if (maxMonthly !== null) {
    return {
      kind: "browse_budget",
      href: buildAnalysisSharePath({ mode: "reverse", cap: maxMonthly }),
      safeBudgetLabel: formatMonthlyCompact(maxMonthly),
      label: "Tính tầm giá trên /analysis →",
    };
  }

  return null;
}

export function toCompareBudgetAssessment(
  candidate: CompareSchemeEvaluationCandidate | null,
  paymentMode: ComparePaymentMode,
): CompareBudgetAssessment {
  if (!candidate || candidate.tier === "unassessed" || paymentMode === "none") {
    return {
      status: "unassessed",
      equityGap: candidate?.equityGap ?? null,
      monthlyGap: candidate?.monthlyGap ?? null,
      summaryLabel: "",
    };
  }

  if (candidate.tier === "out_of_budget") {
    const summaryLabel =
      candidate.equityGap !== null && candidate.equityGap < 0
        ? paymentMode === "early_payment"
          ? `Thiếu vốn TTS (-${formatCashflowBillion(Math.abs(candidate.equityGap))})`
          : `Thiếu vốn HĐMB (-${formatCashflowBillion(Math.abs(candidate.equityGap))})`
        : candidate.monthlyGap !== null && candidate.monthlyGap < 0
          ? `Căng dòng tiền (+${formatMonthlyFull(Math.abs(candidate.monthlyGap))})`
          : candidate.rejectionReason ?? "Ngoài tầm";
    return {
      status: "over_budget",
      equityGap: candidate.equityGap,
      monthlyGap: candidate.monthlyGap,
      summaryLabel,
    };
  }

  if (candidate.tier === "tight_fit" || candidate.tier === "stretch") {
    let summaryLabel: string;
    if (candidate.monthlyGap !== null && candidate.monthlyGap < 0) {
      summaryLabel = `Căng dòng tiền (+${formatMonthlyFull(Math.abs(candidate.monthlyGap))})`;
    } else if (
      candidate.tier === "tight_fit" &&
      candidate.stressPlus2Gap !== null &&
      candidate.stressPlus2Gap < 0
    ) {
      summaryLabel = "Căng dòng tiền (+2%)";
    } else {
      summaryLabel =
        candidate.tier === "stretch" ? "Cần cố nhẹ" : "Căng dòng tiền";
    }
    return {
      status: "tight",
      equityGap: candidate.equityGap,
      monthlyGap: candidate.monthlyGap,
      summaryLabel,
    };
  }

  return {
    status: "fit",
    equityGap: candidate.equityGap,
    monthlyGap: candidate.monthlyGap,
    summaryLabel: "Vừa sức",
  };
}

export function evaluateProjectCrossPaymentAdvice(input: {
  item: ProjectComparisonItem;
  activeUnitCategory: CompareUnitCategory;
  currentPaymentMode: ActiveComparePaymentMode;
  currentUnitId: string | null;
  currentSchemeCode?: string | null;
  budget: CompareBudgetInput;
}): CompareProjectCrossPaymentAdvice {
  const {
    item,
    activeUnitCategory,
    currentPaymentMode,
    currentUnitId,
    currentSchemeCode,
    budget,
  } = input;

  const maxEquity = normalizePositiveBudget(budget.maxEquityUntilContract);
  const maxMonthly = normalizePositiveBudget(budget.maxMonthlyPayment);

  if (maxEquity === null && maxMonthly === null) {
    return {
      slug: item.slug,
      projectName: item.name,
      tier: "unassessed",
      tierLabel: TIER_LABELS.unassessed,
      isReferenceEstimate: false,
      recommendedMode: null,
      recommendedSchemeCode: null,
      recommendedSchemeLabel: null,
      currentModeCandidate: null,
      headline: "Nhập ngân sách để xem gợi ý phương án",
      reasons: [],
      recoveryAction: null,
    };
  }

  const allCandidates = collectAllCandidatesForUnit(
    item,
    currentUnitId,
    maxEquity,
    maxMonthly,
  );
  const currentModeCandidates = allCandidates.filter(
    (c) => c.mode === currentPaymentMode,
  );
  const currentModeCandidate =
    (currentSchemeCode
      ? currentModeCandidates.find((c) => c.schemeCode === currentSchemeCode)
      : undefined) ??
    currentModeCandidates[0] ??
    null;

  const hasAnyAvailableData = allCandidates.some(
    (c) => !c.cashflow.unavailableReason && c.cashflow.source !== "NONE",
  );
  if (!hasAnyAvailableData) {
    return {
      slug: item.slug,
      projectName: item.name,
      tier: "unassessed",
      tierLabel: TIER_LABELS.unassessed,
      isReferenceEstimate: false,
      recommendedMode: null,
      recommendedSchemeCode: null,
      recommendedSchemeLabel: null,
      currentModeCandidate,
      headline: "Chưa đủ dữ liệu để gợi ý phương án",
      reasons: [],
      recoveryAction: null,
    };
  }

  const best = pickBestCandidate(allCandidates);
  if (!best) {
    return {
      slug: item.slug,
      projectName: item.name,
      tier: "unassessed",
      tierLabel: TIER_LABELS.unassessed,
      isReferenceEstimate: false,
      recommendedMode: null,
      recommendedSchemeCode: null,
      recommendedSchemeLabel: null,
      currentModeCandidate,
      headline: "Cần thêm vốn sẵn có để đánh giá đủ 3 phương án",
      reasons: [],
      recoveryAction: null,
    };
  }

  const recoveryAction =
    best.tier === "out_of_budget" || best.tier === "stretch"
      ? buildRecoveryAction({
          item,
          activeUnitCategory,
          currentPaymentMode,
          currentUnit: best.cashflow.unit,
          maxEquity,
          maxMonthly,
        })
      : null;

  return {
    slug: item.slug,
    projectName: item.name,
    tier: best.tier,
    tierLabel: TIER_LABELS[best.tier],
    isReferenceEstimate: best.source === "FINANCIAL_LAB",
    recommendedMode: best.mode,
    recommendedSchemeCode: best.schemeCode,
    recommendedSchemeLabel: best.schemeName,
    currentModeCandidate,
    headline: formatHeadline(best),
    reasons: buildReasons(best, allCandidates, maxEquity),
    recoveryAction,
  };
}
