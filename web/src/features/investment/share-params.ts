import { clampRounded } from "@/features/investment/amortization";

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
  { minPrice: 6_000_000_000, rent: 26_000_000 },
] as const;

export function resolveDefaultRentForPrice(price: number): number {
  const matched = DEFAULT_RENT_TIERS.find((tier) => price >= tier.minPrice);
  return matched ? matched.rent : 16_000_000;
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
