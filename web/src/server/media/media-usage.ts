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

function collectStrings(
  value: unknown,
  pathLabel: string,
  out: Array<{ text: string; location: string }>,
) {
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

export function findMediaReferencesInContent(
  media: { id: string; url: string; publicId: string },
  projects: readonly ProjectUsageCandidate[],
  articles: readonly ArticleUsageCandidate[] = [],
): MediaUsageReference[] {
  const targetUrl = media.url.trim();
  const targetPublicId = media.publicId.trim();
  const references: MediaUsageReference[] = [];

  for (const project of projects) {
    const locations = new Set<string>();

    if (
      project.thumbnailUrl &&
      (project.thumbnailUrl.trim() === targetUrl ||
        (targetPublicId && project.thumbnailUrl.includes(targetPublicId)))
    ) {
      locations.add("thumbnailUrl");
    }

    if (project.legalDossier !== undefined && project.legalDossier !== null) {
      const legalStrings: Array<{ text: string; location: string }> = [];
      collectStrings(project.legalDossier, "legalDossier", legalStrings);
      for (const entry of legalStrings) {
        if (
          entry.text === targetUrl ||
          (targetPublicId && entry.text.includes(targetPublicId))
        ) {
          locations.add(entry.location);
        }
      }
    }

    const blocks = project.page?.blocks;
    if (Array.isArray(blocks)) {
      blocks.forEach((block, index) => {
        const rawType =
          block && typeof block === "object" && "type" in block
            ? (block as { type?: unknown }).type
            : undefined;
        const blockType = typeof rawType === "string" ? rawType : "BLOCK";
        const strings: Array<{ text: string; location: string }> = [];
        collectStrings(block, `Block #${index + 1} (${blockType})`, strings);

        for (const entry of strings) {
          if (
            entry.text === targetUrl ||
            (targetPublicId && entry.text.includes(targetPublicId))
          ) {
            locations.add(entry.location);
          }
        }
      });
    }

    if (locations.size > 0) {
      references.push({
        projectId: project.id,
        projectName: project.name,
        projectSlug: project.slug,
        publicationStatus: project.publicationStatus,
        locations: Array.from(locations),
      });
    }
  }

  for (const article of articles) {
    const locations = new Set<string>();
    if (
      article.coverUrl &&
      (article.coverUrl.trim() === targetUrl ||
        (targetPublicId && article.coverUrl.includes(targetPublicId)))
    ) {
      locations.add("coverUrl");
    }
    if (
      article.content &&
      (article.content.includes(targetUrl) ||
        (targetPublicId && article.content.includes(targetPublicId)))
    ) {
      locations.add("article.content");
    }

    if (locations.size > 0) {
      references.push({
        projectId: article.id,
        projectName: `[Bài viết] ${article.title}`,
        projectSlug: article.slug,
        publicationStatus: article.status,
        locations: Array.from(locations),
      });
    }
  }

  return references;
}
