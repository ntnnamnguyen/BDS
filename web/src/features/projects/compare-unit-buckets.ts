import type { ProjectComparisonSelectableUnit } from "@/features/projects/compare-cashflow";
import {
  formatAreaRangeLabel,
  formatBillionPriceRange,
  parseAreaRangeText,
  parseAreaSqmValue,
  parsePricePerSqmRangeText,
} from "@/features/projects/compare-format";
import { normalizeFloorPlanZones } from "@/features/projects/floor-plan";
import type {
  FloorPlanBlockData,
  PricingBlockData,
} from "@/features/projects/schemas";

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

export interface CompareBucketUnitEntry {
  id: string;
  isFeatured: boolean;
  price: number | null;
  selectable: ProjectComparisonSelectableUnit;
}

export interface CompareCategoryAccumulator {
  fpCount: number;
  ptCount: number;
  fpPrices: number[];
  fpPricePerSqm: number[];
  fpAreas: number[];
  ptPrices: number[];
  ptPricePerSqm: number[];
  ptAreas: number[];
  units: CompareBucketUnitEntry[];
}

export interface FloorPlanCollectionResult {
  zoneCount: number;
  towerCount: number;
  densityValues: Array<string | undefined>;
  elevatorValues: Array<string | undefined>;
  floorValues: Array<string | undefined>;
  unitTypeValues: Array<string | undefined>;
  areaValues: number[];
  pricePerSqmSamples: number[];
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

function getOrCreateBucket(
  buckets: Map<SpecificCompareUnitCategory, CompareCategoryAccumulator>,
  category: SpecificCompareUnitCategory,
): CompareCategoryAccumulator {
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

type NormalizedFloorPlan = ReturnType<
  typeof normalizeFloorPlanZones
>[number]["towers"][number]["plans"][number];

function recordFloorPlanUnit(
  plan: NormalizedFloorPlan,
  buckets: Map<SpecificCompareUnitCategory, CompareCategoryAccumulator>,
  result: FloorPlanCollectionResult,
): void {
  result.unitTypeValues.push(plan.unitType);
  const areaNum = parseAreaSqmValue(plan.areaNet);
  if (areaNum !== null) {
    result.areaValues.push(areaNum);
  }

  let derivedPricePerSqm: number | null = null;
  if (typeof plan.pricePerSqm === "number" && plan.pricePerSqm > 0) {
    derivedPricePerSqm = plan.pricePerSqm;
    result.pricePerSqmSamples.push(plan.pricePerSqm);
  } else if (
    typeof plan.estimatedPrice === "number" &&
    plan.estimatedPrice > 0 &&
    areaNum !== null
  ) {
    derivedPricePerSqm = Math.round(plan.estimatedPrice / areaNum);
    result.pricePerSqmSamples.push(derivedPricePerSqm);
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
  if (!category) return;

  const bucket = getOrCreateBucket(buckets, category);
  bucket.fpCount += 1;
  if (areaNum !== null) bucket.fpAreas.push(areaNum);
  if (derivedPricePerSqm !== null) bucket.fpPricePerSqm.push(derivedPricePerSqm);
  if (derivedTotalPrice !== null) bucket.fpPrices.push(derivedTotalPrice);

  if (!plan.id) return;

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
        typeof plan.estimatedPrice === "number" && plan.estimatedPrice > 0
          ? Math.round(plan.estimatedPrice)
          : null,
      pricePerSqm:
        derivedPricePerSqm !== null ? Math.round(derivedPricePerSqm) : null,
      estimatedRentMonthly: rentMonthly,
      isFeatured: Boolean(plan.isFeatured),
    },
  });
}

export function collectFloorPlanBuckets(
  floorPlanBlocks: readonly FloorPlanBlockData[],
  buckets: Map<SpecificCompareUnitCategory, CompareCategoryAccumulator>,
): FloorPlanCollectionResult {
  const result: FloorPlanCollectionResult = {
    zoneCount: 0,
    towerCount: 0,
    densityValues: [],
    elevatorValues: [],
    floorValues: [],
    unitTypeValues: [],
    areaValues: [],
    pricePerSqmSamples: [],
  };

  for (const fp of floorPlanBlocks) {
    const zones = normalizeFloorPlanZones(fp);
    result.zoneCount += zones.length;
    for (const zone of zones) {
      result.towerCount += zone.towers.length;
      for (const tower of zone.towers) {
        result.densityValues.push(tower.unitsPerFloor);
        result.elevatorValues.push(tower.elevators);
        result.floorValues.push(tower.floors);
        for (const plan of tower.plans) {
          recordFloorPlanUnit(plan, buckets, result);
        }
      }
    }
  }

  return result;
}

export function collectPricingTableBuckets(
  pricingBlocks: readonly PricingBlockData[],
  buckets: Map<SpecificCompareUnitCategory, CompareCategoryAccumulator>,
): void {
  for (const pricingBlock of pricingBlocks) {
    if (!Array.isArray(pricingBlock.priceList)) continue;
    for (const row of pricingBlock.priceList) {
      const category = classifyCompareUnitCategory({
        unitType: row.unitType,
      });
      if (!category) continue;
      const bucket = getOrCreateBucket(buckets, category);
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
}

function resolveRepresentativeUnitId(
  units: readonly CompareBucketUnitEntry[],
): string | null {
  const firstUnit = units[0];
  if (!firstUnit) return null;

  const featured = units.find((unit) => unit.isFeatured);
  if (featured) return featured.id;

  const pricedUnits = units.filter(
    (unit): unit is CompareBucketUnitEntry & { price: number } =>
      unit.price !== null && unit.price > 0,
  );
  const firstPriced = pricedUnits[0];
  if (!firstPriced) return firstUnit.id;

  const sortedPrices = pricedUnits
    .map((unit) => unit.price)
    .sort((a, b) => a - b);
  const medianPrice =
    sortedPrices[Math.floor(sortedPrices.length / 2)] ?? firstPriced.price;
  const closest = pricedUnits.reduce((best, curr) =>
    Math.abs(curr.price - medianPrice) < Math.abs(best.price - medianPrice)
      ? curr
      : best,
  );
  return closest.id;
}

export function finalizeUnitBreakdowns(
  buckets: Map<SpecificCompareUnitCategory, CompareCategoryAccumulator>,
  equityRatioPercent: number,
  equitySource: "ACTIVE_POLICY" | "REFERENCE_30",
): Partial<Record<SpecificCompareUnitCategory, ProjectComparisonUnitBreakdown>> {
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
      representativeUnitId: resolveRepresentativeUnitId(bucket.units),
      selectableUnits,
      source,
    };
  }

  return unitBreakdowns;
}
