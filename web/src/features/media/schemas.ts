import { z } from "zod";

import {
  createDataEnvelopeSchema,
  createListEnvelopeSchema,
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
  status: z.enum(MEDIA_STATUSES).optional().default("ACTIVE"),
  deleteError: z.string().nullable().optional(),
  usageCount: z.number().int().nonnegative().optional(),
  createdAt: isoDateTimeSchema,
});

export type MediaItem = z.output<typeof mediaItemSchema>;

export const mediaUsageReferenceSchema = z.object({
  projectId: z.string().uuid(),
  projectName: z.string(),
  projectSlug: z.string(),
  publicationStatus: z.string(),
  locations: z.array(z.string()),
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

export const mediaListResponseSchema =
  createListEnvelopeSchema(mediaItemSchema);

export type MediaListResponse = ListEnvelope<MediaItem>;

export const mediaListQuerySchema = z
  .object({
    page: z.number().int().min(1).optional(),
    limit: z.number().int().min(1).max(100).optional(),
    folder: z.string().max(120).optional(),
    search: z.string().max(160).optional(),
    status: z.enum(MEDIA_STATUSES).optional(),
  })
  .strict();

export type MediaListQuery = z.output<typeof mediaListQuerySchema>;

export function parseMediaListQuery(input: unknown): MediaListQuery {
  return mediaListQuerySchema.parse(input);
}
