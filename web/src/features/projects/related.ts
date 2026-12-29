import { isProjectComplete } from "@/features/projects/completeness";
import type {
  ProjectAreaKey,
  ProjectProductType,
  ProjectSummary,
} from "@/features/projects/schemas";

export interface ProjectRelatedLinkItem {
  id: string;
  slug: string;
  name: string;
  location: string | null;
  areaKey?: ProjectAreaKey | null;
  productType: ProjectProductType;
  priceRange: string | null;
  handoverTime?: string | null;
}

export interface RankRelatedProjectsInput {
  excludeProjectId: string;
  areaKey?: string | null;
  productType?: ProjectProductType | null;
  limit?: number;
}

/**
 * Pure helper selecting complete published projects related to the active dossier.
 * Prioritizes matching `areaKey`, then matching `productType`, while preserving
 * incoming order (`featured` / `sortOrder` / `updatedAt`) for ties.
 */
export function rankRelatedProjects(
  candidates: readonly ProjectSummary[],
  input: RankRelatedProjectsInput,
): ProjectRelatedLinkItem[] {
  const limit = Math.max(1, input.limit ?? 3);
  const targetArea = input.areaKey?.trim().toLowerCase() || null;
  const targetType = input.productType ?? null;

  const scored: Array<{ item: ProjectSummary; score: number; index: number }> =
    [];

  for (let index = 0; index < candidates.length; index += 1) {
    const candidate = candidates[index];
    if (!candidate) continue;
    if (candidate.id === input.excludeProjectId) continue;
    if (candidate.publicationStatus !== "PUBLISHED") continue;
    if (!isProjectComplete(candidate)) continue;

    let score = 0;
    const candidateArea = candidate.areaKey?.trim().toLowerCase() || null;
    if (targetArea && candidateArea && candidateArea === targetArea) {
      score += 100;
    }
    if (targetType && candidate.productType === targetType) {
      score += 20;
    }

    scored.push({ item: candidate, score, index });
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    return a.index - b.index;
  });

  return scored.slice(0, limit).map(({ item }) => ({
    id: item.id,
    slug: item.slug,
    name: item.name,
    location: item.location,
    areaKey: item.areaKey ?? null,
    productType: item.productType,
    priceRange: item.priceRange,
    handoverTime: item.handoverTime ?? null,
  }));
}
