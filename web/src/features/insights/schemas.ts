import { z } from "zod";

import { isSafeNavigationHref } from "@/lib/format";

import { isoDateTimeSchema } from "@/lib/api/schemas";

export const ARTICLE_CATEGORIES = [
  "Thị trường",
  "Đầu tư",
  "Quy hoạch",
  "Pháp lý",
  "Phong thủy",
  "Phong cách sống",
] as const;

export const ARTICLE_STATUSES = ["DRAFT", "PUBLISHED", "ARCHIVED"] as const;
export const articleStatusSchema = z.enum(ARTICLE_STATUSES);
export type ArticleStatus = z.output<typeof articleStatusSchema>;

export const ARTICLE_PUBLICATION_ACTIONS = [
  "NONE",
  "PUBLISH",
  "ARCHIVE",
  "RESTORE_DRAFT",
] as const;
export type ArticlePublicationAction =
  (typeof ARTICLE_PUBLICATION_ACTIONS)[number];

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
  cover: z.string().trim().min(1).default("/images/project-fallback.svg"),
});

export type PostMetadata = z.infer<typeof postMetadataSchema>;

export const postSummarySchema = postMetadataSchema.extend({
  slug: z
    .string()
    .trim()
    .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/),
});

export type PostSummary = z.infer<typeof postSummarySchema>;

export const adminArticleSchema = postSummarySchema.extend({
  id: z.string().min(1),
  content: z.string(),
  status: articleStatusSchema,
  publishedAt: isoDateTimeSchema.nullable().optional(),
  createdAt: isoDateTimeSchema.optional(),
  updatedAt: isoDateTimeSchema.optional(),
});

export type AdminArticle = z.output<typeof adminArticleSchema>;

export const createArticleInputSchema = z
  .object({
    title: z.string().trim().min(3).max(200),
    category: z.string().trim().min(2).max(80).default("Thị trường"),
  })
  .strict();

export type CreateArticleInput = z.output<typeof createArticleInputSchema>;

export const updateArticleInputSchema = z
  .object({
    title: z.string().trim().min(3).max(200),
    slug: z
      .string()
      .trim()
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, "Slug chỉ gồm chữ thường, số và dấu gạch ngang."),
    category: z.string().trim().min(2).max(80),
    readTime: z.string().trim().min(1).max(60),
    cover: z.string().trim().min(1).max(1000),
    excerpt: z.string().trim().max(600).default(""),
    summary: z.string().trim().max(2000).default(""),
    methodology: z.string().trim().max(2000).default(""),
    content: z.string().min(1).max(150_000),
    author: z.string().trim().max(160).nullable().optional(),
    authorUrl: z
      .string()
      .trim()
      .max(500)
      .nullable()
      .optional()
      .refine(
        (value) => !value || isSafeNavigationHref(value),
        "URL tác giả phải bắt đầu bằng https://, http:// hoặc /.",
      ),
    reviewer: z.string().trim().max(160).nullable().optional(),
    reviewerUrl: z
      .string()
      .trim()
      .max(500)
      .nullable()
      .optional()
      .refine(
        (value) => !value || isSafeNavigationHref(value),
        "URL người kiểm duyệt phải bắt đầu bằng https://, http:// hoặc /.",
      ),
    sources: z.array(contentSourceSchema).max(30).default([]),
    indexable: z.boolean().default(false),
    requestedAction: z.enum(ARTICLE_PUBLICATION_ACTIONS).default("NONE"),
  })
  .strict();

export type UpdateArticleInput = z.output<typeof updateArticleInputSchema>;
