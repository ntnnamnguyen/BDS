import type { ProjectComparisonCashflowPolicySource } from "@/features/projects/compare-cashflow";
import { formatPercent } from "@/features/projects/compare-format";
import {
  COMPARE_UNIT_CATEGORY_LABELS,
  COMPARE_UNIT_CATEGORY_ORDER,
  type CompareUnitCategory,
  type ProjectComparisonUnitBreakdown,
  type SpecificCompareUnitCategory,
} from "@/features/projects/compare-unit-buckets";
import type {
  ProjectProductType,
  SalesStatus,
} from "@/features/projects/schemas";
import { formatMillionPerSqm } from "@/lib/format";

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
  tags?: string[];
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

export interface SuggestedComparisonPair {
  slugs: [string, string];
  names: [string, string];
  reason: string | null;
}

export function findStrictWinnerSlug(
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

  const discountCandidates: Array<{ slug: string; primary: number }> = [];
  const htlsCandidates: Array<{
    slug: string;
    primary: number;
    secondary: number;
  }> = [];

  for (const item of items) {
    const discount = item.salesPolicySummary?.maxEarlyDiscountPercent;
    if (typeof discount === "number" && discount > 0) {
      discountCandidates.push({ slug: item.slug, primary: discount });
    }
    const htlsMonths = item.salesPolicySummary?.maxHtlsMonths;
    if (typeof htlsMonths === "number" && htlsMonths > 0) {
      htlsCandidates.push({
        slug: item.slug,
        primary: htlsMonths,
        secondary: item.salesPolicySummary?.maxHtlsLtvPercent ?? 0,
      });
    }
  }

  const bestDiscountSlug = findStrictWinnerSlug(discountCandidates, "desc");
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
        metric: `~${formatMillionPerSqm(winner.referencePricePerSqm)}`,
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
    const seg = segments[i];
    if (!seg) continue;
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
    const first = uniqueProjects[i];
    if (!first?.area) continue;
    for (
      let j = i + 1;
      j < uniqueProjects.length && pairs.length < maxPairs;
      j += 1
    ) {
      const second = uniqueProjects[j];
      if (second?.area && second.area.key === first.area.key) {
        tryAddPair(first, second, `Cùng khu vực ${first.area.label}`);
      }
    }
  }

  // Phase 2: fill remaining slots with consecutive fallback pairs.
  for (let i = 0; i < uniqueProjects.length && pairs.length < maxPairs; i += 1) {
    const first = uniqueProjects[i];
    if (!first) continue;
    for (
      let j = i + 1;
      j < uniqueProjects.length && pairs.length < maxPairs;
      j += 1
    ) {
      const second = uniqueProjects[j];
      if (second) tryAddPair(first, second, null);
    }
  }

  return pairs;
}
