import type { MediaUsageReference } from "@/features/media/schemas";

interface ProjectUsageCandidate {
  id: string;
  name: string;
  slug: string;
  publicationStatus: string;
  thumbnailUrl: string | null;
  legalDossier?: unknown;
  page?: {
    blocks: unknown;
  } | null;
}

interface ArticleUsageCandidate {
  id: string;
  title: string;
  slug: string;
  status: string;
  coverUrl: string;
  content: string;
}

interface MediaTarget {
  targetUrl: string;
  targetPublicId: string;
}

function collectStrings(
  value: unknown,
  pathLabel: string,
  out: Array<{ text: string; location: string }>,
): void {
  if (typeof value === "string") {
    const trimmed = value.trim();
    if (trimmed) out.push({ text: trimmed, location: pathLabel });
    return;
  }

  if (Array.isArray(value)) {
    value.forEach((item, index) => {
      collectStrings(item, `${pathLabel}[${index}]`, out);
    });
    return;
  }

  if (value && typeof value === "object") {
    for (const [key, nested] of Object.entries(
      value as Record<string, unknown>,
    )) {
      collectStrings(nested, `${pathLabel}.${key}`, out);
    }
  }
}

function matchesMediaTarget(
  candidateText: string,
  target: MediaTarget,
  options: { substring?: boolean } = {},
): boolean {
  const { targetUrl, targetPublicId } = target;
  const matchesUrl = options.substring
    ? candidateText.includes(targetUrl)
    : candidateText.trim() === targetUrl;
  return (
    matchesUrl ||
    (Boolean(targetPublicId) && candidateText.includes(targetPublicId))
  );
}

function collectMatchingLocations(
  value: unknown,
  pathLabel: string,
  target: MediaTarget,
  locations: Set<string>,
): void {
  const entries: Array<{ text: string; location: string }> = [];
  collectStrings(value, pathLabel, entries);
  for (const entry of entries) {
    if (matchesMediaTarget(entry.text, target)) {
      locations.add(entry.location);
    }
  }
}

function findProjectMediaLocations(
  project: ProjectUsageCandidate,
  target: MediaTarget,
): string[] {
  const locations = new Set<string>();

  if (
    project.thumbnailUrl &&
    matchesMediaTarget(project.thumbnailUrl, target)
  ) {
    locations.add("thumbnailUrl");
  }

  if (project.legalDossier !== undefined && project.legalDossier !== null) {
    collectMatchingLocations(
      project.legalDossier,
      "legalDossier",
      target,
      locations,
    );
  }

  const blocks = project.page?.blocks;
  if (Array.isArray(blocks)) {
    blocks.forEach((block, index) => {
      const rawType =
        block && typeof block === "object" && "type" in block
          ? (block as { type?: unknown }).type
          : undefined;
      const blockType = typeof rawType === "string" ? rawType : "BLOCK";
      collectMatchingLocations(
        block,
        `Block #${index + 1} (${blockType})`,
        target,
        locations,
      );
    });
  }

  return Array.from(locations);
}

function findArticleMediaLocations(
  article: ArticleUsageCandidate,
  target: MediaTarget,
): string[] {
  const locations = new Set<string>();

  if (article.coverUrl && matchesMediaTarget(article.coverUrl, target)) {
    locations.add("coverUrl");
  }

  if (
    article.content &&
    matchesMediaTarget(article.content, target, { substring: true })
  ) {
    locations.add("article.content");
  }

  return Array.from(locations);
}

/**
 * Scans project metadata/blocks/legal dossier and article covers/bodies for references to a media asset.
 */
export function findMediaReferencesInContent(
  media: { id: string; url: string; publicId: string },
  projects: readonly ProjectUsageCandidate[],
  articles: readonly ArticleUsageCandidate[] = [],
): MediaUsageReference[] {
  const target: MediaTarget = {
    targetUrl: media.url.trim(),
    targetPublicId: media.publicId.trim(),
  };
  const references: MediaUsageReference[] = [];

  for (const project of projects) {
    const locations = findProjectMediaLocations(project, target);
    if (locations.length > 0) {
      references.push({
        projectId: project.id,
        projectName: project.name,
        projectSlug: project.slug,
        publicationStatus: project.publicationStatus,
        locations,
      });
    }
  }

  for (const article of articles) {
    const locations = findArticleMediaLocations(article, target);
    if (locations.length > 0) {
      references.push({
        projectId: article.id,
        projectName: `[Bài viết] ${article.title}`,
        projectSlug: article.slug,
        publicationStatus: article.status,
        locations,
      });
    }
  }

  return references;
}
