import {
  buildLegacySalesPolicyFromFinancialLab,
  evaluatePaymentScheme,
  type EvaluatedPaymentScheme,
} from "@/features/investment/policy-engine";
import type {
  ContractSigningMilestoneSource,
  PaymentScheme,
  PaymentSchemeCategory,
  ProjectSalesPolicyVersion,
} from "@/features/investment/policy-schema";
import type { FinancialLabBlockData } from "@/features/projects/schemas";

export type ComparePaymentMode =
  | "none"
  | "early_payment"
  | "installment"
  | "htls_loan";

export type ActiveComparePaymentMode = Exclude<ComparePaymentMode, "none">;

export const COMPARE_PAYMENT_MODE_ORDER: readonly ActiveComparePaymentMode[] = [
  "early_payment",
  "installment",
  "htls_loan",
];

export const COMPARE_PAYMENT_MODE_LABELS: Record<ComparePaymentMode, string> = {
  none: "Chưa chọn",
  early_payment: "Trả sớm",
  installment: "Theo tiến độ",
  htls_loan: "Vay HTLS",
};

export type ProjectComparisonCashflowSource =
  | "ACTIVE_POLICY"
  | "FINANCIAL_LAB"
  | "NONE";

export interface ProjectComparisonSelectableUnit {
  id: string;
  label: string;
  unitCode?: string | null;
  unitType?: string | null;
  areaNet?: string | null;
  areaSqm?: number | null;
  estimatedPrice?: number | null;
  pricePerSqm?: number | null;
  estimatedRentMonthly?: number | null;
  isFeatured?: boolean;
}

export interface ProjectComparisonSelectableScheme {
  code: string;
  name: string;
  shortLabel?: string | null;
  category: PaymentSchemeCategory;
}

export interface ProjectComparisonCashflowPolicySource {
  activePolicy: ProjectSalesPolicyVersion | null;
  financialLabData: FinancialLabBlockData | null;
}

export type CompareBudgetFitStatus =
  | "fit"
  | "tight"
  | "over_budget"
  | "unassessed";

export interface CompareBudgetAssessment {
  status: CompareBudgetFitStatus;
  equityGap: number | null;
  monthlyGap: number | null;
  summaryLabel: string;
}

export interface CompareBudgetInput {
  maxEquityUntilContract?: number | null;
  maxMonthlyPayment?: number | null;
}

export interface CompareCrossPaymentRecommendationSummary {
  recommendedMode: ActiveComparePaymentMode;
  recommendedSchemeCode: string | null;
  recommendedModeLabel: string;
  tierLabel: string;
  isDifferentFromCurrent: boolean;
}

export interface ProjectComparisonCashflowResult {
  source: ProjectComparisonCashflowSource;
  policyLabel: string | null;
  schemeCode: string | null;
  schemeName: string | null;
  availableSchemes: ProjectComparisonSelectableScheme[];
  unit: ProjectComparisonSelectableUnit | null;
  listedPriceWithVat: number | null;
  effectivePriceWithVat: number | null;
  totalPayableWithKpbt: number | null;
  discountPercentLabel: string | null;
  primaryEquityRequired: number | null;
  primaryEquityLabel: string | null;
  equityUntilHandover: number | null;
  contractSigningBuyerPercent: number | null;
  contractSigningMilestoneSource: ContractSigningMilestoneSource | null;
  earlyPaymentUpfrontPercent: number | null;
  earlyPaymentIncludesKpbt: boolean;
  equityNote: string | null;
  htlsMonths: number | null;
  htlsRate: number | null;
  htlsLtvPercent: number | null;
  floatingInterestRate: number | null;
  loanTermYears: number | null;
  postGraceMonthlyPayment: number | null;
  stressPlus2MonthlyPayment: number | null;
  estimatedRentMonthly: number | null;
  netMonthlyRent: number | null;
  netMonthlyCashflowBase: number | null;
  presentValueCost: number | null;
  yearlyEquitySummary: Array<{ label: string; amount: number }>;
  handoverMonths?: number | null;
  budgetAssessment?: CompareBudgetAssessment;
  crossPaymentRecommendation?: CompareCrossPaymentRecommendationSummary;
  unavailableReason: string | null;
}

export interface ProjectComparisonCashflowWinners {
  bestEffectivePriceSlug: string | null;
  bestEquitySlug: string | null;
  bestMonthlyPaymentSlug: string | null;
}

export interface EvaluateComparisonItemCashflowInput {
  policySource?: ProjectComparisonCashflowPolicySource | null;
  selectableUnits?: readonly ProjectComparisonSelectableUnit[];
  representativeUnitId?: string | null;
  fallbackTotalPriceMin?: number | null;
  paymentMode: ActiveComparePaymentMode;
  unitOverrideId?: string | null;
  schemeOverrideCode?: string | null;
}

const SLUG_PATTERN = /^[a-z0-9][a-z0-9-]{0,119}$/;
const SCHEME_CODE_PATTERN = /^[a-zA-Z0-9_-]{1,64}$/;
const UNIT_OPEX_PERCENT = 10;

function formatDecimalVi(value: number, maxDecimals: number): string {
  const factor = Math.pow(10, maxDecimals);
  const rounded = Math.round(value * factor) / factor;
  return rounded
    .toFixed(maxDecimals)
    .replace(/\.?0+$/, "")
    .replace(".", ",");
}

export function formatCashflowBillion(value: number): string {
  if (!Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000_000) {
    return `${sign}${formatDecimalVi(abs / 1_000_000_000, 2)} tỷ`;
  }
  const millions = Math.round(abs / 1_000_000);
  return `${sign}${millions} triệu`;
}

export function formatCashflowMonthlyMillions(
  value: number,
  compactSuffix = false,
): string {
  if (!Number.isFinite(value)) return "—";
  const abs = Math.abs(value);
  const millions = abs / 1_000_000;
  const numText =
    millions >= 10
      ? String(Math.round(millions))
      : formatDecimalVi(millions, 1);
  const prefix = value < 0 ? "-~" : "~";
  return `${prefix}${numText} tr/${compactSuffix ? "th" : "tháng"}`;
}

export function formatCashflowPercent(value: number): string {
  if (!Number.isFinite(value)) return "0";
  return formatDecimalVi(value, 1);
}

export function normalizeCompareBudgetParam(
  raw: string | readonly string[] | undefined,
): number | null {
  const candidate = Array.isArray(raw) ? raw[0] : raw;
  if (typeof candidate !== "string") return null;
  const trimmed = candidate.trim();
  if (!trimmed || !/^\d+(?:\.\d+)?$/.test(trimmed)) return null;
  const parsed = Number(trimmed);
  if (!Number.isFinite(parsed) || parsed <= 0 || parsed > 1e13) {
    return null;
  }
  return Math.round(parsed);
}

export function normalizeComparePaymentMode(
  raw: string | readonly string[] | undefined,
): ComparePaymentMode {
  const candidate = Array.isArray(raw) ? raw[0] : raw;
  if (typeof candidate !== "string") return "none";
  const clean = candidate.trim().toLowerCase();
  if (
    clean === "early_payment" ||
    clean === "installment" ||
    clean === "htls_loan"
  ) {
    return clean;
  }
  return "none";
}

function parseSlugPairMap(
  raw: string | readonly string[] | undefined,
  validateValue: (value: string) => boolean,
  maxEntries = 3,
): Record<string, string> {
  if (!raw || maxEntries <= 0) return {};
  const entries =
    typeof raw === "string"
      ? raw.split(",")
      : raw.flatMap((entry) => entry.split(","));
  const result: Record<string, string> = {};
  let count = 0;

  for (const entry of entries) {
    if (count >= maxEntries) break;
    const trimmed = entry.trim();
    if (!trimmed) continue;
    const colonIdx = trimmed.indexOf(":");
    if (colonIdx <= 0 || colonIdx >= trimmed.length - 1) continue;
    const slug = trimmed.slice(0, colonIdx).trim().toLowerCase();
    const value = trimmed.slice(colonIdx + 1).trim();
    if (!SLUG_PATTERN.test(slug) || !validateValue(value)) continue;
    if (!(slug in result)) {
      count += 1;
    }
    result[slug] = value;
  }

  return result;
}

export function normalizeCompareUnitOverrides(
  raw: string | readonly string[] | undefined,
  maxEntries = 3,
): Record<string, string> {
  return parseSlugPairMap(
    raw,
    (value) => value.length >= 1 && value.length <= 120 && !/[\s,]/.test(value),
    maxEntries,
  );
}

export function normalizeCompareSchemeOverrides(
  raw: string | readonly string[] | undefined,
  maxEntries = 3,
): Record<string, string> {
  return parseSlugPairMap(
    raw,
    (value) => SCHEME_CODE_PATTERN.test(value),
    maxEntries,
  );
}

export function sanitizeCompareOverridesForSlugs(
  overrides: Readonly<Record<string, string>> | undefined,
  allowedSlugs: readonly string[],
  validateValue: (value: string) => boolean,
): Record<string, string> {
  if (!overrides) return {};
  const allowed = new Set(allowedSlugs.map((slug) => slug.trim().toLowerCase()));
  const clean: Record<string, string> = {};
  for (const slug of allowedSlugs) {
    const normalizedSlug = slug.trim().toLowerCase();
    if (!allowed.has(normalizedSlug)) continue;
    const value = (overrides[slug] ?? overrides[normalizedSlug] ?? "").trim();
    if (!value || !validateValue(value)) continue;
    clean[normalizedSlug] = value;
  }
  return clean;
}

export function isValidSchemeCode(value: string): boolean {
  return SCHEME_CODE_PATTERN.test(value);
}

export function isValidUnitOverrideId(value: string): boolean {
  return value.length >= 1 && value.length <= 120 && !/[\s,]/.test(value);
}

function buildEmptyCashflowResult(
  source: ProjectComparisonCashflowSource,
  policyLabel: string | null,
  unit: ProjectComparisonSelectableUnit | null,
  unavailableReason: string,
): ProjectComparisonCashflowResult {
  return {
    source,
    policyLabel,
    schemeCode: null,
    schemeName: null,
    availableSchemes: [],
    unit,
    listedPriceWithVat: null,
    effectivePriceWithVat: null,
    totalPayableWithKpbt: null,
    discountPercentLabel: null,
    primaryEquityRequired: null,
    primaryEquityLabel: null,
    equityUntilHandover: null,
    contractSigningBuyerPercent: null,
    contractSigningMilestoneSource: null,
    earlyPaymentUpfrontPercent: null,
    earlyPaymentIncludesKpbt: false,
    equityNote: null,
    htlsMonths: null,
    htlsRate: null,
    htlsLtvPercent: null,
    floatingInterestRate: null,
    loanTermYears: null,
    postGraceMonthlyPayment: null,
    stressPlus2MonthlyPayment: null,
    estimatedRentMonthly: null,
    netMonthlyRent: null,
    netMonthlyCashflowBase: null,
    presentValueCost: null,
    yearlyEquitySummary: [],
    handoverMonths: null,
    unavailableReason,
  };
}

function selectActiveUnit(
  selectableUnits: readonly ProjectComparisonSelectableUnit[],
  representativeUnitId?: string | null,
  unitOverrideId?: string | null,
): ProjectComparisonSelectableUnit | null {
  if (selectableUnits.length === 0) return null;
  if (unitOverrideId) {
    const matched = selectableUnits.find((item) => item.id === unitOverrideId);
    if (matched) return matched;
  }
  if (representativeUnitId) {
    const rep = selectableUnits.find((item) => item.id === representativeUnitId);
    if (rep) return rep;
  }
  return selectableUnits[0] ?? null;
}

export function resolveComparisonUnitListedPrice(
  unit: ProjectComparisonSelectableUnit | null,
  fallbackTotalPriceMin?: number | null,
): number | null {
  return resolveListedPriceWithVat(unit, fallbackTotalPriceMin);
}

function resolveListedPriceWithVat(
  unit: ProjectComparisonSelectableUnit | null,
  fallbackTotalPriceMin?: number | null,
): number | null {
  if (
    unit &&
    typeof unit.estimatedPrice === "number" &&
    Number.isFinite(unit.estimatedPrice) &&
    unit.estimatedPrice > 0
  ) {
    return Math.round(unit.estimatedPrice);
  }
  if (
    unit &&
    typeof unit.pricePerSqm === "number" &&
    Number.isFinite(unit.pricePerSqm) &&
    unit.pricePerSqm > 0 &&
    typeof unit.areaSqm === "number" &&
    Number.isFinite(unit.areaSqm) &&
    unit.areaSqm > 0
  ) {
    return Math.round(unit.pricePerSqm * unit.areaSqm);
  }
  if (
    typeof fallbackTotalPriceMin === "number" &&
    Number.isFinite(fallbackTotalPriceMin) &&
    fallbackTotalPriceMin > 0
  ) {
    return Math.round(fallbackTotalPriceMin);
  }
  return null;
}

function filterCandidateSchemesForMode(
  schemes: readonly PaymentScheme[],
  paymentMode: ActiveComparePaymentMode,
): PaymentScheme[] {
  if (paymentMode === "early_payment") {
    return schemes.filter((scheme) => scheme.category === "EARLY_PAYMENT");
  }
  if (paymentMode === "installment") {
    return schemes.filter((scheme) => scheme.category === "INSTALLMENT");
  }
  const htlsSchemes = schemes.filter((scheme) => scheme.category === "HTLS_LOAN");
  if (htlsSchemes.length > 0) {
    return htlsSchemes;
  }
  return schemes.filter(
    (scheme) =>
      scheme.category === "CUSTOM" &&
      Boolean(scheme.loanConfig && scheme.loanConfig.htlsMonths > 0),
  );
}

function resolveHandoverOffset(
  scheme: PaymentScheme,
  evaluated: EvaluatedPaymentScheme,
): number {
  const explicitOrder = scheme.installments.find(
    (item) => item.isHandoverMilestone === true,
  )?.order;
  if (explicitOrder !== undefined) {
    const row = evaluated.schedule.find(
      (item) => !item.isDeposit && item.order === explicitOrder,
    );
    if (row) return row.monthOffset;
  }
  return evaluated.schedule.reduce(
    (max, row) => Math.max(max, row.monthOffset),
    0,
  );
}

export interface EvaluatedCandidateScheme {
  scheme: PaymentScheme;
  evaluated: EvaluatedPaymentScheme;
  declarationIndex: number;
}

export function selectSchemeForMode(
  candidates: readonly EvaluatedCandidateScheme[],
  paymentMode: ActiveComparePaymentMode,
  schemeOverrideCode?: string | null,
): EvaluatedCandidateScheme | null {
  if (candidates.length === 0) return null;
  if (schemeOverrideCode) {
    const matched = candidates.find(
      (candidate) => candidate.scheme.code === schemeOverrideCode,
    );
    if (matched) return matched;
  }

  const sorted = [...candidates].sort((a, b) => {
    if (paymentMode === "early_payment") {
      const totalDiff =
        a.evaluated.pricing.totalPayableWithKpbt -
        b.evaluated.pricing.totalPayableWithKpbt;
      if (totalDiff !== 0) return totalDiff;
      const effDiff =
        a.evaluated.pricing.effectivePriceWithVat -
        b.evaluated.pricing.effectivePriceWithVat;
      if (effDiff !== 0) return effDiff;
      return a.declarationIndex - b.declarationIndex;
    }

    if (paymentMode === "installment") {
      const eqA =
        a.evaluated.equityRequiredUntilContract ??
        a.evaluated.equityRequiredUntilHandover;
      const eqB =
        b.evaluated.equityRequiredUntilContract ??
        b.evaluated.equityRequiredUntilHandover;
      if (eqA !== eqB) return eqA - eqB;

      const hoA = resolveHandoverOffset(a.scheme, a.evaluated);
      const hoB = resolveHandoverOffset(b.scheme, b.evaluated);
      if (hoA !== hoB) return hoB - hoA;

      const totalDiff =
        a.evaluated.pricing.totalPayableWithKpbt -
        b.evaluated.pricing.totalPayableWithKpbt;
      if (totalDiff !== 0) return totalDiff;
      return a.declarationIndex - b.declarationIndex;
    }

    // htls_loan: longest HTLS -> highest HTLS LTV -> lowest HTLS rate -> lowest post-grace payment -> declaration order
    const htlsMonthsA = a.evaluated.loan?.htlsMonths ?? -1;
    const htlsMonthsB = b.evaluated.loan?.htlsMonths ?? -1;
    if (htlsMonthsA !== htlsMonthsB) return htlsMonthsB - htlsMonthsA;

    const htlsLtvA = a.evaluated.loan?.htlsLtvPercent ?? -1;
    const htlsLtvB = b.evaluated.loan?.htlsLtvPercent ?? -1;
    if (htlsLtvA !== htlsLtvB) return htlsLtvB - htlsLtvA;

    const htlsRateA = a.evaluated.loan?.htlsRate ?? Number.POSITIVE_INFINITY;
    const htlsRateB = b.evaluated.loan?.htlsRate ?? Number.POSITIVE_INFINITY;
    if (htlsRateA !== htlsRateB) return htlsRateA - htlsRateB;

    const payA =
      a.evaluated.loan?.postGraceBase.monthlyPayment ??
      Number.POSITIVE_INFINITY;
    const payB =
      b.evaluated.loan?.postGraceBase.monthlyPayment ??
      Number.POSITIVE_INFINITY;
    if (payA !== payB) return payA - payB;

    return a.declarationIndex - b.declarationIndex;
  });

  return sorted[0] ?? null;
}

const MISSING_MODE_REASONS: Record<ActiveComparePaymentMode, string> = {
  early_payment: "Chưa có gói trả sớm",
  installment: "Chưa có gói theo tiến độ",
  htls_loan: "Chưa có gói vay HTLS",
};

export function evaluateComparisonItemCashflow(
  input: Readonly<EvaluateComparisonItemCashflowInput>,
): ProjectComparisonCashflowResult {
  const unit = selectActiveUnit(
    input.selectableUnits ?? [],
    input.representativeUnitId,
    input.unitOverrideId,
  );
  const activePolicy = input.policySource?.activePolicy ?? null;
  const financialLabData = input.policySource?.financialLabData ?? null;

  let source: ProjectComparisonCashflowSource = "NONE";
  let policyLabel: string | null = null;
  let resolvedPolicy: ProjectSalesPolicyVersion | null = null;

  if (activePolicy && activePolicy.schemes.length > 0) {
    source = "ACTIVE_POLICY";
    const version = activePolicy.versionCode?.trim();
    policyLabel = version ? `CSBH: ${version}` : activePolicy.title;
    resolvedPolicy = activePolicy;
  } else if (financialLabData) {
    source = "FINANCIAL_LAB";
    policyLabel = "Ước tính sơ bộ (Financial Lab)";
    resolvedPolicy = buildLegacySalesPolicyFromFinancialLab(financialLabData);
  }

  if (!resolvedPolicy || source === "NONE") {
    return buildEmptyCashflowResult(
      "NONE",
      null,
      unit,
      "Chưa đủ dữ liệu dòng tiền",
    );
  }

  const listedPriceWithVat = resolveListedPriceWithVat(
    unit,
    input.fallbackTotalPriceMin,
  );
  if (listedPriceWithVat === null) {
    return buildEmptyCashflowResult(
      source,
      policyLabel,
      unit,
      "Chưa có dữ liệu giá theo căn",
    );
  }

  const candidateSchemes = filterCandidateSchemesForMode(
    resolvedPolicy.schemes,
    input.paymentMode,
  );
  if (candidateSchemes.length === 0) {
    return buildEmptyCashflowResult(
      source,
      policyLabel,
      unit,
      MISSING_MODE_REASONS[input.paymentMode],
    );
  }

  const unitRent =
    unit &&
    typeof unit.estimatedRentMonthly === "number" &&
    Number.isFinite(unit.estimatedRentMonthly) &&
    unit.estimatedRentMonthly > 0
      ? unit.estimatedRentMonthly
      : 0;

  const evaluatedCandidates: EvaluatedCandidateScheme[] = candidateSchemes.map(
    (scheme, declarationIndex) => ({
      scheme,
      declarationIndex,
      evaluated: evaluatePaymentScheme({
        scheme,
        listedPriceWithVat,
        unitType: unit?.unitType ?? null,
        monthlyRent: unitRent,
        opexPercent: UNIT_OPEX_PERCENT,
        opportunityRatePercent:
          resolvedPolicy.defaultParams?.defaultOpportunityRatePercent ?? 6,
        referenceDate: resolvedPolicy.defaultParams?.defaultReferenceDate ?? null,
      }),
    }),
  );

  const eligibleCandidates = evaluatedCandidates.filter(
    (candidate) => candidate.evaluated.isEligible,
  );
  if (eligibleCandidates.length === 0) {
    const firstReason =
      evaluatedCandidates.find((c) => c.evaluated.ineligibleReason)?.evaluated
        .ineligibleReason ?? "Không có gói phù hợp loại căn";
    return buildEmptyCashflowResult(source, policyLabel, unit, firstReason);
  }

  const availableSchemes: ProjectComparisonSelectableScheme[] =
    eligibleCandidates.map(({ scheme }) => ({
      code: scheme.code,
      name: scheme.name,
      shortLabel: scheme.shortLabel ?? null,
      category: scheme.category,
    }));

  const selected = selectSchemeForMode(
    eligibleCandidates,
    input.paymentMode,
    input.schemeOverrideCode,
  );
  if (!selected) {
    return buildEmptyCashflowResult(
      source,
      policyLabel,
      unit,
      MISSING_MODE_REASONS[input.paymentMode],
    );
  }

  const { scheme, evaluated } = selected;
  const { pricing, loan } = evaluated;
  const discountPercent =
    pricing.totalDiscountWithVat > 0 && pricing.listedPriceWithVat > 0
      ? (pricing.totalDiscountWithVat / pricing.listedPriceWithVat) * 100
      : 0;
  const discountPercentLabel =
    discountPercent > 0 ? `-${formatCashflowPercent(discountPercent)}% CK` : null;

  const contractSigningBuyerPercent =
    evaluated.contractSigningBuyerPercent ?? null;
  const contractSigningMilestoneSource =
    evaluated.contractSigningMilestoneSource ?? null;
  const earlyPaymentUpfrontPercent =
    evaluated.earlyPaymentUpfrontPercent ?? null;
  const earlyPaymentIncludesKpbt = Boolean(evaluated.earlyPaymentIncludesKpbt);

  let primaryEquityRequired: number | null;
  let primaryEquityLabel: string;
  let equityNote: string;

  if (input.paymentMode === "early_payment") {
    primaryEquityRequired =
      evaluated.earlyPaymentUpfrontEquity ??
      evaluated.equityRequiredUntilHandover;
    primaryEquityLabel = "Vốn TTS cần sẵn (≤ 60 ngày)";
    const remainingAmount = Math.max(
      0,
      pricing.totalPayableWithKpbt - primaryEquityRequired,
    );
    const kpbtPart = earlyPaymentIncludesKpbt ? " · gồm KPBT" : " · chưa gồm KPBT";
    const pctPart =
      earlyPaymentUpfrontPercent !== null
        ? `${formatCashflowPercent(earlyPaymentUpfrontPercent)}% đóng sớm`
        : "Đóng sớm";
    equityNote =
      remainingAmount > 0
        ? `${pctPart}${kpbtPart} · Còn lại ${formatCashflowBillion(remainingAmount)} đóng sau`
        : `${pctPart}${kpbtPart}`;
  } else {
    primaryEquityRequired =
      evaluated.equityRequiredUntilContract ??
      evaluated.equityRequiredUntilHandover;
    primaryEquityLabel = "Vốn tự có đến ký HĐMB";
    const pctPrefix =
      contractSigningBuyerPercent !== null
        ? `${formatCashflowPercent(contractSigningBuyerPercent)}% ký HĐMB · `
        : "";
    equityNote = `${pctPrefix}Tổng đến bàn giao (gồm KPBT): ${formatCashflowBillion(evaluated.equityRequiredUntilHandover)}`;
  }

  const hasUnitRent = unitRent > 0;
  const estimatedRentMonthly = hasUnitRent ? Math.round(unitRent) : null;
  const netMonthlyRent = hasUnitRent
    ? Math.round(unitRent * (1 - UNIT_OPEX_PERCENT / 100))
    : null;
  const netMonthlyCashflowBase =
    hasUnitRent && loan
      ? Math.round(loan.postGraceBase.netMonthlyCashflow)
      : null;

  const yearlyEquitySummary = evaluated.yearlySummary
    .filter((row) => Number.isFinite(row.buyerAmount) && row.buyerAmount > 0)
    .map((row) => ({
      label: row.label,
      amount: Math.round(row.buyerAmount),
    }));

  return {
    source,
    policyLabel,
    schemeCode: scheme.code,
    schemeName: scheme.name,
    availableSchemes,
    unit,
    listedPriceWithVat: pricing.listedPriceWithVat,
    effectivePriceWithVat: pricing.effectivePriceWithVat,
    totalPayableWithKpbt: pricing.totalPayableWithKpbt,
    discountPercentLabel,
    primaryEquityRequired,
    primaryEquityLabel,
    equityUntilHandover: evaluated.equityRequiredUntilHandover,
    contractSigningBuyerPercent,
    contractSigningMilestoneSource,
    earlyPaymentUpfrontPercent,
    earlyPaymentIncludesKpbt,
    equityNote,
    htlsMonths: loan ? loan.htlsMonths : null,
    htlsRate: loan ? loan.htlsRate : null,
    htlsLtvPercent: loan ? loan.htlsLtvPercent : null,
    floatingInterestRate: loan ? loan.floatingInterestRate : null,
    loanTermYears: loan ? loan.loanTermYears : null,
    postGraceMonthlyPayment: loan
      ? Math.round(loan.postGraceBase.monthlyPayment)
      : null,
    stressPlus2MonthlyPayment: loan
      ? Math.round(loan.postGracePlus2.monthlyPayment)
      : null,
    estimatedRentMonthly,
    netMonthlyRent,
    netMonthlyCashflowBase,
    presentValueCost: Math.round(evaluated.pvCost),
    yearlyEquitySummary,
    handoverMonths: resolveHandoverOffset(scheme, evaluated),
    unavailableReason: null,
  };
}

function findStrictAscWinnerSlug(
  candidates: ReadonlyArray<{ slug: string; value: number }>,
): string | null {
  if (candidates.length < 2) return null;
  const sorted = [...candidates].sort((a, b) => a.value - b.value);
  const first = sorted[0];
  const second = sorted[1];
  if (!first || !second) return null;
  return first.value === second.value ? null : first.slug;
}

export function computeCashflowWinners(
  items: ReadonlyArray<{
    slug: string;
    cashflow: ProjectComparisonCashflowResult | null | undefined;
  }>,
  paymentMode: ComparePaymentMode,
): ProjectComparisonCashflowWinners {
  if (paymentMode === "none") {
    return {
      bestEffectivePriceSlug: null,
      bestEquitySlug: null,
      bestMonthlyPaymentSlug: null,
    };
  }

  const priceCandidates: Array<{ slug: string; value: number }> = [];
  const equityCandidates: Array<{ slug: string; value: number }> = [];
  const monthlyCandidates: Array<{ slug: string; value: number }> = [];

  for (const { slug, cashflow } of items) {
    if (!cashflow || cashflow.unavailableReason) continue;
    if (
      typeof cashflow.totalPayableWithKpbt === "number" &&
      Number.isFinite(cashflow.totalPayableWithKpbt) &&
      cashflow.totalPayableWithKpbt > 0
    ) {
      priceCandidates.push({ slug, value: cashflow.totalPayableWithKpbt });
    }
    if (
      paymentMode !== "early_payment" &&
      typeof cashflow.primaryEquityRequired === "number" &&
      Number.isFinite(cashflow.primaryEquityRequired) &&
      cashflow.primaryEquityRequired > 0
    ) {
      equityCandidates.push({ slug, value: cashflow.primaryEquityRequired });
    }
    if (
      paymentMode === "htls_loan" &&
      typeof cashflow.postGraceMonthlyPayment === "number" &&
      Number.isFinite(cashflow.postGraceMonthlyPayment) &&
      cashflow.postGraceMonthlyPayment > 0
    ) {
      monthlyCandidates.push({ slug, value: cashflow.postGraceMonthlyPayment });
    }
  }

  return {
    bestEffectivePriceSlug: findStrictAscWinnerSlug(priceCandidates),
    bestEquitySlug:
      paymentMode === "early_payment"
        ? null
        : findStrictAscWinnerSlug(equityCandidates),
    bestMonthlyPaymentSlug:
      paymentMode === "htls_loan"
        ? findStrictAscWinnerSlug(monthlyCandidates)
        : null,
  };
}

export function buildCompareSummaryCashflowLine(
  cashflow: ProjectComparisonCashflowResult | null | undefined,
  paymentMode: ComparePaymentMode,
): string | null {
  if (
    paymentMode === "none" ||
    !cashflow ||
    cashflow.unavailableReason ||
    cashflow.primaryEquityRequired === null
  ) {
    return null;
  }

  if (paymentMode === "htls_loan") {
    const parts = [`HĐMB ${formatCashflowBillion(cashflow.primaryEquityRequired)}`];
    if (cashflow.htlsMonths !== null && cashflow.htlsMonths > 0) {
      parts.push(
        `HTLS ${formatCashflowPercent(cashflow.htlsRate ?? 0)}% ${cashflow.htlsMonths}th`,
      );
    }
    if (cashflow.postGraceMonthlyPayment !== null) {
      parts.push(
        `Sau ưu đãi ${formatCashflowMonthlyMillions(cashflow.postGraceMonthlyPayment, true)}`,
      );
    }
    return parts.join(" · ");
  }

  if (paymentMode === "installment") {
    const parts = [`HĐMB ${formatCashflowBillion(cashflow.primaryEquityRequired)}`];
    if (cashflow.equityUntilHandover !== null) {
      parts.push(`Bàn giao ${formatCashflowBillion(cashflow.equityUntilHandover)}`);
    }
    return parts.join(" · ");
  }

  const pct =
    cashflow.earlyPaymentUpfrontPercent !== null
      ? ` (${formatCashflowPercent(cashflow.earlyPaymentUpfrontPercent)}%${cashflow.earlyPaymentIncludesKpbt ? " + KPBT" : ""})`
      : "";
  return `TTS cần sẵn ${formatCashflowBillion(cashflow.primaryEquityRequired)}${pct}`;
}
