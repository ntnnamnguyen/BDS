import type {
  GalleryImageSourceType,
  ProjectBlock,
  TimelineBlockData,
} from "@/features/projects/schemas";
import { normalizeVietnameseText } from "@/lib/format";

export const GALLERY_CATEGORY_PRESETS = [
  "Thực địa & Hiện trạng",
  "Ngoại khu & Cảnh quan",
  "Tiện ích nội khu",
  "Tiêu chuẩn bàn giao",
] as const;

export type GalleryCategoryPreset = (typeof GALLERY_CATEGORY_PRESETS)[number];

const ACTUAL_PHOTO_CATEGORY_KEYWORDS = [
  "thuc dia",
  "hien trang",
  "cong truong",
  "thuc te",
] as const;

type TimelineStep = TimelineBlockData["steps"][number];

export interface NormalizedTimelineImage {
  src: string;
  alt: string;
  caption?: string;
  capturedAt?: string;
}

export interface LatestFieldInspection {
  stepId: string;
  date: string;
  title: string;
  description?: string;
  currentStatus: string;
  images: NormalizedTimelineImage[];
  totalFieldPhotosCount: number;
}

export interface CollectedFieldPhoto {
  id: string;
  src: string;
  alt: string;
  caption?: string;
  capturedAt?: string;
  stepId: string;
  stepTitle: string;
  stepDate: string;
}

interface EligibleStepEntry {
  step: TimelineStep;
  currentStatus: string;
  images: NormalizedTimelineImage[];
}

/**
 * Normalizes a timeline step's `images[]` (preferred) or legacy `image` string,
 * filtering empty URLs and deduplicating by trimmed `src`.
 */
export function normalizeTimelineStepImages(
  step: Pick<TimelineStep, "title" | "image" | "images">,
): NormalizedTimelineImage[] {
  const defaultAlt = step.title.trim() || "Ảnh thực địa dự án";
  const seen = new Set<string>();
  const normalized: NormalizedTimelineImage[] = [];

  if (Array.isArray(step.images)) {
    for (const item of step.images) {
      if (!item || typeof item.src !== "string") continue;
      const src = item.src.trim();
      if (!src || seen.has(src)) continue;
      seen.add(src);
      const entry: NormalizedTimelineImage = {
        src,
        alt: item.alt?.trim() || defaultAlt,
      };
      const caption = item.caption?.trim();
      if (caption) entry.caption = caption;
      const capturedAt = item.capturedAt?.trim();
      if (capturedAt) entry.capturedAt = capturedAt;
      normalized.push(entry);
    }
  }

  if (normalized.length === 0 && typeof step.image === "string") {
    const legacySrc = step.image.trim();
    if (legacySrc) {
      normalized.push({
        src: legacySrc,
        alt: defaultAlt,
      });
    }
  }

  return normalized;
}

function isEligibleFieldStep(step: TimelineStep): boolean {
  return (
    step.kind === "field_log" ||
    step.status === "ongoing" ||
    step.status === "completed"
  );
}

function collectEligibleStepEntries(
  blocks: readonly ProjectBlock[] | null | undefined,
): EligibleStepEntry[] {
  if (!blocks || blocks.length === 0) return [];
  const entries: EligibleStepEntry[] = [];

  for (const block of blocks) {
    if (block.type !== "TIMELINE_PROGRESS") continue;
    const currentStatus = block.data.currentStatus;
    for (const step of block.data.steps) {
      if (!isEligibleFieldStep(step)) continue;
      const images = normalizeTimelineStepImages(step);
      if (images.length === 0) continue;
      entries.push({ step, currentStatus, images });
    }
  }

  return entries;
}

function pickLastMatching(
  entries: readonly EligibleStepEntry[],
  predicate: (entry: EligibleStepEntry) => boolean,
): EligibleStepEntry | null {
  for (let i = entries.length - 1; i >= 0; i -= 1) {
    const entry = entries[i];
    if (entry && predicate(entry)) {
      return entry;
    }
  }
  return null;
}

/**
 * Extracts the latest field inspection step with at least one valid photo from
 * `TIMELINE_PROGRESS` blocks using deterministic priority:
 * 1) last `kind === "field_log"`
 * 2) last `status === "ongoing"`
 * 3) last `status === "completed"`
 */
export function extractLatestFieldInspection(
  blocks: readonly ProjectBlock[] | null | undefined,
): LatestFieldInspection | null {
  const entries = collectEligibleStepEntries(blocks);
  if (entries.length === 0) return null;

  const chosen =
    pickLastMatching(entries, (entry) => entry.step.kind === "field_log") ??
    pickLastMatching(entries, (entry) => entry.step.status === "ongoing") ??
    pickLastMatching(entries, (entry) => entry.step.status === "completed");

  if (!chosen) return null;

  const uniqueUrls = new Set<string>();
  for (const entry of entries) {
    for (const image of entry.images) {
      uniqueUrls.add(image.src);
    }
  }

  const description = chosen.step.description?.trim();
  return {
    stepId: chosen.step.id,
    date: chosen.step.date,
    title: chosen.step.title,
    ...(description ? { description } : {}),
    currentStatus: chosen.currentStatus,
    images: chosen.images,
    totalFieldPhotosCount: uniqueUrls.size,
  };
}

/**
 * Collects up to `maxCount` unique field inspection photos ordered from newest
 * to older across priority tiers (`field_log` -> `ongoing` -> `completed`).
 */
export function collectLatestFieldPhotos(
  blocks: readonly ProjectBlock[] | null | undefined,
  maxCount = 3,
): CollectedFieldPhoto[] {
  if (maxCount <= 0) return [];
  const entries = collectEligibleStepEntries(blocks);
  if (entries.length === 0) return [];

  const fieldLogs = entries
    .filter((entry) => entry.step.kind === "field_log")
    .reverse();
  const ongoing = entries
    .filter(
      (entry) =>
        entry.step.kind !== "field_log" && entry.step.status === "ongoing",
    )
    .reverse();
  const completed = entries
    .filter(
      (entry) =>
        entry.step.kind !== "field_log" && entry.step.status === "completed",
    )
    .reverse();

  const ordered = [...fieldLogs, ...ongoing, ...completed];
  const seen = new Set<string>();
  const collected: CollectedFieldPhoto[] = [];

  for (const entry of ordered) {
    for (let idx = 0; idx < entry.images.length; idx += 1) {
      const image = entry.images[idx];
      if (!image || seen.has(image.src)) continue;
      seen.add(image.src);
      collected.push({
        id: `${entry.step.id}-${idx}`,
        src: image.src,
        alt: image.alt,
        caption: image.caption || entry.step.title,
        capturedAt: image.capturedAt || entry.step.date,
        stepId: entry.step.id,
        stepTitle: entry.step.title,
        stepDate: entry.step.date,
      });
      if (collected.length >= maxCount) {
        return collected;
      }
    }
  }

  return collected;
}

/**
 * Resolves whether a gallery item represents an actual field photo or a 3D render.
 * Explicit `sourceType` always takes precedence; otherwise infers `"actual"` from
 * known Vietnamese field-photo keywords in `category`.
 */
export function resolveGallerySourceType(item: {
  sourceType?: GalleryImageSourceType | null;
  category?: string | null;
}): GalleryImageSourceType | null {
  if (item.sourceType === "actual" || item.sourceType === "render") {
    return item.sourceType;
  }
  const category = item.category?.trim();
  if (!category) return null;
  const normalized = normalizeVietnameseText(category);
  if (
    ACTUAL_PHOTO_CATEGORY_KEYWORDS.some((keyword) =>
      normalized.includes(keyword),
    )
  ) {
    return "actual";
  }
  return null;
}
