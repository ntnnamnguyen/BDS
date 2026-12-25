import type { ProjectSalesPolicyVersion } from "@/features/investment/policy-schema";
import {
  isValidSchemeCode,
  isValidUnitOverrideId,
  sanitizeCompareOverridesForSlugs,
  type ComparePaymentMode,
  type ProjectComparisonCashflowPolicySource,
  type ProjectComparisonSelectableUnit,
} from "@/features/projects/compare-cashflow";
import { normalizeFloorPlanZones } from "@/features/projects/floor-plan";
import { summarizeLegalDossier } from "@/features/projects/legal-dossier";
import {
  formatProjectHandoverLabel,
  getProductTypeLabel,
  getSalesStatusLabel,
  isProjectBlock,
  type FinancialLabBlockData,
  type FloorPlanBlockData,
  type PricingBlockData,
  type ProjectBlock,
  type ProjectDetail,
  type ProjectProductType,
  type SalesPolicyBlockData,
  type SalesStatus,
} from "@/features/projects/schemas";

export const MAX_COMPARE_PROJECTS = 3;

export type CompareUnitCategory =
  | "all"
  | "1pn"
  | "2pn"
  | "3pn"
  | "4pn_plus"
  | "low_rise";

export type SpecificCompareUnitCategory = Exclude<CompareUnitCategory, "all">;

export const COMPARE_UNIT_CATEGORY_ORDER: readonly SpecificCompareUnitCategory[] =
  ["1pn", "2pn", "3pn", "4pn_plus", "low_rise"];

export const COMPARE_UNIT_CATEGORY_LABELS: Record<CompareUnitCategory, string> =
  {
    all: "Tất cả",
    "1pn": "Studio / 1PN",
    "2pn": "2PN",
    "3pn": "3PN",
    "4pn_plus": "4PN / Penthouse",
    low_rise: "Thấp tầng / Biệt thự",
  };

export interface ProjectComparisonUnitBreakdown {
  category: SpecificCompareUnitCategory;
  matchedCount: number;
  totalPriceRange: { min: number; max: number } | null;
  totalPriceLabel: string | null;
  estimatedEquityRange: { min: number; max: number } | null;
  estimatedEquityLabel: string | null;
  equityRatioPercent: number;
  equitySource: "ACTIVE_POLICY" | "REFERENCE_30";
  referencePricePerSqm: number | null;
  pricePerSqmRange: { min: number; max: number } | null;
  areaRangeSqm: { min: number; max: number } | null;
  areaRangeLabel: string | null;
  representativeUnitId: string | null;
  selectableUnits: ProjectComparisonSelectableUnit[];
  source: "FLOOR_PLAN" | "PRICING_TABLE" | "COMBINED";
}

export interface CompareUnitCategoryOption {
  category: SpecificCompareUnitCategory;
  label: string;
  matchedProjectCount: number;
  totalProjectCount: number;
}

export interface ProjectComparisonSalesPolicySummary {
  source: "ACTIVE_POLICY" | "PAGE_BLOCK";
  versionLabel: string | null;
  effectiveTo: string | null;
  maxEarlyDiscountPercent: number | null;
  maxHtlsMonths: number | null;
  maxHtlsLtvPercent: number | null;
  maxLtvPercent: number | null;
  highlights: string[];
}

export interface ProjectComparisonHighlightItem {
  key: "price" | "legal" | "policy";
  label: string;
  projectSlug: string;
  projectName: string;
  metric: string;
}

export interface ProjectComparisonItem {
  id: string;
  slug: string;
  name: string;
  productType: ProjectProductType;
  productTypeLabel: string;
  location: string | null;
  thumbnailUrl: string | null;
  photoTakenAt: string | null;
  salesStatus: SalesStatus | null;
  salesStatusLabel: string;
  handoverLabel: string | null;
  priceRange: string | null;
  priceAsOf: string | null;
  referencePricePerSqm: number | null;
  pricePerSqmRange: { min: number; max: number } | null;
  expectedYield: string | null;
  yieldAssumptions: string | null;
  salesPolicySummary: ProjectComparisonSalesPolicySummary | null;
  legalStatus: string | null;
  legalCheckedAt: string | null;
  legalVerifiedCount: number | null;
  legalApplicableCount: number | null;
  legalCompletionPercent: number | null;
  zoneCount: number;
  towerCount: number;
  unitDensitySummary: string | null;
  elevatorSummary: string | null;
  floorsSummary: string | null;
  areaRangeSqm: { min: number; max: number } | null;
  areaRangeLabel: string | null;
  unitTypes: string[];
  hasFinancialLab: boolean;
  cashflowPolicySource?: ProjectComparisonCashflowPolicySource | null;
  unitBreakdowns: Partial<
    Record<SpecificCompareUnitCategory, ProjectComparisonUnitBreakdown>
  >;
  activeUnitBreakdown?: ProjectComparisonUnitBreakdown | null;
  pros: string[];
  cons: string[];
  notSuitableFor: string[];
  investmentTarget: string | null;
}

export interface ProjectComparisonBenchmark {
  itemsWithPriceCount: number;
  averagePricePerSqm: number | null;
  minPricePerSqm: number | null;
  maxPricePerSqm: number | null;
  bestPriceSlug: string | null;
  bestLegalSlug: string | null;
  bestDiscountSlug: string | null;
  bestHtlsSlug: string | null;
  highlights: ProjectComparisonHighlightItem[];
}

/**
 * Parses a Vietnamese area string such as "76,5 m²" or "135.0 m² đất" into a numeric m² value.
 */
export function parseAreaSqmValue(raw: string | null | undefined): number | null {
  if (!raw) return null;
  const match = raw.trim().match(/(\d+(?:[.,]\d+)?)/);
  if (!match?.[1]) return null;
  const normalized = match[1].replace(",", ".");
  const parsed = Number.parseFloat(normalized);
  if (!Number.isFinite(parsed) || parsed <= 0) return null;
  return parsed;
}

const LOW_RISE_PATTERN =
  /biệt\s*thự|biet\s*thu|liền\s*kề|lien\s*ke|shophouse|nhà\s*phố|nha\s*pho|villa|townhouse|đơn\s*lập|song\s*lập|tứ\s*lập/i;
const FOUR_PLUS_PATTERN =
  /penthouse|duplex|sky\s*villa|4\s*pn|4\s*phòng\s*ngủ|4\s*phong\s*ngu|5\s*pn|5\s*phòng\s*ngủ/i;
const THREE_PN_PATTERN = /3\s*pn|3\s*phòng\s*ngủ|3\s*phong\s*ngu/i;
const TWO_PN_PATTERN = /2\s*pn|2\s*phòng\s*ngủ|2\s*phong\s*ngu/i;
const ONE_PN_PATTERN = /studio|1\s*pn|1\s*phòng\s*ngủ|1\s*phong\s*ngu/i;

export function classifyCompareUnitCategory(input: {
  unitType?: string | null;
  unitTitle?: string | null;
  bedroom?: number | null;
}): SpecificCompareUnitCategory | null {
  const combined = `${input.unitType ?? ""} ${input.unitTitle ?? ""}`.trim();
  if (combined) {
    if (LOW_RISE_PATTERN.test(combined)) return "low_rise";
    if (FOUR_PLUS_PATTERN.test(combined)) return "4pn_plus";
    if (THREE_PN_PATTERN.test(combined)) return "3pn";
    if (TWO_PN_PATTERN.test(combined)) return "2pn";
    if (ONE_PN_PATTERN.test(combined)) return "1pn";
  }

  if (typeof input.bedroom === "number" && Number.isFinite(input.bedroom)) {
    if (input.bedroom >= 4) return "4pn_plus";
    if (input.bedroom === 3) return "3pn";
    if (input.bedroom === 2) return "2pn";
    if (input.bedroom >= 0 && input.bedroom <= 1) return "1pn";
  }

  return null;
}

export function parseAreaRangeText(
  raw: string | null | undefined,
): { min: number; max: number } | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/m2\b/gi, "m²");
  const matches = cleaned.match(/\d+(?:[.,]\d+)?/g);
  if (!matches || matches.length === 0) return null;
  const numbers = matches
    .map((token) => Number.parseFloat(token.replace(",", ".")))
    .filter((value) => Number.isFinite(value) && value > 0);
  if (numbers.length === 0) return null;
  return {
    min: Math.min(...numbers),
    max: Math.max(...numbers),
  };
}

export function parsePricePerSqmRangeText(
  raw: string | null | undefined,
): { min: number; max: number } | null {
  if (!raw) return null;
  const cleaned = raw.trim().replace(/m2\b/gi, "m²");
  const matches = cleaned.match(/\d+(?:[.,]\d+)?/g);
  if (!matches || matches.length === 0) return null;
  const numbers = matches
    .map((token) => {
      const normalized = Number.parseFloat(token.replace(",", "."));
      if (!Number.isFinite(normalized) || normalized <= 0) return null;
      return normalized < 10_000
        ? Math.round(normalized * 1_000_000)
        : Math.round(normalized);
    })
    .filter((value): value is number => value !== null);
  if (numbers.length === 0) return null;
  return {
    min: Math.min(...numbers),
    max: Math.max(...numbers),
  };
}

function formatSingleVndCompact(value: number): string {
  if (value >= 1_000_000_000) {
    const billions = Math.round((value / 1_000_000_000) * 10) / 10;
    const text = Number.isInteger(billions)
      ? String(billions)
      : billions.toFixed(1).replace(".", ",");
    return `${text} tỷ`;
  }
  const millions = Math.round(value / 1_000_000);
  return `${millions} triệu`;
}

export function formatBillionPriceRange(range: {
  min: number;
  max: number;
}): string {
  const minText = formatSingleVndCompact(range.min);
  const maxText = formatSingleVndCompact(range.max);
  if (minText === maxText) return minText;

  if (range.min >= 1_000_000_000 && range.max >= 1_000_000_000) {
    const minNum = minText.replace(/\s*tỷ$/, "");
    return `${minNum} – ${maxText}`;
  }
  return `${minText} – ${maxText}`;
}

function formatAreaRangeLabel(
  range: { min: number; max: number } | null,
): string | null {
  if (!range) return null;
  return range.min === range.max
    ? `${formatAreaNumber(range.min)} m²`
    : `${formatAreaNumber(range.min)} – ${formatAreaNumber(range.max)} m²`;
}

export function normalizeCompareUnitCategory(
  raw: string | readonly string[] | undefined,
): CompareUnitCategory {
  const candidate = Array.isArray(raw) ? raw[0] : raw;
  if (typeof candidate !== "string") return "all";
  const clean = candidate.trim().toLowerCase();
  if (
    clean === "1pn" ||
    clean === "2pn" ||
    clean === "3pn" ||
    clean === "4pn_plus" ||
    clean === "low_rise"
  ) {
    return clean;
  }
  return "all";
}

function formatAreaNumber(value: number): string {
  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(1).replace(".", ",");
}

function formatPercent(value: number): string {
  const rounded = Math.round(value * 10) / 10;
  return Number.isInteger(rounded)
    ? String(rounded)
    : rounded.toFixed(1).replace(".", ",");
}

function truncateCompactText(raw: string, maxLength = 68): string {
  const clean = raw.trim().replace(/\s+/g, " ");
  if (clean.length <= maxLength) return clean;
  return `${clean.slice(0, maxLength - 1).trimEnd()}…`;
}

function formatHighlightMillionPerSqm(value: number): string {
  const millions = value / 1_000_000;
  const formatted = millions.toFixed(1).replace(/\.0$/, "").replace(".", ",");
  return `~${formatted} tr/m²`;
}

function extractSalesPolicySummary(
  activePolicy: ProjectSalesPolicyVersion | null | undefined,
  safeBlocks: readonly ProjectBlock[],
): ProjectComparisonSalesPolicySummary | null {
  if (activePolicy && activePolicy.schemes.length > 0) {
    let maxEarlyDiscountPercent: number | null = null;
    for (const scheme of activePolicy.schemes) {
      if (scheme.category !== "EARLY_PAYMENT") continue;
      const totalPercent = scheme.discounts.reduce((sum, discount) => {
        if (discount.kind !== "PERCENT" || !Number.isFinite(discount.value)) {
          return sum;
        }
        return sum + Math.max(0, discount.value);
      }, 0);
      if (totalPercent > 0) {
        const rounded = Math.round(totalPercent * 10) / 10;
        if (
          maxEarlyDiscountPercent === null ||
          rounded > maxEarlyDiscountPercent
        ) {
          maxEarlyDiscountPercent = rounded;
        }
      }
    }

    let maxHtlsMonths: number | null = null;
    let maxHtlsLtvPercent: number | null = null;
    let bestHtlsRate = 0;
    let maxLtvPercent: number | null = null;

    for (const scheme of activePolicy.schemes) {
      const loan = scheme.loanConfig;
      if (!loan) continue;

      if (Number.isFinite(loan.maxLtvPercent) && loan.maxLtvPercent > 0) {
        const roundedMaxLtv = Math.round(loan.maxLtvPercent * 10) / 10;
        if (maxLtvPercent === null || roundedMaxLtv > maxLtvPercent) {
          maxLtvPercent = roundedMaxLtv;
        }
      }

      if (Number.isFinite(loan.htlsMonths) && loan.htlsMonths > 0) {
        const months = Math.round(loan.htlsMonths);
        const htlsLtv =
          Number.isFinite(loan.htlsLtvPercent) && loan.htlsLtvPercent > 0
            ? Math.round(loan.htlsLtvPercent * 10) / 10
            : null;
        const isBetter =
          maxHtlsMonths === null ||
          months > maxHtlsMonths ||
          (months === maxHtlsMonths &&
            (htlsLtv ?? 0) > (maxHtlsLtvPercent ?? 0));
        if (isBetter) {
          maxHtlsMonths = months;
          maxHtlsLtvPercent = htlsLtv;
          bestHtlsRate = Number.isFinite(loan.htlsRate)
            ? Math.max(0, loan.htlsRate)
            : 0;
        }
      }
    }

    const highlights: string[] = [];
    if (maxEarlyDiscountPercent !== null) {
      highlights.push(
        `Chiết khấu TTS đến ${formatPercent(maxEarlyDiscountPercent)}%`,
      );
    }
    if (maxHtlsMonths !== null) {
      const rateLabel = bestHtlsRate > 0 ? formatPercent(bestHtlsRate) : "0";
      const ltvSuffix =
        maxHtlsLtvPercent !== null
          ? ` (vay ${formatPercent(maxHtlsLtvPercent)}%)`
          : "";
      highlights.push(
        `HTLS ${rateLabel}% trong ${maxHtlsMonths} tháng${ltvSuffix}`,
      );
    }
    if (maxLtvPercent !== null && highlights.length < 3) {
      highlights.push(`Hỗ trợ vay tối đa ${formatPercent(maxLtvPercent)}%`);
    }
    if (highlights.length === 0) {
      const schemeNames = uniqueNonEmpty(
        activePolicy.schemes.map(
          (scheme) => scheme.shortLabel?.trim() || scheme.name.trim(),
        ),
      ).slice(0, 2);
      highlights.push(
        ...schemeNames.map((name) => truncateCompactText(name, 68)),
      );
    }

    return {
      source: "ACTIVE_POLICY",
      versionLabel:
        activePolicy.versionCode?.trim() || activePolicy.title?.trim() || null,
      effectiveTo: activePolicy.effectiveTo ?? null,
      maxEarlyDiscountPercent,
      maxHtlsMonths,
      maxHtlsLtvPercent,
      maxLtvPercent,
      highlights: highlights.slice(0, 3),
    };
  }

  const policyBlocks = safeBlocks
    .filter(
      (block): block is Extract<typeof block, { type: "SALES_POLICY" }> =>
        block.type === "SALES_POLICY",
    )
    .map((block) => block.data as SalesPolicyBlockData);

  const fallbackTitles = uniqueNonEmpty(
    policyBlocks.flatMap((block) =>
      Array.isArray(block.policies)
        ? block.policies.map((policy) => policy?.title)
        : [],
    ),
  )
    .slice(0, 3)
    .map((title) => truncateCompactText(title, 68));

  if (fallbackTitles.length === 0) {
    return null;
  }

  return {
    source: "PAGE_BLOCK",
    versionLabel: null,
    effectiveTo: null,
    maxEarlyDiscountPercent: null,
    maxHtlsMonths: null,
    maxHtlsLtvPercent: null,
    maxLtvPercent: null,
    highlights: fallbackTitles,
  };
}

function findStrictWinnerSlug(
  candidates: ReadonlyArray<{
    slug: string;
    primary: number;
    secondary?: number;
  }>,
  direction: "asc" | "desc",
): string | null {
  if (candidates.length < 2) return null;
  const multiplier = direction === "asc" ? 1 : -1;
  const sorted = [...candidates].sort((a, b) => {
    const primaryDiff = (a.primary - b.primary) * multiplier;
    if (primaryDiff !== 0) return primaryDiff;
    return ((a.secondary ?? 0) - (b.secondary ?? 0)) * multiplier;
  });

  const first = sorted[0];
  const second = sorted[1];
  if (!first || !second) return null;

  const isTie =
    first.primary === second.primary &&
    (first.secondary ?? 0) === (second.secondary ?? 0);
  return isTie ? null : first.slug;
}

export function normalizeCompareSlugs(
  rawSlugs: string | readonly string[] | undefined,
): string[] {
  const parts = Array.isArray(rawSlugs)
    ? rawSlugs.flatMap((entry) => entry.split(","))
    : typeof rawSlugs === "string"
      ? rawSlugs.split(",")
      : [];

  const seen = new Set<string>();
  const result: string[] = [];
  for (const part of parts) {
    const clean = part.trim().toLowerCase();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    result.push(clean);
    if (result.length >= MAX_COMPARE_PROJECTS) break;
  }
  return result;
}

/** Builds a `/projects/compare` href from up to `MAX_COMPARE_PROJECTS` normalized slugs and optional unit/payment/override filters. */
export function buildCompareProjectsHref(
  slugs: readonly string[],
  unitCategory?: CompareUnitCategory,
  paymentMode?: ComparePaymentMode,
  unitOverrides?: Readonly<Record<string, string>>,
  schemeOverrides?: Readonly<Record<string, string>>,
): string {
  const clean = slugs
    .map((slug) => slug.trim())
    .filter(Boolean)
    .slice(0, MAX_COMPARE_PROJECTS);
  if (clean.length === 0) return "/projects/compare";
  const slugsParam = clean.map((slug) => encodeURIComponent(slug)).join(",");
  const params = [`slugs=${slugsParam}`];

  if (unitCategory && unitCategory !== "all") {
    params.push(`unit=${encodeURIComponent(unitCategory)}`);
    if (paymentMode && paymentMode !== "none") {
      params.push(`pay=${encodeURIComponent(paymentMode)}`);
      const cleanUnits = sanitizeCompareOverridesForSlugs(
        unitOverrides,
        clean,
        isValidUnitOverrideId,
      );
      const unitEntries = Object.entries(cleanUnits).map(
        ([slug, unitId]) =>
          `${encodeURIComponent(slug)}:${encodeURIComponent(unitId)}`,
      );
      if (unitEntries.length > 0) {
        params.push(`units=${unitEntries.join(",")}`);
      }
      const cleanSchemes = sanitizeCompareOverridesForSlugs(
        schemeOverrides,
        clean,
        isValidSchemeCode,
      );
      const schemeEntries = Object.entries(cleanSchemes).map(
        ([slug, schemeCode]) =>
          `${encodeURIComponent(slug)}:${encodeURIComponent(schemeCode)}`,
      );
      if (schemeEntries.length > 0) {
        params.push(`schemes=${schemeEntries.join(",")}`);
      }
    }
  }

  return `/projects/compare?${params.join("&")}`;
}

function uniqueNonEmpty(values: Array<string | undefined>): string[] {
  const seen = new Set<string>();
  const out: string[] = [];
  for (const value of values) {
    const clean = value?.trim();
    if (!clean || seen.has(clean)) continue;
    seen.add(clean);
    out.push(clean);
  }
  return out;
}

function buildSelectableUnitLabel(input: {
  unitCode?: string | null;
  title?: string | null;
  areaNet?: string | null;
}): string {
  const code = input.unitCode?.trim() || "";
  const title = input.title?.trim() || "";
  const area = input.areaNet?.trim() || "";
  const base =
    code && title && !title.toLowerCase().includes(code.toLowerCase())
      ? `${code} · ${title}`
      : code || title || "Căn hộ mẫu";
  const areaKey = area.toLowerCase().replace(/\s+/g, "");
  const baseKey = base.toLowerCase().replace(/\s+/g, "");
  return area && !baseKey.includes(areaKey) ? `${base} (${area})` : base;
}

export function extractProjectComparisonMetrics(
  project: ProjectDetail,
  activePolicy?: ProjectSalesPolicyVersion | null,
): ProjectComparisonItem {
  const safeBlocks = (project.page?.blocks ?? []).filter(isProjectBlock);
  const financialLabBlock = safeBlocks.find(
    (block): block is Extract<typeof block, { type: "FINANCIAL_LAB" }> =>
      block.type === "FINANCIAL_LAB",
  );
  const hasFinancialLab = Boolean(financialLabBlock);
  const financialLabData = financialLabBlock
    ? (structuredClone(financialLabBlock.data) as FinancialLabBlockData)
    : null;
  const serializedActivePolicy =
    activePolicy && activePolicy.schemes.length > 0
      ? structuredClone(activePolicy)
      : null;
  const cashflowPolicySource: ProjectComparisonCashflowPolicySource = {
    activePolicy: serializedActivePolicy,
    financialLabData,
  };
  const floorPlanBlocks = safeBlocks
    .filter(
      (block): block is Extract<typeof block, { type: "FLOOR_PLAN" }> =>
        block.type === "FLOOR_PLAN",
    )
    .map((block) => block.data as FloorPlanBlockData);
  const pricingBlocks = safeBlocks
    .filter(
      (block): block is Extract<typeof block, { type: "PRICING_TABLE" }> =>
        block.type === "PRICING_TABLE",
    )
    .map((block) => block.data as PricingBlockData);

  type CategoryAccumulator = {
    fpCount: number;
    ptCount: number;
    fpPrices: number[];
    fpPricePerSqm: number[];
    fpAreas: number[];
    ptPrices: number[];
    ptPricePerSqm: number[];
    ptAreas: number[];
    units: Array<{
      id: string;
      isFeatured: boolean;
      price: number | null;
      selectable: ProjectComparisonSelectableUnit;
    }>;
  };

  const buckets = new Map<SpecificCompareUnitCategory, CategoryAccumulator>();
  const getBucket = (category: SpecificCompareUnitCategory) => {
    let bucket = buckets.get(category);
    if (!bucket) {
      bucket = {
        fpCount: 0,
        ptCount: 0,
        fpPrices: [],
        fpPricePerSqm: [],
        fpAreas: [],
        ptPrices: [],
        ptPricePerSqm: [],
        ptAreas: [],
        units: [],
      };
      buckets.set(category, bucket);
    }
    return bucket;
  };

  let zoneCount = 0;
  let towerCount = 0;
  const densityValues: Array<string | undefined> = [];
  const elevatorValues: Array<string | undefined> = [];
  const floorValues: Array<string | undefined> = [];
  const unitTypeValues: Array<string | undefined> = [];
  const areaValues: number[] = [];
  const pricePerSqmSamples: number[] = [];

  for (const fp of floorPlanBlocks) {
    const zones = normalizeFloorPlanZones(fp);
    zoneCount += zones.length;
    for (const zone of zones) {
      towerCount += zone.towers.length;
      for (const tower of zone.towers) {
        densityValues.push(tower.unitsPerFloor);
        elevatorValues.push(tower.elevators);
        floorValues.push(tower.floors);
        for (const plan of tower.plans) {
          unitTypeValues.push(plan.unitType);
          const areaNum = parseAreaSqmValue(plan.areaNet);
          if (areaNum !== null) {
            areaValues.push(areaNum);
          }
          let derivedPricePerSqm: number | null = null;
          if (typeof plan.pricePerSqm === "number" && plan.pricePerSqm > 0) {
            derivedPricePerSqm = plan.pricePerSqm;
            pricePerSqmSamples.push(plan.pricePerSqm);
          } else if (
            typeof plan.estimatedPrice === "number" &&
            plan.estimatedPrice > 0 &&
            areaNum !== null
          ) {
            derivedPricePerSqm = Math.round(plan.estimatedPrice / areaNum);
            pricePerSqmSamples.push(derivedPricePerSqm);
          }

          let derivedTotalPrice: number | null = null;
          if (typeof plan.estimatedPrice === "number" && plan.estimatedPrice > 0) {
            derivedTotalPrice = Math.round(plan.estimatedPrice);
          } else if (derivedPricePerSqm !== null && areaNum !== null) {
            derivedTotalPrice = Math.round(derivedPricePerSqm * areaNum);
          }

          const category = classifyCompareUnitCategory({
            unitType: plan.unitType,
            unitTitle: plan.title,
            bedroom: plan.bedroom,
          });
          if (category) {
            const bucket = getBucket(category);
            bucket.fpCount += 1;
            if (areaNum !== null) bucket.fpAreas.push(areaNum);
            if (derivedPricePerSqm !== null) {
              bucket.fpPricePerSqm.push(derivedPricePerSqm);
            }
            if (derivedTotalPrice !== null) {
              bucket.fpPrices.push(derivedTotalPrice);
            }
            if (plan.id) {
              const rentMonthly =
                typeof plan.estimatedRentMonthly === "number" &&
                Number.isFinite(plan.estimatedRentMonthly) &&
                plan.estimatedRentMonthly > 0
                  ? Math.round(plan.estimatedRentMonthly)
                  : null;
              bucket.units.push({
                id: plan.id,
                isFeatured: Boolean(plan.isFeatured),
                price: derivedTotalPrice,
                selectable: {
                  id: plan.id,
                  label: buildSelectableUnitLabel({
                    unitCode: plan.unitCode,
                    title: plan.title,
                    areaNet: plan.areaNet,
                  }),
                  unitCode: plan.unitCode?.trim() || null,
                  unitType: plan.unitType?.trim() || null,
                  areaNet: plan.areaNet?.trim() || null,
                  areaSqm: areaNum,
                  estimatedPrice:
                    typeof plan.estimatedPrice === "number" &&
                    plan.estimatedPrice > 0
                      ? Math.round(plan.estimatedPrice)
                      : null,
                  pricePerSqm:
                    derivedPricePerSqm !== null
                      ? Math.round(derivedPricePerSqm)
                      : null,
                  estimatedRentMonthly: rentMonthly,
                  isFeatured: Boolean(plan.isFeatured),
                },
              });
            }
          }
        }
      }
    }
  }

  for (const pricingBlock of pricingBlocks) {
    if (!Array.isArray(pricingBlock.priceList)) continue;
    for (const row of pricingBlock.priceList) {
      const category = classifyCompareUnitCategory({
        unitType: row.unitType,
      });
      if (!category) continue;
      const bucket = getBucket(category);
      bucket.ptCount += 1;

      if (typeof row.minPrice === "number" && row.minPrice > 0) {
        bucket.ptPrices.push(Math.round(row.minPrice));
      }
      if (typeof row.maxPrice === "number" && row.maxPrice > 0) {
        bucket.ptPrices.push(Math.round(row.maxPrice));
      }

      const areaRange = parseAreaRangeText(row.areaRange);
      if (areaRange) {
        bucket.ptAreas.push(areaRange.min, areaRange.max);
      }

      const ppsRange = parsePricePerSqmRangeText(row.pricePerSqmRange);
      if (ppsRange) {
        bucket.ptPricePerSqm.push(ppsRange.min, ppsRange.max);
      }
    }
  }

  const areaRangeSqm =
    areaValues.length > 0
      ? {
          min: Math.min(...areaValues),
          max: Math.max(...areaValues),
        }
      : null;

  const areaRangeLabel = formatAreaRangeLabel(areaRangeSqm);

  const pricePerSqmRange =
    pricePerSqmSamples.length > 0
      ? {
          min: Math.min(...pricePerSqmSamples),
          max: Math.max(...pricePerSqmSamples),
        }
      : null;

  const referencePricePerSqm =
    pricePerSqmSamples.length > 0
      ? Math.round(
          pricePerSqmSamples.reduce((sum, val) => sum + val, 0) /
            pricePerSqmSamples.length,
        )
      : null;

  const hasDossier = Boolean(
    project.legalDossier && project.legalDossier.milestones.length > 0,
  );
  const legalSummary = hasDossier
    ? summarizeLegalDossier(project.legalDossier)
    : null;

  const densities = uniqueNonEmpty(densityValues);
  const elevators = uniqueNonEmpty(elevatorValues);
  const floors = uniqueNonEmpty(floorValues);

  const salesStatusText = getSalesStatusLabel(project.salesStatus);
  const handoverText = formatProjectHandoverLabel({
    handoverTime: project.handoverTime,
    salesStatus: project.salesStatus,
    legalDossier: project.legalDossier,
  });
  const combinedSalesStatusLabel =
    handoverText && handoverText !== salesStatusText
      ? `${salesStatusText} · ${handoverText}`
      : salesStatusText;
  const handoverLabel = handoverText?.trim() || null;
  const salesPolicySummary = extractSalesPolicySummary(
    activePolicy,
    safeBlocks,
  );

  const hasActivePolicyLtv =
    salesPolicySummary?.source === "ACTIVE_POLICY" &&
    salesPolicySummary.maxLtvPercent !== null &&
    salesPolicySummary.maxLtvPercent > 0 &&
    salesPolicySummary.maxLtvPercent < 100;
  const equityRatioPercent = hasActivePolicyLtv
    ? Math.min(90, Math.max(10, Math.round(100 - salesPolicySummary!.maxLtvPercent!)))
    : 30;
  const equitySource: "ACTIVE_POLICY" | "REFERENCE_30" = hasActivePolicyLtv
    ? "ACTIVE_POLICY"
    : "REFERENCE_30";

  const unitBreakdowns: Partial<
    Record<SpecificCompareUnitCategory, ProjectComparisonUnitBreakdown>
  > = {};

  for (const [category, bucket] of buckets.entries()) {
    const usedFp =
      bucket.fpPrices.length > 0 ||
      bucket.fpPricePerSqm.length > 0 ||
      bucket.fpAreas.length > 0 ||
      bucket.fpCount > 0;
    const priceSamples =
      bucket.fpPrices.length > 0 ? bucket.fpPrices : bucket.ptPrices;
    const ppsSamples =
      bucket.fpPricePerSqm.length > 0
        ? bucket.fpPricePerSqm
        : bucket.ptPricePerSqm;
    const areaSamples =
      bucket.fpAreas.length > 0 ? bucket.fpAreas : bucket.ptAreas;
    const usedPt =
      (bucket.fpPrices.length === 0 && bucket.ptPrices.length > 0) ||
      (bucket.fpPricePerSqm.length === 0 && bucket.ptPricePerSqm.length > 0) ||
      (bucket.fpAreas.length === 0 && bucket.ptAreas.length > 0) ||
      (!usedFp && bucket.ptCount > 0);

    const totalPriceRange =
      priceSamples.length > 0
        ? { min: Math.min(...priceSamples), max: Math.max(...priceSamples) }
        : null;
    const totalPriceLabel = totalPriceRange
      ? formatBillionPriceRange(totalPriceRange)
      : null;
    const estimatedEquityRange = totalPriceRange
      ? {
          min: Math.round((totalPriceRange.min * equityRatioPercent) / 100),
          max: Math.round((totalPriceRange.max * equityRatioPercent) / 100),
        }
      : null;
    const estimatedEquityLabel = estimatedEquityRange
      ? `~${formatBillionPriceRange(estimatedEquityRange)}`
      : null;

    const breakdownPricePerSqmRange =
      ppsSamples.length > 0
        ? { min: Math.min(...ppsSamples), max: Math.max(...ppsSamples) }
        : null;
    const breakdownReferencePricePerSqm =
      ppsSamples.length > 0
        ? Math.round(
            ppsSamples.reduce((sum, val) => sum + val, 0) / ppsSamples.length,
          )
        : null;
    const breakdownAreaRangeSqm =
      areaSamples.length > 0
        ? { min: Math.min(...areaSamples), max: Math.max(...areaSamples) }
        : null;

    let representativeUnitId: string | null = null;
    if (bucket.units.length > 0) {
      const featured = bucket.units.find((unit) => unit.isFeatured);
      if (featured) {
        representativeUnitId = featured.id;
      } else {
        const pricedUnits = bucket.units.filter(
          (
            unit,
          ): unit is {
            id: string;
            isFeatured: boolean;
            price: number;
            selectable: ProjectComparisonSelectableUnit;
          } => unit.price !== null && unit.price > 0,
        );
        if (pricedUnits.length > 0) {
          const sortedPrices = [...pricedUnits]
            .map((unit) => unit.price)
            .sort((a, b) => a - b);
          const medianPrice =
            sortedPrices[Math.floor(sortedPrices.length / 2)] ??
            pricedUnits[0]!.price;
          const closest = pricedUnits.reduce((best, curr) =>
            Math.abs(curr.price - medianPrice) <
            Math.abs(best.price - medianPrice)
              ? curr
              : best,
          );
          representativeUnitId = closest.id;
        } else {
          representativeUnitId = bucket.units[0]!.id;
        }
      }
    }

    const selectableUnits = [...bucket.units]
      .sort((a, b) => {
        if (a.isFeatured !== b.isFeatured) {
          return a.isFeatured ? -1 : 1;
        }
        const priceA =
          a.price !== null && a.price > 0 ? a.price : Number.POSITIVE_INFINITY;
        const priceB =
          b.price !== null && b.price > 0 ? b.price : Number.POSITIVE_INFINITY;
        return priceA - priceB;
      })
      .map((entry) => entry.selectable);

    const source: ProjectComparisonUnitBreakdown["source"] =
      usedFp && usedPt
        ? "COMBINED"
        : usedFp
          ? "FLOOR_PLAN"
          : "PRICING_TABLE";

    unitBreakdowns[category] = {
      category,
      matchedCount: Math.max(bucket.fpCount, bucket.ptCount),
      totalPriceRange,
      totalPriceLabel,
      estimatedEquityRange,
      estimatedEquityLabel,
      equityRatioPercent,
      equitySource,
      referencePricePerSqm: breakdownReferencePricePerSqm,
      pricePerSqmRange: breakdownPricePerSqmRange,
      areaRangeSqm: breakdownAreaRangeSqm,
      areaRangeLabel: formatAreaRangeLabel(breakdownAreaRangeSqm),
      representativeUnitId,
      selectableUnits,
      source,
    };
  }

  return {
    id: project.id,
    slug: project.slug,
    name: project.name,
    productType: project.productType,
    productTypeLabel: getProductTypeLabel(project.productType),
    location: project.location,
    thumbnailUrl: project.thumbnailUrl,
    photoTakenAt: project.photoTakenAt ?? null,
    salesStatus: project.salesStatus,
    salesStatusLabel: combinedSalesStatusLabel,
    handoverLabel,
    priceRange: project.priceRange,
    priceAsOf: project.priceAsOf ?? null,
    referencePricePerSqm,
    pricePerSqmRange,
    expectedYield: project.expectedYield,
    yieldAssumptions: project.yieldAssumptions ?? null,
    salesPolicySummary,
    legalStatus: project.legalStatus,
    legalCheckedAt: project.legalCheckedAt ?? null,
    legalVerifiedCount: legalSummary ? legalSummary.verifiedCount : null,
    legalApplicableCount: legalSummary ? legalSummary.applicableCount : null,
    legalCompletionPercent: legalSummary ? legalSummary.completionPercent : null,
    zoneCount,
    towerCount,
    unitDensitySummary: densities.length > 0 ? densities.join(" · ") : null,
    elevatorSummary: elevators.length > 0 ? elevators.join(" · ") : null,
    floorsSummary: floors.length > 0 ? floors.join(" · ") : null,
    areaRangeSqm,
    areaRangeLabel,
    unitTypes: uniqueNonEmpty(unitTypeValues),
    hasFinancialLab,
    cashflowPolicySource,
    unitBreakdowns,
    pros: project.analysis?.pros ?? [],
    cons: project.analysis?.cons ?? [],
    notSuitableFor: project.analysis?.notSuitableFor ?? [],
    investmentTarget: project.analysis?.investmentTarget?.trim() || null,
  };
}

export function computeComparisonBenchmark(
  items: readonly ProjectComparisonItem[],
  unitLabel?: string | null,
): ProjectComparisonBenchmark {
  const priceCandidates = items
    .filter(
      (item): item is ProjectComparisonItem & { referencePricePerSqm: number } =>
        typeof item.referencePricePerSqm === "number" &&
        item.referencePricePerSqm > 0,
    )
    .map((item) => ({
      slug: item.slug,
      primary: item.referencePricePerSqm,
    }));

  const prices = priceCandidates.map((candidate) => candidate.primary);

  const bestPriceSlug = findStrictWinnerSlug(priceCandidates, "asc");

  const legalCandidates = items
    .filter(
      (item): item is ProjectComparisonItem & { legalCompletionPercent: number } =>
        item.legalCompletionPercent !== null,
    )
    .map((item) => ({
      slug: item.slug,
      primary: item.legalCompletionPercent,
      secondary: item.legalVerifiedCount ?? 0,
    }));
  const bestLegalSlug = findStrictWinnerSlug(legalCandidates, "desc");

  const discountCandidates = items
    .filter(
      (item) =>
        typeof item.salesPolicySummary?.maxEarlyDiscountPercent === "number" &&
        item.salesPolicySummary.maxEarlyDiscountPercent > 0,
    )
    .map((item) => ({
      slug: item.slug,
      primary: item.salesPolicySummary!.maxEarlyDiscountPercent!,
    }));
  const bestDiscountSlug = findStrictWinnerSlug(discountCandidates, "desc");

  const htlsCandidates = items
    .filter(
      (item) =>
        typeof item.salesPolicySummary?.maxHtlsMonths === "number" &&
        item.salesPolicySummary.maxHtlsMonths > 0,
    )
    .map((item) => ({
      slug: item.slug,
      primary: item.salesPolicySummary!.maxHtlsMonths!,
      secondary: item.salesPolicySummary!.maxHtlsLtvPercent ?? 0,
    }));
  const bestHtlsSlug = findStrictWinnerSlug(htlsCandidates, "desc");

  const bySlug = new Map(items.map((item) => [item.slug, item]));
  const highlights: ProjectComparisonHighlightItem[] = [];

  if (bestPriceSlug) {
    const winner = bySlug.get(bestPriceSlug);
    if (winner && winner.referencePricePerSqm !== null) {
      highlights.push({
        key: "price",
        label: unitLabel
          ? `Đơn giá ${unitLabel} mềm nhất`
          : "Đơn giá tham chiếu mềm nhất",
        projectSlug: winner.slug,
        projectName: winner.name,
        metric: formatHighlightMillionPerSqm(winner.referencePricePerSqm),
      });
    }
  }

  if (bestLegalSlug) {
    const winner = bySlug.get(bestLegalSlug);
    if (
      winner &&
      winner.legalVerifiedCount !== null &&
      winner.legalApplicableCount !== null
    ) {
      highlights.push({
        key: "legal",
        label: "Pháp lý xác minh cao nhất",
        projectSlug: winner.slug,
        projectName: winner.name,
        metric: `${winner.legalVerifiedCount}/${winner.legalApplicableCount} mốc`,
      });
    }
  }

  if (bestDiscountSlug) {
    const winner = bySlug.get(bestDiscountSlug);
    const discount = winner?.salesPolicySummary?.maxEarlyDiscountPercent;
    if (winner && typeof discount === "number") {
      highlights.push({
        key: "policy",
        label: "Chiết khấu TTS cao nhất",
        projectSlug: winner.slug,
        projectName: winner.name,
        metric: `Đến ${formatPercent(discount)}%`,
      });
    }
  } else if (bestHtlsSlug) {
    const winner = bySlug.get(bestHtlsSlug);
    const months = winner?.salesPolicySummary?.maxHtlsMonths;
    if (winner && typeof months === "number") {
      highlights.push({
        key: "policy",
        label: "HTLS dài nhất",
        projectSlug: winner.slug,
        projectName: winner.name,
        metric: `${months} tháng`,
      });
    }
  }

  return {
    itemsWithPriceCount: prices.length,
    averagePricePerSqm:
      prices.length > 0
        ? Math.round(
            prices.reduce((sum, price) => sum + price, 0) / prices.length,
          )
        : null,
    minPricePerSqm: prices.length > 0 ? Math.min(...prices) : null,
    maxPricePerSqm: prices.length > 0 ? Math.max(...prices) : null,
    bestPriceSlug,
    bestLegalSlug,
    bestDiscountSlug,
    bestHtlsSlug,
    highlights,
  };
}

export function getAvailableCompareUnitCategories(
  items: readonly ProjectComparisonItem[],
): CompareUnitCategoryOption[] {
  const totalProjectCount = items.length;
  if (totalProjectCount === 0) return [];

  const options: CompareUnitCategoryOption[] = [];
  for (const category of COMPARE_UNIT_CATEGORY_ORDER) {
    const matchedProjectCount = items.filter((item) =>
      Boolean(item.unitBreakdowns?.[category]),
    ).length;
    if (matchedProjectCount >= 1) {
      options.push({
        category,
        label: COMPARE_UNIT_CATEGORY_LABELS[category],
        matchedProjectCount,
        totalProjectCount,
      });
    }
  }
  return options;
}

export function applyUnitCategoryToComparison(
  items: readonly ProjectComparisonItem[],
  unitCategory: CompareUnitCategory,
): {
  effectiveUnitCategory: CompareUnitCategory;
  activeUnitLabel: string | null;
  matchedProjectCount: number;
  items: ProjectComparisonItem[];
  benchmark: ProjectComparisonBenchmark;
} {
  if (unitCategory === "all") {
    return {
      effectiveUnitCategory: "all",
      activeUnitLabel: null,
      matchedProjectCount: items.length,
      items: items.map((item) => ({ ...item, activeUnitBreakdown: null })),
      benchmark: computeComparisonBenchmark(items),
    };
  }

  const matchedProjectCount = items.filter((item) =>
    Boolean(item.unitBreakdowns?.[unitCategory]),
  ).length;
  if (matchedProjectCount === 0) {
    return {
      effectiveUnitCategory: "all",
      activeUnitLabel: null,
      matchedProjectCount: items.length,
      items: items.map((item) => ({ ...item, activeUnitBreakdown: null })),
      benchmark: computeComparisonBenchmark(items),
    };
  }

  const activeUnitLabel = COMPARE_UNIT_CATEGORY_LABELS[unitCategory];
  const projectedItems: ProjectComparisonItem[] = items.map((item) => {
    const breakdown = item.unitBreakdowns?.[unitCategory] ?? null;
    return {
      ...item,
      referencePricePerSqm: breakdown?.referencePricePerSqm ?? null,
      pricePerSqmRange: breakdown?.pricePerSqmRange ?? null,
      areaRangeSqm: breakdown?.areaRangeSqm ?? null,
      areaRangeLabel: breakdown?.areaRangeLabel ?? null,
      activeUnitBreakdown: breakdown,
    };
  });

  return {
    effectiveUnitCategory: unitCategory,
    activeUnitLabel,
    matchedProjectCount,
    items: projectedItems,
    benchmark: computeComparisonBenchmark(projectedItems, activeUnitLabel),
  };
}

export interface SuggestedComparisonPair {
  slugs: [string, string];
  names: [string, string];
  reason: string | null;
}

function extractAreaGroup(location: string | null | undefined): {
  key: string;
  label: string;
} | null {
  if (!location) return null;
  const segments = location
    .split(",")
    .map((part) => part.trim())
    .filter(Boolean);

  for (let i = segments.length - 1; i >= 0; i -= 1) {
    const seg = segments[i]!;
    const lower = seg.toLowerCase();
    if (lower === "hà nội" || lower === "ha noi" || lower === "việt nam") {
      continue;
    }
    return { key: lower, label: seg };
  }

  return null;
}

export function buildSuggestedComparisonPairs(
  availableProjects: readonly {
    slug: string;
    name: string;
    location: string | null;
  }[],
  maxPairs = 3,
): SuggestedComparisonPair[] {
  if (maxPairs <= 0) return [];

  const seenSlugs = new Set<string>();
  const uniqueProjects: Array<{
    slug: string;
    name: string;
    area: { key: string; label: string } | null;
  }> = [];

  for (const project of availableProjects) {
    const slug = project.slug.trim();
    const name = project.name.trim();
    if (!slug || !name || seenSlugs.has(slug)) continue;
    seenSlugs.add(slug);
    uniqueProjects.push({
      slug,
      name,
      area: extractAreaGroup(project.location),
    });
  }

  if (uniqueProjects.length < 2) return [];

  const pairs: SuggestedComparisonPair[] = [];
  const usedPairKeys = new Set<string>();

  const tryAddPair = (
    first: (typeof uniqueProjects)[number],
    second: (typeof uniqueProjects)[number],
    reason: string | null,
  ) => {
    if (pairs.length >= maxPairs) return;
    const pairKey = [first.slug, second.slug].sort().join("||");
    if (usedPairKeys.has(pairKey)) return;
    usedPairKeys.add(pairKey);
    pairs.push({
      slugs: [first.slug, second.slug],
      names: [first.name, second.name],
      reason,
    });
  };

  // Phase 1: prioritize projects sharing the same district/area segment.
  for (let i = 0; i < uniqueProjects.length && pairs.length < maxPairs; i += 1) {
    const first = uniqueProjects[i]!;
    if (!first.area) continue;
    for (
      let j = i + 1;
      j < uniqueProjects.length && pairs.length < maxPairs;
      j += 1
    ) {
      const second = uniqueProjects[j]!;
      if (second.area && second.area.key === first.area.key) {
        tryAddPair(first, second, `Cùng khu vực ${first.area.label}`);
      }
    }
  }

  // Phase 2: fill remaining slots with consecutive fallback pairs.
  for (let i = 0; i < uniqueProjects.length && pairs.length < maxPairs; i += 1) {
    const first = uniqueProjects[i]!;
    for (
      let j = i + 1;
      j < uniqueProjects.length && pairs.length < maxPairs;
      j += 1
    ) {
      tryAddPair(first, uniqueProjects[j]!, null);
    }
  }

  return pairs;
}
