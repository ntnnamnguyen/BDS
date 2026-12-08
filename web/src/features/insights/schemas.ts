import { z } from "zod";

export const contentSourceSchema = z.object({
  title: z.string().trim().min(1),
  url: z
    .string()
    .trim()
    .url()
    .refine((value) => /^https?:\/\//.test(value), "Chỉ chấp nhận URL HTTP(S)."),
  publisher: z.string().trim().min(1).optional(),
  publishedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  accessedAt: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
});

export type ContentSource = z.infer<typeof contentSourceSchema>;

export const postMetadataSchema = z.object({
  title: z.string().trim().min(1),
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  updated: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  category: z.string().trim().min(1),
  author: z.string().trim().min(1).optional(),
  authorUrl: z.string().trim().min(1).optional(),
  reviewer: z.string().trim().min(1).optional(),
  reviewerUrl: z.string().trim().min(1).optional(),
  readTime: z.string().trim().min(1).default("5 phút đọc"),
  excerpt: z.string().trim().default(""),
  summary: z.string().trim().default(""),
  methodology: z.string().trim().default(""),
  sources: z.array(contentSourceSchema).default([]),
  indexable: z.boolean().default(false),
  cover: z.string().trim().min(1).default("/window.svg"),
});

export type PostMetadata = z.infer<typeof postMetadataSchema>;

export const postSummarySchema = postMetadataSchema.extend({
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
});

export type PostSummary = z.infer<typeof postSummarySchema>;
