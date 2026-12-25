import type { ProjectComparisonItem } from "@/features/projects/compare-benchmark";
import {
  normalizeProjectTagKey,
  normalizeProjectTags,
} from "@/features/projects/tags";

export interface ProjectComparisonTagPartition {
  distinctive: string[];
  shared: string[];
  allOrdered: string[];
}

export interface ComparisonTagsDiffResult {
  hasAnyTags: boolean;
  hasDifference: boolean;
  sharedKeys: string[];
  bySlug: Record<string, ProjectComparisonTagPartition>;
}

/**
 * Partitions normalized project tags into distinctive (not present on every item)
 * and shared (present on every item when comparing >= 2 projects).
 */
export function computeComparisonTagsDiff(
  items: readonly Pick<ProjectComparisonItem, "slug" | "tags">[],
): ComparisonTagsDiffResult {
  const normalizedEntries = items.map((item) => {
    const tags = normalizeProjectTags(item.tags);
    const keys = tags.map(normalizeProjectTagKey);
    return {
      slug: item.slug,
      tags,
      keys,
      keySet: new Set(keys),
    };
  });

  const hasAnyTags = normalizedEntries.some((entry) => entry.tags.length > 0);
  const firstEntry = normalizedEntries[0];
  const sharedKeys =
    normalizedEntries.length >= 2 && firstEntry
      ? firstEntry.keys.filter((key) =>
          normalizedEntries.every((entry) => entry.keySet.has(key)),
        )
      : [];
  const sharedKeySet = new Set(sharedKeys);

  const bySlug: Record<string, ProjectComparisonTagPartition> = {};
  for (const entry of normalizedEntries) {
    const distinctive: string[] = [];
    const shared: string[] = [];

    for (let index = 0; index < entry.tags.length; index += 1) {
      const tag = entry.tags[index];
      const key = entry.keys[index];
      if (!tag || !key) continue;
      if (sharedKeySet.has(key)) {
        shared.push(tag);
      } else {
        distinctive.push(tag);
      }
    }

    bySlug[entry.slug] = {
      distinctive,
      shared,
      allOrdered: [...distinctive, ...shared],
    };
  }

  const hasDifference =
    normalizedEntries.length >= 2 &&
    normalizedEntries.some(
      (entry) => (bySlug[entry.slug]?.distinctive.length ?? 0) > 0,
    );

  return {
    hasAnyTags,
    hasDifference,
    sharedKeys,
    bySlug,
  };
}
