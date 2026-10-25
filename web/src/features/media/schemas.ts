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

export const mediaItemSchema = z.object({
  id: z.string().uuid(),
  publicId: z.string(),
  url: z.string(),
  fileName: z.string().nullable().optional(),
  folder: z.string().nullable().optional(),
  size: z.number().int().nonnegative().nullable().optional(),
  createdAt: isoDateTimeSchema,
});

export type MediaItem = z.output<typeof mediaItemSchema>;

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
  })
  .strict();

export type MediaListQuery = z.output<typeof mediaListQuerySchema>;

export function parseMediaListQuery(input: unknown): MediaListQuery {
  return mediaListQuerySchema.parse(input);
}

