import { isPostIndexable } from "@/features/insights/editorial";
import type { PostSummary } from "@/features/insights/schemas";
import {
  findHanoiAreaByKeyOrLabel,
  matchesHanoiAreaText,
} from "@/features/projects/areas";
import { normalizeVietnameseText } from "@/lib/format";

export interface RelatedArticleCandidate {
  summary: PostSummary;
  content?: string;
}

export interface RankRelatedArticlesInput {
  projectSlug: string;
  projectName: string;
  areaKey?: string | null;
  limit?: number;
}

function escapeRegExp(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
}

function buildAreaKeywords(areaKey?: string | null): string[] {
  if (!areaKey?.trim()) return [];
  const area = findHanoiAreaByKeyOrLabel(areaKey);
  if (!area) return [];

  const rawValues = [area.label, area.shortLabel, ...area.aliases];
  const unique = new Set<string>();
  for (const raw of rawValues) {
    if (!raw?.trim()) continue;
    const normalized = normalizeVietnameseText(raw).trim();
    if (normalized.length >= 3) {
      unique.add(normalized);
    }
  }
  return Array.from(unique);
}

/**
 * Pure helper ranking indexable articles related to a project dossier.
 * Direct `/projects/<slug>` links in article content always rank highest,
 * followed by project name/slug matches and canonical area label/alias matches.
 * Never returns article body `content`.
 */
export function rankRelatedArticlesForProject(
  candidates: readonly RelatedArticleCandidate[],
  input: RankRelatedArticlesInput,
): PostSummary[] {
  const limit = Math.max(1, input.limit ?? 3);
  const cleanSlug = input.projectSlug.trim().toLowerCase();
  const normalizedName = normalizeVietnameseText(input.projectName).trim();
  const normalizedSlugWords = cleanSlug.replace(/-+/g, " ").trim();
  const areaKeywords = buildAreaKeywords(input.areaKey);
  const directLinkPattern = cleanSlug
    ? new RegExp(`/projects/${escapeRegExp(cleanSlug)}(?:[/?#"'\\s)\\]]|$)`, "i")
    : null;

  const scored: Array<{ summary: PostSummary; score: number; index: number }> =
    [];

  for (let index = 0; index < candidates.length; index += 1) {
    const candidate = candidates[index];
    if (!candidate || !isPostIndexable(candidate.summary)) continue;

    let score = 0;
    const content = candidate.content ?? "";
    const metaText = normalizeVietnameseText(
      [
        candidate.summary.title,
        candidate.summary.excerpt,
        candidate.summary.slug.replace(/-+/g, " "),
      ].join(" "),
    );

    if (directLinkPattern && directLinkPattern.test(content)) {
      score += 100;
    }

    if (
      (normalizedName.length >= 3 && metaText.includes(normalizedName)) ||
      (normalizedSlugWords.length >= 3 &&
        metaText.includes(normalizedSlugWords))
    ) {
      score += 40;
    }

    if (
      areaKeywords.length > 0 &&
      areaKeywords.some((keyword) => metaText.includes(keyword))
    ) {
      score += 15;
    }

    if (score > 0) {
      scored.push({ summary: candidate.summary, score, index });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const updatedCmp = (b.summary.updated || "").localeCompare(
      a.summary.updated || "",
    );
    if (updatedCmp !== 0) return updatedCmp;
    return a.index - b.index;
  });

  return scored.slice(0, limit).map((item) => item.summary);
}

export interface RankRelatedArticlesForAreaInput {
  areaKey: string;
  projectSlugs?: readonly string[];
  limit?: number;
}

/**
 * Pure helper ranking indexable articles related to a canonical Hanoi area.
 * Reuses `matchesHanoiAreaText` so `excludeKeywords` prevents false positives
 * (e.g. "Starlake Tây Hồ Tây" never leaks into `/areas/tay-ho`).
 */
export function rankRelatedArticlesForArea(
  candidates: readonly RelatedArticleCandidate[],
  input: RankRelatedArticlesForAreaInput,
): PostSummary[] {
  const limit = Math.max(1, input.limit ?? 4);
  const area = findHanoiAreaByKeyOrLabel(input.areaKey);
  const projectLinkPatterns = (input.projectSlugs ?? [])
    .map((slug) => slug.trim().toLowerCase())
    .filter((slug) => slug.length > 0)
    .map(
      (slug) =>
        new RegExp(`/projects/${escapeRegExp(slug)}(?:[/?#"'\\s)\\]]|$)`, "i"),
    );

  const scored: Array<{ summary: PostSummary; score: number; index: number }> =
    [];

  for (let index = 0; index < candidates.length; index += 1) {
    const candidate = candidates[index];
    if (!candidate || !isPostIndexable(candidate.summary)) continue;

    let score = 0;
    const content = candidate.content ?? "";

    if (
      projectLinkPatterns.length > 0 &&
      content.length > 0 &&
      projectLinkPatterns.some((pattern) => pattern.test(content))
    ) {
      score += 100;
    }

    if (area) {
      if (
        matchesHanoiAreaText(area, {
          textFields: [
            candidate.summary.title,
            candidate.summary.excerpt,
            candidate.summary.slug.replace(/-+/g, " "),
          ],
          includeLabel: true,
        })
      ) {
        score += 30;
      }

      if (
        content.trim().length > 0 &&
        matchesHanoiAreaText(area, {
          textFields: [content],
          includeLabel: true,
        })
      ) {
        score += 10;
      }
    }

    if (score > 0) {
      scored.push({ summary: candidate.summary, score, index });
    }
  }

  scored.sort((a, b) => {
    if (b.score !== a.score) return b.score - a.score;
    const updatedCmp = (b.summary.updated || "").localeCompare(
      a.summary.updated || "",
    );
    if (updatedCmp !== 0) return updatedCmp;
    return a.index - b.index;
  });

  return scored.slice(0, limit).map((item) => item.summary);
}
