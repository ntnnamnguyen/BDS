import { summarizeLegalDossier } from "@/features/projects/legal-dossier";
import { matchesProjectTag } from "@/features/projects/tags";
import type {
  LegalDossier,
  ProjectBudgetBucket,
  ProjectListQuery,
  ProjectProductType,
} from "@/features/projects/schemas";

export const PRODUCT_TYPE_FILTER_OPTIONS = [
  { value: "", label: "Tất cả loại hình" },
  { value: "APARTMENT", label: "Căn hộ chung cư" },
  { value: "LOW_RISE", label: "Biệt thự & Thấp tầng" },
] as const;

export const BUDGET_FILTER_OPTIONS = [
  { value: "", label: "Mọi ngân sách" },
  { value: "under_5", label: "Dưới 5 tỷ" },
  { value: "5_10", label: "5 – 10 tỷ" },
  { value: "10_15", label: "10 – 15 tỷ" },
  { value: "15_30", label: "15 – 30 tỷ" },
  { value: "30_50", label: "30 – 50 tỷ" },
  { value: "over_50", label: "Trên 50 tỷ" },
] as const;

const BUDGET_BUCKET_LABELS: Record<ProjectBudgetBucket, string> = {
  under_5: "Dưới 5 tỷ",
  "5_10": "5 – 10 tỷ",
  "10_15": "10 – 15 tỷ",
  under_15: "Dưới 15 tỷ",
  "15_30": "15 – 30 tỷ",
  "30_50": "30 – 50 tỷ",
  over_50: "Trên 50 tỷ",
};

export const LEGAL_MILESTONE_FILTER_OPTIONS = [
  { value: "", label: "Mọi mức pháp lý" },
  { value: "5", label: "Từ 5/6 mốc đã xác minh" },
  { value: "6", label: "Hoàn tất 6/6 mốc" },
] as const;

export const TAY_HO_AREA_CHIPS = [
  "Starlake Tây Hồ Tây",
  "Ciputra",
  "Ngoại Giao Đoàn",
  "Quảng An",
  "Phú Thượng",
  "Tây Hồ",
] as const;

const BUDGET_BOUNDS: Record<
  ProjectBudgetBucket,
  { min: number; max: number; inclusiveMin: boolean; inclusiveMax: boolean }
> = {
  under_5: { min: 0, max: 5, inclusiveMin: true, inclusiveMax: false },
  "5_10": { min: 5, max: 10, inclusiveMin: true, inclusiveMax: false },
  "10_15": { min: 10, max: 15, inclusiveMin: true, inclusiveMax: false },
  under_15: { min: 0, max: 15, inclusiveMin: true, inclusiveMax: false },
  "15_30": { min: 15, max: 30, inclusiveMin: true, inclusiveMax: true },
  "30_50": { min: 30, max: 50, inclusiveMin: false, inclusiveMax: true },
  over_50: {
    min: 50,
    max: Number.POSITIVE_INFINITY,
    inclusiveMin: false,
    inclusiveMax: true,
  },
};

export function resolveBudgetBucketForPrice(
  priceVnd: number,
): ProjectBudgetBucket {
  const priceBillion = Number.isFinite(priceVnd)
    ? Math.max(0, priceVnd) / 1_000_000_000
    : 0;
  if (priceBillion < 5) return "under_5";
  if (priceBillion < 10) return "5_10";
  if (priceBillion < 15) return "10_15";
  if (priceBillion <= 30) return "15_30";
  if (priceBillion <= 50) return "30_50";
  return "over_50";
}

export function matchesProjectBudget(
  minPriceBillion: number | null | undefined,
  maxPriceBillion: number | null | undefined,
  bucket: ProjectBudgetBucket | undefined,
): boolean {
  if (!bucket) return true;
  const low = minPriceBillion ?? maxPriceBillion;
  const high = maxPriceBillion ?? minPriceBillion;
  if (low === null || low === undefined || high === null || high === undefined) {
    return false;
  }

  const range = BUDGET_BOUNDS[bucket];
  const aboveMin = range.inclusiveMin ? high >= range.min : high > range.min;
  const belowMax = range.inclusiveMax ? low <= range.max : low < range.max;
  return aboveMin && belowMax;
}

export function matchesProjectMinLegalMilestones(
  legalDossier: LegalDossier | null | undefined,
  minMilestones: number | undefined,
): boolean {
  if (!minMilestones) return true;
  if (!legalDossier || legalDossier.milestones.length === 0) return false;
  const summary = summarizeLegalDossier(legalDossier);
  return summary.verifiedCount >= minMilestones;
}

export interface ProjectFilterCandidate {
  name?: string | null;
  slug?: string | null;
  location?: string | null;
  description?: string | null;
  tags?: readonly string[] | null;
  productType?: ProjectProductType | null;
  minPriceBillion?: number | null;
  maxPriceBillion?: number | null;
  legalDossier?: unknown;
}

export function matchesProjectSearch(
  project: ProjectFilterCandidate,
  query: string | undefined,
): boolean {
  const needle = query?.trim().toLocaleLowerCase("vi");
  if (!needle) return true;

  const textFields = [
    project.name,
    project.slug,
    project.location,
    project.description,
    ...(Array.isArray(project.tags) ? project.tags : []),
  ];

  return textFields
    .filter((value): value is string => typeof value === "string")
    .some((value) => value.toLocaleLowerCase("vi").includes(needle));
}

export function matchesProjectQueryFilters(
  project: ProjectFilterCandidate,
  query: Pick<
    ProjectListQuery,
    "search" | "productType" | "budget" | "minLegalMilestones" | "tag"
  >,
): boolean {
  if (query.productType && project.productType !== query.productType) {
    return false;
  }
  if (!matchesProjectTag(project.tags, query.tag)) {
    return false;
  }
  if (!matchesProjectSearch(project, query.search)) {
    return false;
  }
  if (
    !matchesProjectBudget(
      project.minPriceBillion,
      project.maxPriceBillion,
      query.budget,
    )
  ) {
    return false;
  }
  if (
    !matchesProjectMinLegalMilestones(
      (project.legalDossier as LegalDossier | null | undefined) ?? null,
      query.minLegalMilestones,
    )
  ) {
    return false;
  }
  return true;
}

export function getBudgetBucketLabel(
  bucket: ProjectBudgetBucket | undefined,
): string | null {
  if (!bucket) return null;
  return BUDGET_BUCKET_LABELS[bucket] ?? null;
}
