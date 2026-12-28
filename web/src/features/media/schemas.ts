import { z } from "zod";

import {
  createDataEnvelopeSchema,
  isoDateTimeSchema,
  type ListEnvelope,
} from "@/lib/api/schemas";

export const MEDIA_FOLDERS = [
  "projects",
  "floor-plans",
  "facilities",
  "documents",
  "general",
] as const;

export type MediaFolderPreset = (typeof MEDIA_FOLDERS)[number];

export const MEDIA_FOLDER_LABELS: Record<MediaFolderPreset, string> = {
  projects: "Ảnh phối cảnh dự án",
  "floor-plans": "Mặt bằng căn hộ",
  facilities: "Tiện ích nội khu",
  documents: "Tài liệu / Chính sách (PDF)",
  general: "Thư mục chung",
};

export const MEDIA_ASSET_KINDS = [
  "RENDER",
  "ACTUAL_PHOTO",
  "FLOOR_PLAN",
  "FACILITY",
  "CHART_MAP",
  "LEGAL_DOC",
  "SALES_DOC",
  "EDITORIAL",
] as const;

export type MediaAssetKind = (typeof MEDIA_ASSET_KINDS)[number];

export const MEDIA_ASSET_KIND_LABELS: Record<MediaAssetKind, string> = {
  RENDER: "Phối cảnh thiết kế",
  ACTUAL_PHOTO: "Ảnh thực tế / Tiến độ",
  FLOOR_PLAN: "Mặt bằng / Layout",
  FACILITY: "Tiện ích nội khu",
  CHART_MAP: "Biểu đồ / Bản đồ quy hoạch",
  LEGAL_DOC: "Hồ sơ pháp lý",
  SALES_DOC: "Tài liệu bán hàng / CSBH",
  EDITORIAL: "Ảnh bìa / Minh họa bài viết",
};

export const MEDIA_AI_STATUSES = [
  "PENDING",
  "ANALYZED",
  "VERIFIED",
  "SKIPPED",
] as const;

export type MediaAiStatus = (typeof MEDIA_AI_STATUSES)[number];

export const MEDIA_AI_STATUS_LABELS: Record<MediaAiStatus, string> = {
  PENDING: "Chờ AI phân tích",
  ANALYZED: "AI đã gắn nhãn",
  VERIFIED: "Đã kiểm duyệt",
  SKIPPED: "Bỏ qua phân tích",
};

export const MEDIA_ENTITY_TYPES = ["PROJECT", "ARTICLE", "AREA"] as const;

export type MediaEntityType = (typeof MEDIA_ENTITY_TYPES)[number];

export const MEDIA_ENTITY_TYPE_LABELS: Record<MediaEntityType, string> = {
  PROJECT: "Dự án",
  ARTICLE: "Bài viết",
  AREA: "Khu vực",
};

export const MEDIA_LINK_ROLES = ["SCOPE", "USAGE"] as const;

export type MediaLinkRole = (typeof MEDIA_LINK_ROLES)[number];

export function resolveAssetKindFromFolder(
  folder?: string | null,
): MediaAssetKind {
  const cleaned = folder
    ?.trim()
    .toLowerCase()
    .replace(/^ho-so-chung-cu\//, "")
    .replace(/^\/+|\/+$/g, "");
  switch (cleaned) {
    case "projects":
      return "RENDER";
    case "floor-plans":
      return "FLOOR_PLAN";
    case "facilities":
      return "FACILITY";
    case "documents":
      return "SALES_DOC";
    case "legal":
      return "LEGAL_DOC";
    default:
      return "EDITORIAL";
  }
}

export function resolveLegacyFolderFromAssetKind(
  assetKind: MediaAssetKind,
): MediaFolderPreset {
  switch (assetKind) {
    case "RENDER":
    case "ACTUAL_PHOTO":
      return "projects";
    case "FLOOR_PLAN":
      return "floor-plans";
    case "FACILITY":
      return "facilities";
    case "LEGAL_DOC":
    case "SALES_DOC":
      return "documents";
    case "CHART_MAP":
    case "EDITORIAL":
    default:
      return "general";
  }
}

export function computeMediaAspectRatio(
  width?: number | null,
  height?: number | null,
): number | null {
  if (!width || !height || width <= 0 || height <= 0) {
    return null;
  }
  return Math.round((width / height) * 1000) / 1000;
}

export function buildMediaSearchText(fields: {
  fileName?: string | null;
  publicId?: string | null;
  folder?: string | null;
  title?: string | null;
  altText?: string | null;
  caption?: string | null;
  aiSummary?: string | null;
  aiTags?: readonly string[] | null;
}): string {
  const parts: string[] = [];
  for (const raw of [
    fields.fileName,
    fields.publicId,
    fields.folder,
    fields.title,
    fields.altText,
    fields.caption,
    fields.aiSummary,
  ]) {
    if (typeof raw === "string") {
      const trimmed = raw.trim();
      if (trimmed) parts.push(trimmed);
    }
  }
  if (Array.isArray(fields.aiTags)) {
    for (const tag of fields.aiTags) {
      if (typeof tag === "string") {
        const trimmed = tag.trim();
        if (trimmed) parts.push(trimmed);
      }
    }
  }
  return parts
    .join(" ")
    .replace(/\s+/g, " ")
    .trim()
    .toLocaleLowerCase("vi")
    .slice(0, 4000);
}

export const mediaScopeInputSchema = z.object({
  entityType: z.enum(MEDIA_ENTITY_TYPES),
  entityId: z.string().trim().min(1).max(120),
});

export type MediaScopeInput = z.output<typeof mediaScopeInputSchema>;

export const mediaScopeLinkSchema = mediaScopeInputSchema.extend({
  label: z.string().optional(),
  slug: z.string().nullable().optional(),
});

export type MediaScopeLink = z.output<typeof mediaScopeLinkSchema>;

export const MEDIA_STATUSES = ["ACTIVE", "DELETING", "DELETE_FAILED"] as const;
export type MediaStatus = (typeof MEDIA_STATUSES)[number];

export const mediaItemSchema = z.object({
  id: z.string().uuid(),
  publicId: z.string(),
  url: z.string(),
  fileName: z.string().nullable().optional(),
  folder: z.string().nullable().optional(),
  size: z.number().int().nonnegative().nullable().optional(),
  mimeType: z.string().nullable().optional(),
  resourceType: z.string().nullable().optional(),
  width: z.number().int().positive().nullable().optional(),
  height: z.number().int().positive().nullable().optional(),
  pageCount: z.number().int().positive().nullable().optional(),
  assetKind: z.enum(MEDIA_ASSET_KINDS).optional().default("EDITORIAL"),
  title: z.string().nullable().optional(),
  altText: z.string().nullable().optional(),
  caption: z.string().nullable().optional(),
  aiSummary: z.string().nullable().optional(),
  aiTags: z.array(z.string()).optional().default([]),
  aiStatus: z.enum(MEDIA_AI_STATUSES).optional().default("PENDING"),
  capturedAt: z.string().nullable().optional(),
  sourceCredit: z.string().nullable().optional(),
  sha256: z.string().nullable().optional(),
  previewPublicId: z.string().nullable().optional(),
  aspectRatio: z.number().positive().nullable().optional(),
  scopes: z.array(mediaScopeLinkSchema).optional().default([]),
  status: z.enum(MEDIA_STATUSES).optional().default("ACTIVE"),
  deleteError: z.string().nullable().optional(),
  usageCount: z.number().int().nonnegative().optional(),
  createdAt: isoDateTimeSchema,
  updatedAt: isoDateTimeSchema.optional(),
});

export type MediaItem = z.output<typeof mediaItemSchema>;

export interface UploadMediaResult {
  media: MediaItem;
  deduplicated: boolean;
}

export const mediaUsageReferenceSchema = z.object({
  projectId: z.string().uuid(),
  projectName: z.string(),
  projectSlug: z.string(),
  publicationStatus: z.string(),
  locations: z.array(z.string()),
  entityType: z.enum(["PROJECT", "ARTICLE"]).optional(),
});

export type MediaUsageReference = z.output<typeof mediaUsageReferenceSchema>;

export const mediaUsageSummarySchema = z.object({
  mediaId: z.string().uuid(),
  inUse: z.boolean(),
  referenceCount: z.number().int().nonnegative(),
  references: z.array(mediaUsageReferenceSchema),
});

export type MediaUsageSummary = z.output<typeof mediaUsageSummarySchema>;

export const mediaItemPayloadSchema = z
  .union([mediaItemSchema, createDataEnvelopeSchema(mediaItemSchema)])
  .transform((payload) => ("data" in payload ? payload.data : payload));

export type MediaListResponse = ListEnvelope<MediaItem>;

export const mediaListQuerySchema = z
  .object({
    page: z.number().int().min(1).optional(),
    limit: z.number().int().min(1).max(100).optional(),
    folder: z.string().max(120).optional(),
    entityType: z.enum(MEDIA_ENTITY_TYPES).optional(),
    entityId: z.string().trim().min(1).max(120).optional(),
    unscoped: z.boolean().optional(),
    assetKind: z.enum(MEDIA_ASSET_KINDS).optional(),
    aiStatus: z.enum(MEDIA_AI_STATUSES).optional(),
    search: z.string().max(160).optional(),
    status: z.enum(MEDIA_STATUSES).optional(),
    includeUsage: z.boolean().optional(),
    usage: z.enum(["all", "unused", "used"]).optional(),
  })
  .strict();

export type MediaListQuery = z.output<typeof mediaListQuerySchema>;

export function parseMediaListQuery(input: unknown): MediaListQuery {
  return mediaListQuerySchema.parse(input);
}

export const updateMediaMetadataInputSchema = z
  .object({
    assetKind: z.enum(MEDIA_ASSET_KINDS).optional(),
    title: z.string().trim().max(200).nullable().optional(),
    altText: z.string().trim().max(300).nullable().optional(),
    caption: z.string().trim().max(500).nullable().optional(),
    aiSummary: z.string().trim().max(1000).nullable().optional(),
    aiTags: z.array(z.string().trim().min(1).max(60)).max(20).optional(),
    aiStatus: z.enum(MEDIA_AI_STATUSES).optional(),
    capturedAt: z.string().trim().max(40).nullable().optional(),
    sourceCredit: z.string().trim().max(200).nullable().optional(),
    addScopes: z.array(mediaScopeInputSchema).max(20).optional(),
    removeScopes: z.array(mediaScopeInputSchema).max(20).optional(),
    replaceScopes: z.array(mediaScopeInputSchema).max(20).optional(),
  })
  .strict();

export type UpdateMediaMetadataInput = z.output<
  typeof updateMediaMetadataInputSchema
>;
