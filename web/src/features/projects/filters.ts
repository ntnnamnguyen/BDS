import {
  PRIMARY_BUDGET_BUCKETS,
  resolvePrimaryBudgetBucketForPrice,
} from "@/features/investment/money-presets";
import {
  findHanoiAreaByKeyOrLabel,
  getHanoiAreaLabel,
  HANOI_AREA_GROUPS,
  HANOI_AREA_NAMES,
  matchesHanoiAreaText,
  normalizeAreaTextKey,
  QUICK_HANOI_AREA_CHIPS,
} from "@/features/projects/areas";
import { summarizeLegalDossier } from "@/features/projects/legal-dossier";
import {
  matchesProjectTag,
  normalizeProjectTagKey,
  PRESET_PROJECT_LIFESTYLE_TAGS,
} from "@/features/projects/tags";
import type {
  LegalDossier,
  ProjectBudgetBucket,
  ProjectListQuery,
  ProjectProductType,
} from "@/features/projects/schemas";

export { HANOI_AREA_GROUPS, HANOI_AREA_NAMES, QUICK_HANOI_AREA_CHIPS };

export const PRODUCT_TYPE_FILTER_OPTIONS = [
  { value: "", label: "Tất cả loại hình" },
  { value: "APARTMENT", label: "Căn hộ chung cư" },
  { value: "LOW_RISE", label: "Biệt thự & Thấp tầng" },
] as const;

export const BUDGET_FILTER_OPTIONS = [
  { value: "", label: "Mọi ngân sách" },
  ...PRIMARY_BUDGET_BUCKETS.map((bucket) => ({
    value: bucket.value,
    label: bucket.label,
  })),
] as const;

const BUDGET_BUCKET_LABELS: Record<ProjectBudgetBucket, string> = {
  under_3: "Dưới 3 tỷ",
  "3_5": "3 – 5 tỷ",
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

/** Backward-compatible alias covering all 18 Hanoi-wide canonical areas. */
export const TAY_HO_AREA_CHIPS = HANOI_AREA_NAMES;

export const AREA_FILTER_OPTIONS = [
  { value: "", label: "Tất cả khu vực" },
  ...TAY_HO_AREA_CHIPS.map((area) => ({ value: area, label: area })),
] as const;

export const LIFESTYLE_TAG_FILTER_OPTIONS = [
  { value: "", label: "Mọi nhu cầu" },
  ...PRESET_PROJECT_LIFESTYLE_TAGS.map((tag) => ({ value: tag, label: tag })),
] as const;

const BUDGET_BOUNDS: Record<
  ProjectBudgetBucket,
  { min: number; max: number; inclusiveMin: boolean; inclusiveMax: boolean }
> = {
  under_3: { min: 0, max: 3, inclusiveMin: true, inclusiveMax: false },
  "3_5": { min: 3, max: 5, inclusiveMin: true, inclusiveMax: false },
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
  return resolvePrimaryBudgetBucketForPrice(priceVnd).value;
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
  areaKey?: string | null;
  description?: string | null;
  tags?: readonly string[] | null;
  productType?: ProjectProductType | null;
  minPriceBillion?: number | null;
  maxPriceBillion?: number | null;
  legalDossier?: unknown;
}

export function normalizeProjectAreaKey(value: string): string {
  return normalizeAreaTextKey(value);
}

export function matchesProjectArea(
  project: ProjectFilterCandidate,
  area: string | undefined,
): boolean {
  const needle = area ? normalizeProjectAreaKey(area) : "";
  if (!needle) return true;

  const canonical = findHanoiAreaByKeyOrLabel(area);
  if (canonical) {
    const projectCanonical = findHanoiAreaByKeyOrLabel(project.areaKey);
    if (projectCanonical) {
      return projectCanonical.key === canonical.key;
    }

    return matchesHanoiAreaText(canonical, {
      location: project.location,
      textFields: [project.name, project.slug],
    });
  }

  const textFields = [project.location, project.name, project.slug];

  return textFields
    .filter((value): value is string => typeof value === "string")
    .some((value) => normalizeProjectAreaKey(value).includes(needle));
}

export function matchesProjectSearch(
  project: ProjectFilterCandidate,
  query: string | undefined,
): boolean {
  const trimmed = query?.trim();
  const needle = trimmed?.toLocaleLowerCase("vi");
  if (!trimmed || !needle) return true;

  const areaLabel = getHanoiAreaLabel(project.areaKey);
  if (areaLabel) {
    const matchedArea = findHanoiAreaByKeyOrLabel(trimmed);
    if (matchedArea && matchedArea.label === areaLabel) {
      return true;
    }
  }

  const textFields = [
    project.name,
    project.slug,
    project.location,
    areaLabel,
    project.description,
    ...(Array.isArray(project.tags) ? project.tags : []),
  ];

  return textFields
    .filter((value): value is string => typeof value === "string")
    .some((value) => value.toLocaleLowerCase("vi").includes(needle));
}

function normalizeQueryFilterValues(
  candidates: readonly unknown[],
  getKey: (value: string) => string,
): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of candidates) {
    if (typeof raw !== "string") continue;
    const cleaned = raw.trim().replace(/\s+/g, " ");
    if (!cleaned) continue;
    const key = getKey(cleaned);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }

  return result;
}

export function normalizeQueryAreaList(input: {
  area?: string;
  areas?: readonly string[];
}): string[] {
  const candidates: unknown[] = [
    ...(Array.isArray(input.areas) ? input.areas : []),
    ...(typeof input.area === "string" ? [input.area] : []),
  ];
  const canonicalized = candidates.map((raw) => {
    if (typeof raw !== "string") return raw;
    const cleaned = raw.trim().replace(/\s+/g, " ");
    return findHanoiAreaByKeyOrLabel(cleaned)?.label ?? cleaned;
  });
  return normalizeQueryFilterValues(canonicalized, normalizeProjectAreaKey);
}

export function normalizeQueryTagList(input: {
  tag?: string;
  tags?: readonly string[];
}): string[] {
  const candidates: unknown[] = [
    ...(Array.isArray(input.tags) ? input.tags : []),
    ...(typeof input.tag === "string" ? [input.tag] : []),
  ];
  return normalizeQueryFilterValues(candidates, normalizeProjectTagKey);
}

export function orderAreaChipsWithActiveFirst<T extends { value: string }>(
  chips: readonly T[],
  activeAreas: readonly string[] | string | undefined,
): T[] {
  const normalizedAreas = Array.isArray(activeAreas)
    ? normalizeQueryAreaList({ areas: activeAreas })
    : typeof activeAreas === "string"
      ? normalizeQueryAreaList({ area: activeAreas })
      : [];

  if (normalizedAreas.length === 0) return [...chips];

  const chipByKey = new Map<string, T>();
  for (const chip of chips) {
    const key = normalizeProjectAreaKey(chip.value);
    if (key && !chipByKey.has(key)) {
      chipByKey.set(key, chip);
    }
  }

  const firstChip = chips[0];
  const hasLabel = firstChip !== undefined && "label" in firstChip;
  const seenKeys = new Set<string>();
  const result: T[] = [];

  for (const activeArea of normalizedAreas) {
    const key = normalizeProjectAreaKey(activeArea);
    if (!key || seenKeys.has(key)) continue;
    seenKeys.add(key);
    const matched = chipByKey.get(key);
    if (matched) {
      result.push(matched);
    } else {
      result.push(
        hasLabel
          ? ({ value: activeArea, label: activeArea } as unknown as T)
          : ({ value: activeArea } as T),
      );
    }
  }

  for (const chip of chips) {
    const key = normalizeProjectAreaKey(chip.value);
    if (!seenKeys.has(key)) {
      seenKeys.add(key);
      result.push(chip);
    }
  }

  return result;
}

export function orderLifestyleTagsWithActiveFirst(
  presetTags: readonly string[],
  activeTags: readonly string[],
): string[] {
  const presetByKey = new Map<string, string>();
  for (const preset of presetTags) {
    const cleaned = preset.trim().replace(/\s+/g, " ");
    if (!cleaned) continue;
    const key = normalizeProjectTagKey(cleaned);
    if (!presetByKey.has(key)) {
      presetByKey.set(key, cleaned);
    }
  }

  const seen = new Set<string>();
  const result: string[] = [];

  for (const raw of activeTags) {
    const cleaned = raw.trim().replace(/\s+/g, " ");
    if (!cleaned) continue;
    const key = normalizeProjectTagKey(cleaned);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(presetByKey.get(key) ?? cleaned);
  }

  for (const preset of presetTags) {
    const cleaned = preset.trim().replace(/\s+/g, " ");
    if (!cleaned) continue;
    const key = normalizeProjectTagKey(cleaned);
    if (seen.has(key)) continue;
    seen.add(key);
    result.push(cleaned);
  }

  return result;
}

export function matchesProjectQueryFilters(
  project: ProjectFilterCandidate,
  query: Pick<
    ProjectListQuery,
    | "search"
    | "area"
    | "areas"
    | "productType"
    | "budget"
    | "minLegalMilestones"
    | "tag"
    | "tags"
  >,
): boolean {
  if (query.productType && project.productType !== query.productType) {
    return false;
  }
  const queryTags = normalizeQueryTagList(query);
  if (
    queryTags.length > 0 &&
    !queryTags.every((tag) => matchesProjectTag(project.tags, tag))
  ) {
    return false;
  }
  const queryAreas = normalizeQueryAreaList(query);
  if (
    queryAreas.length > 0 &&
    !queryAreas.some((area) => matchesProjectArea(project, area))
  ) {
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
