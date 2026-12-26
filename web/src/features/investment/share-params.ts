import { clampRounded } from "@/features/investment/amortization";
import type { BankLtvCapOption } from "@/features/investment/reverse-budget";
import type { ProjectPaymentOptionKey } from "@/features/investment/payment-comparison";
import { formatCompactVnd } from "@/lib/format";

export type AnalysisMode = "forward" | "reverse";

export interface AnalysisShareState {
  mode: AnalysisMode;
  price: number;
  loan: number;
  rate: number;
  term: number;
  rent: number;
  equity: number;
  cap: number;
  buffer: boolean;
  maxLtv: BankLtvCapOption;
  ref?: string;
}

export type AnalysisSearchParamsInput =
  | URLSearchParams
  | Record<string, string | string[] | undefined>
  | null
  | undefined;

export const ANALYSIS_PARAM_BOUNDS = {
  price: { min: 1_500_000_000, max: 150_000_000_000, default: 18_000_000_000 },
  loan: { min: 0, max: 80, default: 50 },
  rate: { min: 5, max: 15, defaultForward: 8.5, defaultReverse: 11 },
  term: { min: 5, max: 35, default: 20 },
  rent: { min: 0, max: 250_000_000, defaultReverse: 0 },
  equity: { min: 500_000_000, max: 50_000_000_000, default: 6_000_000_000 },
  cap: { min: 0, max: 200_000_000, default: 40_000_000 },
  refMaxLength: 80,
} as const;

const DEFAULT_RENT_TIERS = [
  { minPrice: 45_000_000_000, rent: 115_000_000 },
  { minPrice: 15_000_000_000, rent: 55_000_000 },
  { minPrice: 9_000_000_000, rent: 40_000_000 },
  { minPrice: 6_000_000_000, rent: 24_000_000 },
  { minPrice: 4_500_000_000, rent: 16_000_000 },
] as const;

export function resolveDefaultRentForPrice(price: number): number {
  const matched = DEFAULT_RENT_TIERS.find((tier) => price >= tier.minPrice);
  return matched ? matched.rent : 12_000_000;
}

function readSearchParamValue(
  params: AnalysisSearchParamsInput,
  key: string,
): string | undefined {
  if (!params) return undefined;
  if (params instanceof URLSearchParams) {
    return params.get(key) ?? undefined;
  }
  const value = params[key];
  return Array.isArray(value) ? value[0] : value;
}

function parseClampedParamNumber(
  raw: string | undefined,
  min: number,
  max: number,
  fallback: number,
  decimals = 0,
): number {
  if (raw === undefined || raw.trim() === "") return fallback;
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) return fallback;
  return clampRounded(parsed, min, max, decimals);
}

function sanitizeAnalysisRef(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const normalized = raw.replace(/\s+/g, " ").trim();
  if (!normalized) return undefined;
  return normalized.slice(0, ANALYSIS_PARAM_BOUNDS.refMaxLength);
}

export function parseAnalysisSearchParams(
  params: AnalysisSearchParamsInput,
): AnalysisShareState {
  const rawMode = readSearchParamValue(params, "mode");
  const mode: AnalysisMode = rawMode === "reverse" ? "reverse" : "forward";

  const price = parseClampedParamNumber(
    readSearchParamValue(params, "price"),
    ANALYSIS_PARAM_BOUNDS.price.min,
    ANALYSIS_PARAM_BOUNDS.price.max,
    ANALYSIS_PARAM_BOUNDS.price.default,
  );
  const loan = parseClampedParamNumber(
    readSearchParamValue(params, "loan"),
    ANALYSIS_PARAM_BOUNDS.loan.min,
    ANALYSIS_PARAM_BOUNDS.loan.max,
    ANALYSIS_PARAM_BOUNDS.loan.default,
  );
  const rate = parseClampedParamNumber(
    readSearchParamValue(params, "rate"),
    ANALYSIS_PARAM_BOUNDS.rate.min,
    ANALYSIS_PARAM_BOUNDS.rate.max,
    mode === "reverse"
      ? ANALYSIS_PARAM_BOUNDS.rate.defaultReverse
      : ANALYSIS_PARAM_BOUNDS.rate.defaultForward,
    1,
  );
  const term = parseClampedParamNumber(
    readSearchParamValue(params, "term"),
    ANALYSIS_PARAM_BOUNDS.term.min,
    ANALYSIS_PARAM_BOUNDS.term.max,
    ANALYSIS_PARAM_BOUNDS.term.default,
  );
  const defaultRent =
    mode === "reverse"
      ? ANALYSIS_PARAM_BOUNDS.rent.defaultReverse
      : resolveDefaultRentForPrice(price);
  const rent = parseClampedParamNumber(
    readSearchParamValue(params, "rent"),
    ANALYSIS_PARAM_BOUNDS.rent.min,
    ANALYSIS_PARAM_BOUNDS.rent.max,
    defaultRent,
  );
  const equity = parseClampedParamNumber(
    readSearchParamValue(params, "equity"),
    ANALYSIS_PARAM_BOUNDS.equity.min,
    ANALYSIS_PARAM_BOUNDS.equity.max,
    ANALYSIS_PARAM_BOUNDS.equity.default,
  );
  const cap = parseClampedParamNumber(
    readSearchParamValue(params, "cap"),
    ANALYSIS_PARAM_BOUNDS.cap.min,
    ANALYSIS_PARAM_BOUNDS.cap.max,
    ANALYSIS_PARAM_BOUNDS.cap.default,
  );
  const rawBuffer = readSearchParamValue(params, "buffer");
  const buffer = rawBuffer !== "0" && rawBuffer !== "false";
  const rawMaxLtv = readSearchParamValue(params, "maxLtv");
  const maxLtv: BankLtvCapOption = rawMaxLtv === "80" ? 80 : 70;
  const ref = sanitizeAnalysisRef(readSearchParamValue(params, "ref"));

  return {
    mode,
    price,
    loan,
    rate,
    term,
    rent,
    equity,
    cap,
    buffer,
    maxLtv,
    ...(ref ? { ref } : {}),
  };
}

export function buildAnalysisSharePath(
  state: Readonly<Partial<AnalysisShareState>>,
): string {
  const mode: AnalysisMode = state.mode === "reverse" ? "reverse" : "forward";
  const search = new URLSearchParams();
  search.set("mode", mode);

  const term = clampRounded(
    state.term ?? ANALYSIS_PARAM_BOUNDS.term.default,
    ANALYSIS_PARAM_BOUNDS.term.min,
    ANALYSIS_PARAM_BOUNDS.term.max,
  );
  const rate = clampRounded(
    state.rate ??
      (mode === "reverse"
        ? ANALYSIS_PARAM_BOUNDS.rate.defaultReverse
        : ANALYSIS_PARAM_BOUNDS.rate.defaultForward),
    ANALYSIS_PARAM_BOUNDS.rate.min,
    ANALYSIS_PARAM_BOUNDS.rate.max,
    1,
  );

  if (mode === "reverse") {
    const equity = clampRounded(
      state.equity ?? ANALYSIS_PARAM_BOUNDS.equity.default,
      ANALYSIS_PARAM_BOUNDS.equity.min,
      ANALYSIS_PARAM_BOUNDS.equity.max,
    );
    const cap = clampRounded(
      state.cap ?? ANALYSIS_PARAM_BOUNDS.cap.default,
      ANALYSIS_PARAM_BOUNDS.cap.min,
      ANALYSIS_PARAM_BOUNDS.cap.max,
    );
    const rent = clampRounded(
      state.rent ?? ANALYSIS_PARAM_BOUNDS.rent.defaultReverse,
      ANALYSIS_PARAM_BOUNDS.rent.min,
      ANALYSIS_PARAM_BOUNDS.rent.max,
    );
    search.set("equity", String(equity));
    search.set("cap", String(cap));
    search.set("rate", String(rate));
    search.set("term", String(term));
    if (rent > 0) {
      search.set("rent", String(rent));
    }
    if (state.buffer === false) {
      search.set("buffer", "0");
    }
    if (state.maxLtv === 80) {
      search.set("maxLtv", "80");
    }
  } else {
    const price = clampRounded(
      state.price ?? ANALYSIS_PARAM_BOUNDS.price.default,
      ANALYSIS_PARAM_BOUNDS.price.min,
      ANALYSIS_PARAM_BOUNDS.price.max,
    );
    const loan = clampRounded(
      state.loan ?? ANALYSIS_PARAM_BOUNDS.loan.default,
      ANALYSIS_PARAM_BOUNDS.loan.min,
      ANALYSIS_PARAM_BOUNDS.loan.max,
    );
    const rent = clampRounded(
      state.rent ?? resolveDefaultRentForPrice(price),
      ANALYSIS_PARAM_BOUNDS.rent.min,
      ANALYSIS_PARAM_BOUNDS.rent.max,
    );
    search.set("price", String(price));
    search.set("loan", String(loan));
    search.set("rate", String(rate));
    search.set("term", String(term));
    search.set("rent", String(rent));
  }

  const ref = sanitizeAnalysisRef(state.ref);
  if (ref) {
    search.set("ref", ref);
  }

  return `/analysis?${search.toString()}`;
}

export type FinancialLabLoanEvaluationMode = "EARLY_PAYOFF" | "FULL_TERM";

export type FinancialLabMode = "payment" | "stress" | "living";

export interface FinancialLabShareScenario {
  propertyPrice: number;
  monthlyRent: number;
  ltvPercent: number;
  gracePeriodMonths: number;
  floatingInterestRate: number;
  loanTermYears: number;
  earlyDiscountPercent: number;
  operatingCostPercent: number;
  selectedOption: ProjectPaymentOptionKey;
  unitId?: string;
  policyVersion?: string;
  schemeCode?: string;
  opportunityRatePercent?: number;
  loanEvaluationMode?: FinancialLabLoanEvaluationMode;
  labMode?: FinancialLabMode;
  maxEquityBudget?: number | null;
  maxMonthlyPaymentBudget?: number | null;
}

export interface FinancialLabSharePathOptions {
  tabSlug?: string;
  queryParam?: string;
}

export interface FinancialLabShareSummaryInput {
  projectName?: string;
  unitLabel?: string;
  propertyPrice: number;
  ltvPercent: number;
  gracePeriodMonths: number;
  floatingInterestRate: number;
  loanTermYears: number;
  postGraceMonthlyPayment: number;
  stress2MonthlyNet: number;
  stress2MonthlyPayment?: number;
  includeRentOffset?: boolean;
  shareUrl?: string;
}

/** @deprecated Use `FinancialLabShareSummaryInput` instead. */
export type FinancialLabZaloSummaryInput = FinancialLabShareSummaryInput;

export const FINANCIAL_LAB_QUERY_KEYS = {
  propertyPrice: "flPrice",
  monthlyRent: "flRent",
  ltvPercent: "flLtv",
  gracePeriodMonths: "flGrace",
  floatingInterestRate: "flFloat",
  loanTermYears: "flTerm",
  earlyDiscountPercent: "flDisc",
  operatingCostPercent: "flOp",
  selectedOption: "flOpt",
  unitId: "unitId",
  policyVersion: "pv",
  schemeCode: "flScheme",
  opportunityRatePercent: "flOpp",
  loanEvaluationMode: "flLoanMode",
  labMode: "flTab",
  maxEquityBudget: "flMaxEq",
  maxMonthlyPaymentBudget: "flMaxPay",
} as const;

export const FINANCIAL_LAB_PARAM_BOUNDS = {
  propertyPrice: { min: 0, max: 500_000_000_000 },
  monthlyRent: { min: 0, max: 2_000_000_000 },
  ltvPercent: { min: 0, max: 100 },
  gracePeriodMonths: { min: 0, max: 120 },
  floatingInterestRate: { min: 0, max: 30 },
  loanTermYears: { min: 1, max: 40 },
  earlyDiscountPercent: { min: 0, max: 50 },
  operatingCostPercent: { min: 0, max: 80 },
  opportunityRatePercent: { min: 0, max: 30 },
  maxEquityBudget: { min: 0, max: 500_000_000_000 },
  maxMonthlyPaymentBudget: { min: 0, max: 2_000_000_000 },
  unitIdMaxLength: 120,
  policyVersionMaxLength: 64,
  schemeCodeMaxLength: 64,
} as const;

function parseOptionalPositiveBudget(
  raw: string | undefined,
  max: number,
  fallback: number | null | undefined,
): number | undefined {
  const resolveFallback = () => {
    if (
      typeof fallback === "number" &&
      Number.isFinite(fallback) &&
      fallback > 0
    ) {
      return clampRounded(fallback, 0, max);
    }
    return undefined;
  };
  if (raw === undefined || raw.trim() === "") {
    return resolveFallback();
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed) || parsed <= 0) {
    return undefined;
  }
  return clampRounded(parsed, 0, max);
}

function sanitizeCodeParam(
  raw: string | undefined,
  maxLength: number,
  pattern: RegExp,
): string | undefined {
  if (!raw) return undefined;
  const normalized = raw.trim();
  if (!normalized || !pattern.test(normalized)) return undefined;
  return normalized.slice(0, maxLength);
}

function parseOptionalOpportunityRate(
  raw: string | undefined,
  fallback: number | undefined,
): number | undefined {
  if (raw === undefined || raw.trim() === "") {
    return typeof fallback === "number" && Number.isFinite(fallback)
      ? clampRounded(
          fallback,
          FINANCIAL_LAB_PARAM_BOUNDS.opportunityRatePercent.min,
          FINANCIAL_LAB_PARAM_BOUNDS.opportunityRatePercent.max,
          1,
        )
      : undefined;
  }
  const parsed = Number(raw);
  if (!Number.isFinite(parsed)) {
    return typeof fallback === "number" && Number.isFinite(fallback)
      ? clampRounded(
          fallback,
          FINANCIAL_LAB_PARAM_BOUNDS.opportunityRatePercent.min,
          FINANCIAL_LAB_PARAM_BOUNDS.opportunityRatePercent.max,
          1,
        )
      : undefined;
  }
  return clampRounded(
    parsed,
    FINANCIAL_LAB_PARAM_BOUNDS.opportunityRatePercent.min,
    FINANCIAL_LAB_PARAM_BOUNDS.opportunityRatePercent.max,
    1,
  );
}

function parseOptionalLoanEvaluationMode(
  raw: string | undefined,
  fallback: FinancialLabLoanEvaluationMode | undefined,
): FinancialLabLoanEvaluationMode | undefined {
  if (raw !== undefined && raw.trim() !== "") {
    const normalized = raw.trim().toUpperCase();
    if (normalized === "EARLY_PAYOFF") return "EARLY_PAYOFF";
    if (normalized === "FULL_TERM") return "FULL_TERM";
  }
  if (fallback === "EARLY_PAYOFF" || fallback === "FULL_TERM") return fallback;
  return undefined;
}

function isFinancialLabMode(value: unknown): value is FinancialLabMode {
  return value === "payment" || value === "stress" || value === "living";
}

function parseOptionalFinancialLabMode(
  raw: string | undefined,
  fallback: FinancialLabMode | undefined,
): FinancialLabMode | undefined {
  if (raw !== undefined && raw.trim() !== "") {
    const normalized = raw.trim().toLowerCase();
    if (isFinancialLabMode(normalized)) return normalized;
  }
  if (isFinancialLabMode(fallback)) return fallback;
  return undefined;
}

function sanitizeUnitId(raw: string | undefined): string | undefined {
  if (!raw) return undefined;
  const normalized = raw.trim();
  if (!normalized) return undefined;
  return normalized.slice(0, FINANCIAL_LAB_PARAM_BOUNDS.unitIdMaxLength);
}

function parseFinancialLabOption(
  raw: string | undefined,
  fallback: ProjectPaymentOptionKey,
): ProjectPaymentOptionKey {
  if (!raw) return fallback;
  const normalized = raw.trim().toLowerCase();
  if (normalized === "htls_loan" || normalized === "htls") return "htls_loan";
  if (normalized === "installment" || normalized === "progress") {
    return "installment";
  }
  if (normalized === "early_payment" || normalized === "early") {
    return "early_payment";
  }
  return fallback;
}

function clampFinancialLabScenario(
  scenario: Readonly<FinancialLabShareScenario>,
): FinancialLabShareScenario {
  const loanTermYears = clampRounded(
    scenario.loanTermYears,
    FINANCIAL_LAB_PARAM_BOUNDS.loanTermYears.min,
    FINANCIAL_LAB_PARAM_BOUNDS.loanTermYears.max,
  );
  const maxGraceMonths = Math.min(
    FINANCIAL_LAB_PARAM_BOUNDS.gracePeriodMonths.max,
    loanTermYears * 12,
  );
  const unitId = sanitizeUnitId(scenario.unitId);
  const policyVersion = sanitizeCodeParam(
    scenario.policyVersion,
    FINANCIAL_LAB_PARAM_BOUNDS.policyVersionMaxLength,
    /^[a-zA-Z0-9._-]+$/,
  );
  const schemeCode = sanitizeCodeParam(
    scenario.schemeCode,
    FINANCIAL_LAB_PARAM_BOUNDS.schemeCodeMaxLength,
    /^[a-zA-Z0-9_-]+$/,
  );
  const opportunityRatePercent =
    typeof scenario.opportunityRatePercent === "number" &&
    Number.isFinite(scenario.opportunityRatePercent)
      ? clampRounded(
          scenario.opportunityRatePercent,
          FINANCIAL_LAB_PARAM_BOUNDS.opportunityRatePercent.min,
          FINANCIAL_LAB_PARAM_BOUNDS.opportunityRatePercent.max,
          1,
        )
      : undefined;
  const loanEvaluationMode =
    scenario.loanEvaluationMode === "EARLY_PAYOFF" ||
    scenario.loanEvaluationMode === "FULL_TERM"
      ? scenario.loanEvaluationMode
      : undefined;
  const labMode = isFinancialLabMode(scenario.labMode)
    ? scenario.labMode
    : undefined;
  const maxEquityBudget = parseOptionalPositiveBudget(
    undefined,
    FINANCIAL_LAB_PARAM_BOUNDS.maxEquityBudget.max,
    scenario.maxEquityBudget,
  );
  const maxMonthlyPaymentBudget = parseOptionalPositiveBudget(
    undefined,
    FINANCIAL_LAB_PARAM_BOUNDS.maxMonthlyPaymentBudget.max,
    scenario.maxMonthlyPaymentBudget,
  );

  return {
    propertyPrice: clampRounded(
      scenario.propertyPrice,
      FINANCIAL_LAB_PARAM_BOUNDS.propertyPrice.min,
      FINANCIAL_LAB_PARAM_BOUNDS.propertyPrice.max,
    ),
    monthlyRent: clampRounded(
      scenario.monthlyRent,
      FINANCIAL_LAB_PARAM_BOUNDS.monthlyRent.min,
      FINANCIAL_LAB_PARAM_BOUNDS.monthlyRent.max,
    ),
    ltvPercent: clampRounded(
      scenario.ltvPercent,
      FINANCIAL_LAB_PARAM_BOUNDS.ltvPercent.min,
      FINANCIAL_LAB_PARAM_BOUNDS.ltvPercent.max,
    ),
    gracePeriodMonths: clampRounded(
      scenario.gracePeriodMonths,
      FINANCIAL_LAB_PARAM_BOUNDS.gracePeriodMonths.min,
      maxGraceMonths,
    ),
    floatingInterestRate: clampRounded(
      scenario.floatingInterestRate,
      FINANCIAL_LAB_PARAM_BOUNDS.floatingInterestRate.min,
      FINANCIAL_LAB_PARAM_BOUNDS.floatingInterestRate.max,
      1,
    ),
    loanTermYears,
    earlyDiscountPercent: clampRounded(
      scenario.earlyDiscountPercent,
      FINANCIAL_LAB_PARAM_BOUNDS.earlyDiscountPercent.min,
      FINANCIAL_LAB_PARAM_BOUNDS.earlyDiscountPercent.max,
      1,
    ),
    operatingCostPercent: clampRounded(
      scenario.operatingCostPercent,
      FINANCIAL_LAB_PARAM_BOUNDS.operatingCostPercent.min,
      FINANCIAL_LAB_PARAM_BOUNDS.operatingCostPercent.max,
    ),
    selectedOption: parseFinancialLabOption(
      scenario.selectedOption,
      "htls_loan",
    ),
    ...(unitId ? { unitId } : {}),
    ...(policyVersion ? { policyVersion } : {}),
    ...(schemeCode ? { schemeCode } : {}),
    ...(opportunityRatePercent !== undefined
      ? { opportunityRatePercent }
      : {}),
    ...(loanEvaluationMode ? { loanEvaluationMode } : {}),
    ...(labMode ? { labMode } : {}),
    ...(maxEquityBudget !== undefined ? { maxEquityBudget } : {}),
    ...(maxMonthlyPaymentBudget !== undefined
      ? { maxMonthlyPaymentBudget }
      : {}),
  };
}

export function parseFinancialLabSearchParams(
  searchParams: AnalysisSearchParamsInput,
  defaults: Readonly<FinancialLabShareScenario>,
): FinancialLabShareScenario {
  const safeDefaults = clampFinancialLabScenario(defaults);

  const loanTermYears = parseClampedParamNumber(
    readSearchParamValue(searchParams, FINANCIAL_LAB_QUERY_KEYS.loanTermYears),
    FINANCIAL_LAB_PARAM_BOUNDS.loanTermYears.min,
    FINANCIAL_LAB_PARAM_BOUNDS.loanTermYears.max,
    safeDefaults.loanTermYears,
  );
  const maxGraceMonths = Math.min(
    FINANCIAL_LAB_PARAM_BOUNDS.gracePeriodMonths.max,
    loanTermYears * 12,
  );

  const propertyPrice = parseClampedParamNumber(
    readSearchParamValue(searchParams, FINANCIAL_LAB_QUERY_KEYS.propertyPrice),
    FINANCIAL_LAB_PARAM_BOUNDS.propertyPrice.min,
    FINANCIAL_LAB_PARAM_BOUNDS.propertyPrice.max,
    safeDefaults.propertyPrice,
  );
  const monthlyRent = parseClampedParamNumber(
    readSearchParamValue(searchParams, FINANCIAL_LAB_QUERY_KEYS.monthlyRent),
    FINANCIAL_LAB_PARAM_BOUNDS.monthlyRent.min,
    FINANCIAL_LAB_PARAM_BOUNDS.monthlyRent.max,
    safeDefaults.monthlyRent,
  );
  const ltvPercent = parseClampedParamNumber(
    readSearchParamValue(searchParams, FINANCIAL_LAB_QUERY_KEYS.ltvPercent),
    FINANCIAL_LAB_PARAM_BOUNDS.ltvPercent.min,
    FINANCIAL_LAB_PARAM_BOUNDS.ltvPercent.max,
    safeDefaults.ltvPercent,
  );
  const gracePeriodMonths = parseClampedParamNumber(
    readSearchParamValue(
      searchParams,
      FINANCIAL_LAB_QUERY_KEYS.gracePeriodMonths,
    ),
    FINANCIAL_LAB_PARAM_BOUNDS.gracePeriodMonths.min,
    maxGraceMonths,
    Math.min(safeDefaults.gracePeriodMonths, maxGraceMonths),
  );
  const floatingInterestRate = parseClampedParamNumber(
    readSearchParamValue(
      searchParams,
      FINANCIAL_LAB_QUERY_KEYS.floatingInterestRate,
    ),
    FINANCIAL_LAB_PARAM_BOUNDS.floatingInterestRate.min,
    FINANCIAL_LAB_PARAM_BOUNDS.floatingInterestRate.max,
    safeDefaults.floatingInterestRate,
    1,
  );
  const earlyDiscountPercent = parseClampedParamNumber(
    readSearchParamValue(
      searchParams,
      FINANCIAL_LAB_QUERY_KEYS.earlyDiscountPercent,
    ),
    FINANCIAL_LAB_PARAM_BOUNDS.earlyDiscountPercent.min,
    FINANCIAL_LAB_PARAM_BOUNDS.earlyDiscountPercent.max,
    safeDefaults.earlyDiscountPercent,
    1,
  );
  const operatingCostPercent = parseClampedParamNumber(
    readSearchParamValue(
      searchParams,
      FINANCIAL_LAB_QUERY_KEYS.operatingCostPercent,
    ),
    FINANCIAL_LAB_PARAM_BOUNDS.operatingCostPercent.min,
    FINANCIAL_LAB_PARAM_BOUNDS.operatingCostPercent.max,
    safeDefaults.operatingCostPercent,
  );
  const selectedOption = parseFinancialLabOption(
    readSearchParamValue(searchParams, FINANCIAL_LAB_QUERY_KEYS.selectedOption),
    safeDefaults.selectedOption,
  );
  const unitId =
    sanitizeUnitId(
      readSearchParamValue(searchParams, FINANCIAL_LAB_QUERY_KEYS.unitId),
    ) ?? safeDefaults.unitId;
  const policyVersion =
    sanitizeCodeParam(
      readSearchParamValue(
        searchParams,
        FINANCIAL_LAB_QUERY_KEYS.policyVersion,
      ),
      FINANCIAL_LAB_PARAM_BOUNDS.policyVersionMaxLength,
      /^[a-zA-Z0-9._-]+$/,
    ) ?? safeDefaults.policyVersion;
  const schemeCode =
    sanitizeCodeParam(
      readSearchParamValue(searchParams, FINANCIAL_LAB_QUERY_KEYS.schemeCode),
      FINANCIAL_LAB_PARAM_BOUNDS.schemeCodeMaxLength,
      /^[a-zA-Z0-9_-]+$/,
    ) ?? safeDefaults.schemeCode;
  const opportunityRatePercent = parseOptionalOpportunityRate(
    readSearchParamValue(
      searchParams,
      FINANCIAL_LAB_QUERY_KEYS.opportunityRatePercent,
    ),
    safeDefaults.opportunityRatePercent,
  );
  const loanEvaluationMode = parseOptionalLoanEvaluationMode(
    readSearchParamValue(
      searchParams,
      FINANCIAL_LAB_QUERY_KEYS.loanEvaluationMode,
    ),
    safeDefaults.loanEvaluationMode,
  );
  const labMode = parseOptionalFinancialLabMode(
    readSearchParamValue(searchParams, FINANCIAL_LAB_QUERY_KEYS.labMode),
    safeDefaults.labMode,
  );
  const maxEquityBudget = parseOptionalPositiveBudget(
    readSearchParamValue(
      searchParams,
      FINANCIAL_LAB_QUERY_KEYS.maxEquityBudget,
    ),
    FINANCIAL_LAB_PARAM_BOUNDS.maxEquityBudget.max,
    safeDefaults.maxEquityBudget,
  );
  const maxMonthlyPaymentBudget = parseOptionalPositiveBudget(
    readSearchParamValue(
      searchParams,
      FINANCIAL_LAB_QUERY_KEYS.maxMonthlyPaymentBudget,
    ),
    FINANCIAL_LAB_PARAM_BOUNDS.maxMonthlyPaymentBudget.max,
    safeDefaults.maxMonthlyPaymentBudget,
  );

  return {
    propertyPrice,
    monthlyRent,
    ltvPercent,
    gracePeriodMonths,
    floatingInterestRate,
    loanTermYears,
    earlyDiscountPercent,
    operatingCostPercent,
    selectedOption,
    ...(unitId ? { unitId } : {}),
    ...(policyVersion ? { policyVersion } : {}),
    ...(schemeCode ? { schemeCode } : {}),
    ...(opportunityRatePercent !== undefined
      ? { opportunityRatePercent }
      : {}),
    ...(loanEvaluationMode ? { loanEvaluationMode } : {}),
    ...(labMode ? { labMode } : {}),
    ...(maxEquityBudget !== undefined ? { maxEquityBudget } : {}),
    ...(maxMonthlyPaymentBudget !== undefined
      ? { maxMonthlyPaymentBudget }
      : {}),
  };
}

export function buildFinancialLabSharePath(
  basePath: string,
  scenario: Readonly<FinancialLabShareScenario>,
  options?: FinancialLabSharePathOptions,
): string {
  const clamped = clampFinancialLabScenario(scenario);
  const rawPath = basePath.split(/[?#]/)[0]?.trim() || "/";
  const normalizedPath = rawPath.startsWith("/") ? rawPath : `/${rawPath}`;

  const queryParam = options?.queryParam?.trim() || "tab";
  const tabSlug =
    options?.tabSlug === undefined ? "financial-lab" : options.tabSlug.trim();

  const search = new URLSearchParams();
  if (tabSlug) {
    search.set(queryParam, tabSlug);
  }
  if (clamped.unitId) {
    search.set(FINANCIAL_LAB_QUERY_KEYS.unitId, clamped.unitId);
  }
  search.set(
    FINANCIAL_LAB_QUERY_KEYS.propertyPrice,
    String(clamped.propertyPrice),
  );
  search.set(FINANCIAL_LAB_QUERY_KEYS.monthlyRent, String(clamped.monthlyRent));
  search.set(FINANCIAL_LAB_QUERY_KEYS.ltvPercent, String(clamped.ltvPercent));
  search.set(
    FINANCIAL_LAB_QUERY_KEYS.gracePeriodMonths,
    String(clamped.gracePeriodMonths),
  );
  search.set(
    FINANCIAL_LAB_QUERY_KEYS.floatingInterestRate,
    String(clamped.floatingInterestRate),
  );
  search.set(
    FINANCIAL_LAB_QUERY_KEYS.loanTermYears,
    String(clamped.loanTermYears),
  );
  search.set(
    FINANCIAL_LAB_QUERY_KEYS.earlyDiscountPercent,
    String(clamped.earlyDiscountPercent),
  );
  search.set(
    FINANCIAL_LAB_QUERY_KEYS.operatingCostPercent,
    String(clamped.operatingCostPercent),
  );
  search.set(FINANCIAL_LAB_QUERY_KEYS.selectedOption, clamped.selectedOption);
  if (clamped.policyVersion) {
    search.set(FINANCIAL_LAB_QUERY_KEYS.policyVersion, clamped.policyVersion);
  }
  if (clamped.schemeCode) {
    search.set(FINANCIAL_LAB_QUERY_KEYS.schemeCode, clamped.schemeCode);
  }
  if (clamped.opportunityRatePercent !== undefined) {
    search.set(
      FINANCIAL_LAB_QUERY_KEYS.opportunityRatePercent,
      String(clamped.opportunityRatePercent),
    );
  }
  if (clamped.loanEvaluationMode) {
    search.set(
      FINANCIAL_LAB_QUERY_KEYS.loanEvaluationMode,
      clamped.loanEvaluationMode,
    );
  }
  if (clamped.labMode === "stress" || clamped.labMode === "living") {
    search.set(FINANCIAL_LAB_QUERY_KEYS.labMode, clamped.labMode);
  }
  if (
    typeof clamped.maxEquityBudget === "number" &&
    clamped.maxEquityBudget > 0
  ) {
    search.set(
      FINANCIAL_LAB_QUERY_KEYS.maxEquityBudget,
      String(clamped.maxEquityBudget),
    );
  }
  if (
    typeof clamped.maxMonthlyPaymentBudget === "number" &&
    clamped.maxMonthlyPaymentBudget > 0
  ) {
    search.set(
      FINANCIAL_LAB_QUERY_KEYS.maxMonthlyPaymentBudget,
      String(clamped.maxMonthlyPaymentBudget),
    );
  }

  return `${normalizedPath}?${search.toString()}`;
}

export function buildFinancialLabShareSummary(
  input: Readonly<FinancialLabShareSummaryInput>,
): string {
  const safePrice = Math.max(
    0,
    Number.isFinite(input.propertyPrice) ? input.propertyPrice : 0,
  );
  const safeLtv = clampRounded(
    input.ltvPercent,
    FINANCIAL_LAB_PARAM_BOUNDS.ltvPercent.min,
    FINANCIAL_LAB_PARAM_BOUNDS.ltvPercent.max,
  );
  const safeGrace = clampRounded(
    input.gracePeriodMonths,
    FINANCIAL_LAB_PARAM_BOUNDS.gracePeriodMonths.min,
    FINANCIAL_LAB_PARAM_BOUNDS.gracePeriodMonths.max,
  );
  const safeFloat = clampRounded(
    input.floatingInterestRate,
    FINANCIAL_LAB_PARAM_BOUNDS.floatingInterestRate.min,
    FINANCIAL_LAB_PARAM_BOUNDS.floatingInterestRate.max,
    1,
  );
  const safeTerm = clampRounded(
    input.loanTermYears,
    FINANCIAL_LAB_PARAM_BOUNDS.loanTermYears.min,
    FINANCIAL_LAB_PARAM_BOUNDS.loanTermYears.max,
  );
  const safePostGracePayment = Math.max(
    0,
    Number.isFinite(input.postGraceMonthlyPayment)
      ? input.postGraceMonthlyPayment
      : 0,
  );
  const safeStress2Net = Number.isFinite(input.stress2MonthlyNet)
    ? input.stress2MonthlyNet
    : 0;
  const includeRentOffset = input.includeRentOffset ?? true;
  const safeStress2Payment = Math.max(
    0,
    Number.isFinite(input.stress2MonthlyPayment)
      ? (input.stress2MonthlyPayment as number)
      : Math.abs(safeStress2Net),
  );

  const projectName = input.projectName?.trim();
  const unitLabel = input.unitLabel?.trim();
  const subjectParts = [projectName, unitLabel].filter(Boolean);
  const headerSuffix =
    subjectParts.length > 0 ? ` — ${subjectParts.join(" · ")}` : "";

  const equityAmount = Math.max(0, safePrice * (1 - safeLtv / 100));
  const stress2Rate = (safeFloat + 2).toFixed(1);
  const stress2Label = !includeRentOffset
    ? safeStress2Payment > 0
      ? `trả ${formatCompactVnd(safeStress2Payment)}/tháng`
      : "0 đ/tháng"
    : safeStress2Net < 0
      ? `bù ${formatCompactVnd(Math.abs(safeStress2Net))}/tháng`
      : safeStress2Net > 0
        ? `dương +${formatCompactVnd(safeStress2Net)}/tháng`
        : "tự cân bằng";

  const lines = [
    `[Hồ Sơ Chung Cư] Bài toán dòng tiền dự án${headerSuffix}`,
    `• Giá căn: ${formatCompactVnd(safePrice)} · Vay HTLS ${safeLtv}% (Vốn tự có ${formatCompactVnd(equityAmount)})`,
    `• Ân hạn ${safeGrace} tháng · Thả nổi ${safeFloat.toFixed(1)}%/năm (${safeTerm} năm)`,
    `• Sau ân hạn: trả ${formatCompactVnd(safePostGracePayment)}/tháng · Stress +2% (${stress2Rate}%): ${stress2Label}`,
  ];

  const trimmedUrl = input.shareUrl?.trim();
  if (trimmedUrl) {
    lines.push(`Xem kịch bản chi tiết: ${trimmedUrl}`);
  }

  return lines.join("\n");
}

/** @deprecated Use `buildFinancialLabShareSummary` instead. Kept for backward compatibility. */
export const buildFinancialLabZaloSummary = buildFinancialLabShareSummary;
