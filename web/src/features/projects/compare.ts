import type { ProjectSalesPolicyVersion } from "@/features/investment/policy-schema";
import type {
  ProjectComparisonItem,
  ProjectComparisonSalesPolicySummary,
} from "@/features/projects/compare-benchmark";
import {
  isValidSchemeCode,
  isValidUnitOverrideId,
  sanitizeCompareOverridesForSlugs,
  type ComparePaymentMode,
  type ProjectComparisonCashflowPolicySource,
} from "@/features/projects/compare-cashflow";
import {
  formatAreaRangeLabel,
  formatPercent,
  truncateCompactText,
  uniqueNonEmpty,
} from "@/features/projects/compare-format";
import {
  collectFloorPlanBuckets,
  collectPricingTableBuckets,
  finalizeUnitBreakdowns,
  type CompareCategoryAccumulator,
  type CompareUnitCategory,
  type SpecificCompareUnitCategory,
} from "@/features/projects/compare-unit-buckets";
import { summarizeLegalDossier } from "@/features/projects/legal-dossier";
import { normalizeProjectTags } from "@/features/projects/tags";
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
  type SalesPolicyBlockData,
} from "@/features/projects/schemas";

export {
  COMPARE_UNIT_CATEGORY_LABELS,
  COMPARE_UNIT_CATEGORY_ORDER,
  classifyCompareUnitCategory,
  type CompareUnitCategory,
  type ProjectComparisonUnitBreakdown,
  type SpecificCompareUnitCategory,
} from "@/features/projects/compare-unit-buckets";
export {
  applyUnitCategoryToComparison,
  buildSuggestedComparisonPairs,
  computeComparisonBenchmark,
  getAvailableCompareUnitCategories,
  type CompareUnitCategoryOption,
  type ProjectComparisonBenchmark,
  type ProjectComparisonHighlightItem,
  type ProjectComparisonItem,
  type ProjectComparisonSalesPolicySummary,
  type SuggestedComparisonPair,
} from "@/features/projects/compare-benchmark";
export {
  formatBillionPriceRange,
  parseAreaRangeText,
  parseAreaSqmValue,
  parsePricePerSqmRangeText,
} from "@/features/projects/compare-format";
export {
  computeComparisonTagsDiff,
  type ComparisonTagsDiffResult,
  type ProjectComparisonTagPartition,
} from "@/features/projects/compare-tags";

export const MAX_COMPARE_PROJECTS = 3;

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

function summarizeActivePolicyLoanMetrics(
  schemes: ProjectSalesPolicyVersion["schemes"],
): {
  maxEarlyDiscountPercent: number | null;
  maxHtlsMonths: number | null;
  maxHtlsLtvPercent: number | null;
  bestHtlsRate: number;
  maxLtvPercent: number | null;
} {
  let maxEarlyDiscountPercent: number | null = null;
  let maxHtlsMonths: number | null = null;
  let maxHtlsLtvPercent: number | null = null;
  let bestHtlsRate = 0;
  let maxLtvPercent: number | null = null;

  for (const scheme of schemes) {
    if (scheme.category === "EARLY_PAYMENT") {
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

    const loan = scheme.loanConfig;
    if (!loan) continue;

    if (Number.isFinite(loan.maxLtvPercent) && loan.maxLtvPercent > 0) {
      const roundedMaxLtv = Math.round(loan.maxLtvPercent * 10) / 10;
      if (maxLtvPercent === null || roundedMaxLtv > maxLtvPercent) {
        maxLtvPercent = roundedMaxLtv;
      }
    }

    if (!Number.isFinite(loan.htlsMonths) || loan.htlsMonths <= 0) continue;

    const months = Math.round(loan.htlsMonths);
    const htlsLtv =
      Number.isFinite(loan.htlsLtvPercent) && loan.htlsLtvPercent > 0
        ? Math.round(loan.htlsLtvPercent * 10) / 10
        : null;
    const isBetter =
      maxHtlsMonths === null ||
      months > maxHtlsMonths ||
      (months === maxHtlsMonths && (htlsLtv ?? 0) > (maxHtlsLtvPercent ?? 0));
    if (isBetter) {
      maxHtlsMonths = months;
      maxHtlsLtvPercent = htlsLtv;
      bestHtlsRate = Number.isFinite(loan.htlsRate)
        ? Math.max(0, loan.htlsRate)
        : 0;
    }
  }

  return {
    maxEarlyDiscountPercent,
    maxHtlsMonths,
    maxHtlsLtvPercent,
    bestHtlsRate,
    maxLtvPercent,
  };
}

function extractSalesPolicySummary(
  activePolicy: ProjectSalesPolicyVersion | null | undefined,
  safeBlocks: readonly ProjectBlock[],
): ProjectComparisonSalesPolicySummary | null {
  if (activePolicy && activePolicy.schemes.length > 0) {
    const {
      maxEarlyDiscountPercent,
      maxHtlsMonths,
      maxHtlsLtvPercent,
      bestHtlsRate,
      maxLtvPercent,
    } = summarizeActivePolicyLoanMetrics(activePolicy.schemes);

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

  if (fallbackTitles.length === 0) return null;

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

export function extractProjectComparisonMetrics(
  project: ProjectDetail,
  activePolicy?: ProjectSalesPolicyVersion | null,
): ProjectComparisonItem {
  const safeBlocks = (project.page?.blocks ?? []).filter(isProjectBlock);
  const financialLabBlock = safeBlocks.find(
    (block): block is Extract<typeof block, { type: "FINANCIAL_LAB" }> =>
      block.type === "FINANCIAL_LAB",
  );
  const cashflowPolicySource: ProjectComparisonCashflowPolicySource = {
    activePolicy:
      activePolicy && activePolicy.schemes.length > 0
        ? structuredClone(activePolicy)
        : null,
    financialLabData: financialLabBlock
      ? (structuredClone(financialLabBlock.data) as FinancialLabBlockData)
      : null,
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

  const buckets = new Map<
    SpecificCompareUnitCategory,
    CompareCategoryAccumulator
  >();
  const floorPlanMetrics = collectFloorPlanBuckets(floorPlanBlocks, buckets);
  collectPricingTableBuckets(pricingBlocks, buckets);

  const areaRangeSqm =
    floorPlanMetrics.areaValues.length > 0
      ? {
          min: Math.min(...floorPlanMetrics.areaValues),
          max: Math.max(...floorPlanMetrics.areaValues),
        }
      : null;
  const pricePerSqmSamples = floorPlanMetrics.pricePerSqmSamples;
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

  const legalSummary =
    project.legalDossier && project.legalDossier.milestones.length > 0
      ? summarizeLegalDossier(project.legalDossier)
      : null;
  const densities = uniqueNonEmpty(floorPlanMetrics.densityValues);
  const elevators = uniqueNonEmpty(floorPlanMetrics.elevatorValues);
  const floors = uniqueNonEmpty(floorPlanMetrics.floorValues);
  const salesStatusText = getSalesStatusLabel(project.salesStatus);
  const handoverText = formatProjectHandoverLabel({
    handoverTime: project.handoverTime,
    salesStatus: project.salesStatus,
    legalDossier: project.legalDossier,
  });
  const salesPolicySummary = extractSalesPolicySummary(
    activePolicy,
    safeBlocks,
  );
  const activeMaxLtv =
    salesPolicySummary?.source === "ACTIVE_POLICY"
      ? salesPolicySummary.maxLtvPercent
      : null;
  const hasActivePolicyLtv =
    typeof activeMaxLtv === "number" && activeMaxLtv > 0 && activeMaxLtv < 100;
  const equityRatioPercent = hasActivePolicyLtv
    ? Math.min(90, Math.max(10, Math.round(100 - activeMaxLtv)))
    : 30;
  const equitySource: "ACTIVE_POLICY" | "REFERENCE_30" = hasActivePolicyLtv
    ? "ACTIVE_POLICY"
    : "REFERENCE_30";

  return {
    id: project.id,
    slug: project.slug,
    name: project.name,
    productType: project.productType,
    productTypeLabel: getProductTypeLabel(project.productType),
    tags: normalizeProjectTags(project.tags),
    location: project.location,
    thumbnailUrl: project.thumbnailUrl,
    photoTakenAt: project.photoTakenAt ?? null,
    salesStatus: project.salesStatus,
    salesStatusLabel:
      handoverText && handoverText !== salesStatusText
        ? `${salesStatusText} · ${handoverText}`
        : salesStatusText,
    handoverLabel: handoverText?.trim() || null,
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
    zoneCount: floorPlanMetrics.zoneCount,
    towerCount: floorPlanMetrics.towerCount,
    unitDensitySummary: densities.length > 0 ? densities.join(" · ") : null,
    elevatorSummary: elevators.length > 0 ? elevators.join(" · ") : null,
    floorsSummary: floors.length > 0 ? floors.join(" · ") : null,
    areaRangeSqm,
    areaRangeLabel: formatAreaRangeLabel(areaRangeSqm),
    unitTypes: uniqueNonEmpty(floorPlanMetrics.unitTypeValues),
    hasFinancialLab: Boolean(financialLabBlock),
    cashflowPolicySource,
    unitBreakdowns: finalizeUnitBreakdowns(
      buckets,
      equityRatioPercent,
      equitySource,
    ),
    pros: project.analysis?.pros ?? [],
    cons: project.analysis?.cons ?? [],
    notSuitableFor: project.analysis?.notSuitableFor ?? [],
    investmentTarget: project.analysis?.investmentTarget?.trim() || null,
  };
}
