import { normalizeFloorPlanZones } from "@/features/projects/floor-plan";
import { summarizeLegalDossier } from "@/features/projects/legal-dossier";
import {
  formatProjectHandoverLabel,
  getProductTypeLabel,
  getSalesStatusLabel,
  isProjectBlock,
  type FloorPlanBlockData,
  type ProjectDetail,
  type ProjectProductType,
  type SalesStatus,
} from "@/features/projects/schemas";

export const MAX_COMPARE_PROJECTS = 3;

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
  priceRange: string | null;
  priceAsOf: string | null;
  referencePricePerSqm: number | null;
  pricePerSqmRange: { min: number; max: number } | null;
  expectedYield: string | null;
  yieldAssumptions: string | null;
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

function formatAreaNumber(value: number): string {
  return Number.isInteger(value)
    ? String(value)
    : value.toFixed(1).replace(".", ",");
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

/** Builds a `/projects/compare` href from up to `MAX_COMPARE_PROJECTS` normalized slugs. */
export function buildCompareProjectsHref(slugs: readonly string[]): string {
  const clean = slugs
    .map((slug) => slug.trim())
    .filter(Boolean)
    .slice(0, MAX_COMPARE_PROJECTS);
  if (clean.length === 0) return "/projects/compare";
  return `/projects/compare?slugs=${clean.map((slug) => encodeURIComponent(slug)).join(",")}`;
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

export function extractProjectComparisonMetrics(
  project: ProjectDetail,
): ProjectComparisonItem {
  const safeBlocks = (project.page?.blocks ?? []).filter(isProjectBlock);
  const floorPlanBlocks = safeBlocks
    .filter(
      (block): block is Extract<typeof block, { type: "FLOOR_PLAN" }> =>
        block.type === "FLOOR_PLAN",
    )
    .map((block) => block.data as FloorPlanBlockData);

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
          if (typeof plan.pricePerSqm === "number" && plan.pricePerSqm > 0) {
            pricePerSqmSamples.push(plan.pricePerSqm);
          } else if (
            typeof plan.estimatedPrice === "number" &&
            plan.estimatedPrice > 0 &&
            areaNum !== null
          ) {
            pricePerSqmSamples.push(Math.round(plan.estimatedPrice / areaNum));
          }
        }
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

  const areaRangeLabel = areaRangeSqm
    ? areaRangeSqm.min === areaRangeSqm.max
      ? `${formatAreaNumber(areaRangeSqm.min)} m²`
      : `${formatAreaNumber(areaRangeSqm.min)} – ${formatAreaNumber(areaRangeSqm.max)} m²`
    : null;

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
    priceRange: project.priceRange,
    priceAsOf: project.priceAsOf ?? null,
    referencePricePerSqm,
    pricePerSqmRange,
    expectedYield: project.expectedYield,
    yieldAssumptions: project.yieldAssumptions ?? null,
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
    pros: project.analysis?.pros ?? [],
    cons: project.analysis?.cons ?? [],
    notSuitableFor: project.analysis?.notSuitableFor ?? [],
    investmentTarget: project.analysis?.investmentTarget?.trim() || null,
  };
}

export function computeComparisonBenchmark(
  items: readonly ProjectComparisonItem[],
): ProjectComparisonBenchmark {
  const prices = items
    .map((item) => item.referencePricePerSqm)
    .filter((value): value is number => typeof value === "number" && value > 0);

  if (prices.length === 0) {
    return {
      itemsWithPriceCount: 0,
      averagePricePerSqm: null,
      minPricePerSqm: null,
      maxPricePerSqm: null,
    };
  }

  return {
    itemsWithPriceCount: prices.length,
    averagePricePerSqm: Math.round(
      prices.reduce((sum, price) => sum + price, 0) / prices.length,
    ),
    minPricePerSqm: Math.min(...prices),
    maxPricePerSqm: Math.max(...prices),
  };
}
