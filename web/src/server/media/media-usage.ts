import type { MediaUsageReference } from "@/features/media/schemas";

export interface ProjectSalesPolicyUsageCandidate {
  id?: string;
  versionCode?: string;
  sourceDocumentUrl?: string | null;
}

export interface ProjectUsageCandidate {
  id: string;
  name: string;
  slug: string;
  publicationStatus: string;
  thumbnailUrl: string | null;
  legalSourceUrl?: string | null;
  legalDossier?: unknown;
  page?: {
    blocks: unknown;
  } | null;
  salesPolicies?: ReadonlyArray<ProjectSalesPolicyUsageCandidate> | null;
}

export interface ArticleUsageCandidate {
  id: string;
  title: string;
  slug: string;
  status: string;
  coverUrl: string;
  content: string;
}

export interface ExtractedMediaSlot {
  slot: string;
  publicIds: string[];
  urls: string[];
}

const PUBLIC_ID_PATTERN = /ho-so-chung-cu\/[a-zA-Z0-9/._-]+/g;

/**
 * Extracts normalized R2 object keys (`ho-so-chung-cu/...`) from URLs or free text,
 * stripping query strings, fragments, and trailing Markdown/HTML punctuation.
 */
export function extractNormalizedMediaPublicIds(text: string): string[] {
  if (!text) return [];
  const found = new Set<string>();
  PUBLIC_ID_PATTERN.lastIndex = 0;
  let match: RegExpExecArray | null;
  while ((match = PUBLIC_ID_PATTERN.exec(text)) !== null) {
    const cleaned = (match[0] ?? "")
      .replace(/[?#].*$/, "")
      .replace(/[).,;:'"\]}>]+$/g, "")
      .trim();
    if (cleaned.startsWith("ho-so-chung-cu/") && cleaned.length > "ho-so-chung-cu/".length) {
      found.add(cleaned);
    }
  }
  return Array.from(found);
}

function collectSlotFromEntries(
  slot: string,
  entries: ReadonlyArray<{ text: string }>,
): ExtractedMediaSlot | null {
  const publicIds = new Set<string>();
  const urls = new Set<string>();

  for (const entry of entries) {
    const trimmed = entry.text.trim();
    if (!trimmed) continue;

    for (const publicId of extractNormalizedMediaPublicIds(trimmed)) {
      publicIds.add(publicId);
    }

    if (
      trimmed.startsWith("/api/media/") ||
      trimmed.startsWith("https://") ||
      trimmed.startsWith("http://")
    ) {
      urls.add(trimmed);
    }
  }

  if (publicIds.size === 0 && urls.size === 0) {
    return null;
  }

  return {
    slot,
    publicIds: Array.from(publicIds),
    urls: Array.from(urls),
  };
}

function collectEmbeddedUrlsFromText(text: string): string[] {
  const urls = new Set<string>();
  const urlPattern = /(?:https?:\/\/[^\s"'()<>]+|\/api\/media\/[^\s"'()<>]+)/g;
  let match: RegExpExecArray | null;
  while ((match = urlPattern.exec(text)) !== null) {
    const cleaned = (match[0] ?? "").replace(/[).,;:'"\]}>]+$/g, "").trim();
    if (cleaned) urls.add(cleaned);
  }
  return Array.from(urls);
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

  if (
    project.legalSourceUrl &&
    matchesMediaTarget(project.legalSourceUrl, target)
  ) {
    locations.add("legalSourceUrl");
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

  if (Array.isArray(project.salesPolicies)) {
    project.salesPolicies.forEach((policy, index) => {
      if (
        policy.sourceDocumentUrl &&
        matchesMediaTarget(policy.sourceDocumentUrl, target)
      ) {
        const label = policy.versionCode?.trim() || `#${index + 1}`;
        locations.add(`salesPolicy (${label})`);
      }
    });
  }

  return Array.from(locations);
}

/**
 * Extracts normalized media publicIds and URLs grouped by project slot for `MediaLink(USAGE)` sync.
 */
export function extractProjectMediaSlots(
  project: ProjectUsageCandidate,
): ExtractedMediaSlot[] {
  const slots: ExtractedMediaSlot[] = [];

  if (project.thumbnailUrl) {
    const slot = collectSlotFromEntries("thumbnailUrl", [
      { text: project.thumbnailUrl },
    ]);
    if (slot) slots.push(slot);
  }

  if (project.legalSourceUrl) {
    const slot = collectSlotFromEntries("legalSourceUrl", [
      { text: project.legalSourceUrl },
    ]);
    if (slot) slots.push(slot);
  }

  if (project.legalDossier !== undefined && project.legalDossier !== null) {
    const entries: Array<{ text: string; location: string }> = [];
    collectStrings(project.legalDossier, "legalDossier", entries);
    const slot = collectSlotFromEntries("legalDossier", entries);
    if (slot) slots.push(slot);
  }

  const blocks = project.page?.blocks;
  if (Array.isArray(blocks)) {
    blocks.forEach((block, index) => {
      const rawType =
        block && typeof block === "object" && "type" in block
          ? (block as { type?: unknown }).type
          : undefined;
      const blockType = typeof rawType === "string" ? rawType : "BLOCK";
      const entries: Array<{ text: string; location: string }> = [];
      const slotName = `Block #${index + 1} (${blockType})`;
      collectStrings(block, slotName, entries);
      const slot = collectSlotFromEntries(slotName, entries);
      if (slot) slots.push(slot);
    });
  }

  if (Array.isArray(project.salesPolicies) && project.salesPolicies.length > 0) {
    const entries = project.salesPolicies
      .map((policy) => policy.sourceDocumentUrl)
      .filter((url): url is string => typeof url === "string" && url.trim().length > 0)
      .map((text) => ({ text }));
    const slot = collectSlotFromEntries("salesPolicy", entries);
    if (slot) slots.push(slot);
  }

  return slots;
}

/**
 * Extracts normalized media publicIds and URLs grouped by article slot for `MediaLink(USAGE)` sync.
 */
export function extractArticleMediaSlots(
  article: ArticleUsageCandidate,
): ExtractedMediaSlot[] {
  const slots: ExtractedMediaSlot[] = [];

  if (article.coverUrl) {
    const slot = collectSlotFromEntries("coverUrl", [{ text: article.coverUrl }]);
    if (slot) slots.push(slot);
  }

  if (article.content) {
    const publicIds = extractNormalizedMediaPublicIds(article.content);
    const urls = collectEmbeddedUrlsFromText(article.content);
    if (publicIds.length > 0 || urls.length > 0) {
      slots.push({
        slot: "article.content",
        publicIds,
        urls,
      });
    }
  }

  return slots;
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
        entityType: "PROJECT",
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
        entityType: "ARTICLE",
      });
    }
  }

  return references;
}
