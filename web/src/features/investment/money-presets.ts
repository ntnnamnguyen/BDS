export interface PrimaryBudgetBucketConfig {
  readonly value:
    | "under_3"
    | "3_5"
    | "5_10"
    | "10_15"
    | "15_30"
    | "30_50"
    | "over_50";
  readonly label: string;
  readonly min: number;
  readonly max: number;
  readonly inclusiveMin: boolean;
  readonly inclusiveMax: boolean;
}

/**
 * Primary 7-tier property budget buckets shared across /projects filter
 * and BudgetAlertCard watchlist tiers. Legacy aliases (`under_5`, `under_15`)
 * stay defined in projects/schemas.ts and projects/filters.ts for URL compat.
 */
export const PRIMARY_BUDGET_BUCKETS = [
  {
    value: "under_3",
    label: "Dưới 3 tỷ",
    min: 0,
    max: 3,
    inclusiveMin: true,
    inclusiveMax: false,
  },
  {
    value: "3_5",
    label: "3 – 5 tỷ",
    min: 3,
    max: 5,
    inclusiveMin: true,
    inclusiveMax: false,
  },
  {
    value: "5_10",
    label: "5 – 10 tỷ",
    min: 5,
    max: 10,
    inclusiveMin: true,
    inclusiveMax: false,
  },
  {
    value: "10_15",
    label: "10 – 15 tỷ",
    min: 10,
    max: 15,
    inclusiveMin: true,
    inclusiveMax: false,
  },
  {
    value: "15_30",
    label: "15 – 30 tỷ",
    min: 15,
    max: 30,
    inclusiveMin: true,
    inclusiveMax: true,
  },
  {
    value: "30_50",
    label: "30 – 50 tỷ",
    min: 30,
    max: 50,
    inclusiveMin: false,
    inclusiveMax: true,
  },
  {
    value: "over_50",
    label: "Trên 50 tỷ",
    min: 50,
    max: Number.POSITIVE_INFINITY,
    inclusiveMin: false,
    inclusiveMax: true,
  },
] as const satisfies readonly PrimaryBudgetBucketConfig[];

export type PrimaryBudgetBucket = (typeof PRIMARY_BUDGET_BUCKETS)[number];
export type PrimaryBudgetBucketValue = PrimaryBudgetBucket["value"];
export type PrimaryBudgetBucketLabel = PrimaryBudgetBucket["label"];

/** Resolves a property price in VND to its canonical primary budget bucket. */
export function resolvePrimaryBudgetBucketForPrice(
  priceVnd: number,
): PrimaryBudgetBucket {
  const priceBillion = Number.isFinite(priceVnd)
    ? Math.max(0, priceVnd) / 1_000_000_000
    : 0;
  if (priceBillion < 3) return PRIMARY_BUDGET_BUCKETS[0];
  if (priceBillion < 5) return PRIMARY_BUDGET_BUCKETS[1];
  if (priceBillion < 10) return PRIMARY_BUDGET_BUCKETS[2];
  if (priceBillion < 15) return PRIMARY_BUDGET_BUCKETS[3];
  if (priceBillion <= 30) return PRIMARY_BUDGET_BUCKETS[4];
  if (priceBillion <= 50) return PRIMARY_BUDGET_BUCKETS[5];
  return PRIMARY_BUDGET_BUCKETS[6];
}

/** 5 representative property price presets for /analysis forward calculator. */
export const PROPERTY_PRICE_PRESETS = [
  { id: "price-3", label: "3 tỷ", price: 3_000_000_000, rent: 12_000_000 },
  { id: "price-6", label: "6 tỷ", price: 6_000_000_000, rent: 24_000_000 },
  { id: "price-10", label: "10 tỷ", price: 10_000_000_000, rent: 40_000_000 },
  { id: "price-18", label: "18 tỷ", price: 18_000_000_000, rent: 55_000_000 },
  { id: "price-50", label: "50 tỷ", price: 50_000_000_000, rent: 115_000_000 },
] as const;

/** 5 equity presets (1-2-5 ladder) shared across /analysis reverse and /projects/compare. */
export const EQUITY_PRESETS = [
  { id: "eq-1", label: "1 tỷ", value: 1_000_000_000 },
  { id: "eq-2", label: "2 tỷ", value: 2_000_000_000 },
  { id: "eq-5", label: "5 tỷ", value: 5_000_000_000 },
  { id: "eq-10", label: "10 tỷ", value: 10_000_000_000 },
  { id: "eq-20", label: "20 tỷ", value: 20_000_000_000 },
] as const;

/** 5 monthly payment presets shared across /analysis reverse and /projects/compare. */
export const MONTHLY_PAYMENT_PRESETS = [
  { id: "mo-15", label: "15 tr", value: 15_000_000 },
  { id: "mo-30", label: "30 tr", value: 30_000_000 },
  { id: "mo-50", label: "50 tr", value: 50_000_000 },
  { id: "mo-80", label: "80 tr", value: 80_000_000 },
  { id: "mo-120", label: "120 tr", value: 120_000_000 },
] as const;
