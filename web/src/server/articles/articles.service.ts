import "server-only";

import { getPostIndexabilityIssues } from "@/features/insights/editorial";
import {
  adminArticleSchema,
  contentSourceSchema,
  type AdminArticle,
  type ArticlePublicationAction,
  type ArticleStatus,
  type CreateArticleInput,
  type PostMetadata,
  type PostSummary,
  type UpdateArticleInput,
} from "@/features/insights/schemas";
import { Prisma, PublicationStatus } from "@/generated/prisma/client";
import { ApiError } from "@/lib/api/errors";
import type { AdminActorProfile } from "@/lib/rbac";
import { recordAudit } from "@/server/audit/audit.service";
import { getPrisma } from "@/server/db/prisma";

function slugify(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function toIsoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function parseSources(raw: unknown) {
  if (!Array.isArray(raw)) return [];
  const parsed = contentSourceSchema.array().safeParse(raw);
  return parsed.success ? parsed.data : [];
}

function serializeArticle(row: {
  id: string;
  slug: string;
  title: string;
  category: string;
  excerpt: string;
  summary: string;
  methodology: string;
  content: string;
  coverUrl: string;
  readTime: string;
  author: string | null;
  authorUrl: string | null;
  reviewer: string | null;
  reviewerUrl: string | null;
  sources: unknown;
  indexable: boolean;
  status: ArticleStatus;
  publishedAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}): AdminArticle {
  return adminArticleSchema.parse({
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    excerpt: row.excerpt,
    summary: row.summary,
    methodology: row.methodology,
    content: row.content,
    cover: row.coverUrl || "/window.svg",
    readTime: row.readTime || "5 phút đọc",
    author: row.author || undefined,
    authorUrl: row.authorUrl || undefined,
    reviewer: row.reviewer || undefined,
    reviewerUrl: row.reviewerUrl || undefined,
    sources: parseSources(row.sources),
    indexable: row.indexable,
    date: toIsoDate(row.publishedAt ?? row.createdAt),
    updated: toIsoDate(row.updatedAt),
    status: row.status,
    publishedAt: row.publishedAt ? row.publishedAt.toISOString() : null,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
}

function toPostSummary(article: AdminArticle): PostSummary {
  return {
    slug: article.slug,
    title: article.title,
    date: article.date,
    updated: article.updated,
    category: article.category,
    author: article.author,
    authorUrl: article.authorUrl,
    reviewer: article.reviewer,
    reviewerUrl: article.reviewerUrl,
    readTime: article.readTime,
    excerpt: article.excerpt,
    summary: article.summary,
    methodology: article.methodology,
    sources: article.sources,
    indexable: article.indexable,
    cover: article.cover,
  };
}

function resolveArticleTransition(
  currentStatus: PublicationStatus,
  currentPublishedAt: Date | null,
  action: ArticlePublicationAction,
): { status: PublicationStatus; publishedAt: Date | null } {
  if (action === "NONE") {
    return { status: currentStatus, publishedAt: currentPublishedAt };
  }
  if (action === "PUBLISH") {
    return {
      status: PublicationStatus.PUBLISHED,
      publishedAt: currentPublishedAt ?? new Date(),
    };
  }
  if (action === "ARCHIVE") {
    if (currentStatus !== PublicationStatus.PUBLISHED) {
      throw new ApiError("Chỉ có thể lưu trữ bài viết đang xuất bản.", {
        status: 400,
        code: "ARTICLE_TRANSITION_INVALID",
      });
    }
    return { status: PublicationStatus.ARCHIVED, publishedAt: null };
  }
  if (currentStatus !== PublicationStatus.ARCHIVED) {
    throw new ApiError("Chỉ có thể khôi phục nháp từ bài viết đã lưu trữ.", {
      status: 400,
      code: "ARTICLE_TRANSITION_INVALID",
    });
  }
  return { status: PublicationStatus.DRAFT, publishedAt: null };
}

export async function findPublishedArticles(): Promise<PostSummary[]> {
  const prisma = getPrisma();
  const rows = await prisma.article.findMany({
    where: { status: PublicationStatus.PUBLISHED },
    orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
  });
  return rows.map((row) => toPostSummary(serializeArticle(row)));
}

export async function findPublishedArticleBySlug(
  slug: string,
): Promise<{ metadata: PostMetadata; content: string } | null> {
  if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug)) return null;
  const prisma = getPrisma();
  const row = await prisma.article.findFirst({
    where: { slug, status: PublicationStatus.PUBLISHED },
  });
  if (!row) return null;

  const serialized = serializeArticle(row);
  return {
    metadata: toPostSummary(serialized),
    content: serialized.content,
  };
}

export async function findAdminArticles(): Promise<AdminArticle[]> {
  const prisma = getPrisma();
  const rows = await prisma.article.findMany({
    orderBy: [{ updatedAt: "desc" }],
  });
  return rows.map(serializeArticle);
}

export async function findAdminArticleById(id: string): Promise<AdminArticle> {
  const prisma = getPrisma();
  const row = await prisma.article.findUnique({ where: { id } });
  if (!row) {
    throw new ApiError("Không tìm thấy bài viết.", {
      status: 404,
      code: "ARTICLE_NOT_FOUND",
    });
  }
  return serializeArticle(row);
}

export async function createArticle(
  input: CreateArticleInput,
  actor?: AdminActorProfile,
): Promise<AdminArticle> {
  const prisma = getPrisma();
  const baseSlug = slugify(input.title);
  if (!baseSlug) {
    throw new ApiError("Tiêu đề không thể tạo slug hợp lệ.", {
      status: 400,
      code: "ARTICLE_SLUG_INVALID",
    });
  }

  let slug = baseSlug;
  const existing = await prisma.article.findUnique({
    where: { slug },
    select: { id: true },
  });
  if (existing) {
    slug = `${baseSlug}-${Date.now().toString().slice(-4)}`;
  }

  const created = await prisma.article.create({
    data: {
      title: input.title.trim(),
      slug,
      category: input.category.trim(),
      content: `## Mở đầu\n\nNội dung phân tích chi tiết cho **${input.title.trim()}**.`,
      status: PublicationStatus.DRAFT,
      indexable: false,
      sources: [],
    },
  });

  await recordAudit({
    actor,
    action: "ARTICLE_CREATED",
    entityType: "article",
    entityId: created.id,
    afterState: { slug: created.slug, status: created.status },
  });

  return serializeArticle(created);
}

export async function updateArticle(
  id: string,
  input: UpdateArticleInput,
  actor?: AdminActorProfile,
): Promise<AdminArticle> {
  const prisma = getPrisma();
  const current = await prisma.article.findUnique({ where: { id } });
  if (!current) {
    throw new ApiError("Không tìm thấy bài viết.", {
      status: 404,
      code: "ARTICLE_NOT_FOUND",
    });
  }

  const transition = resolveArticleTransition(
    current.status,
    current.publishedAt,
    input.requestedAction,
  );

  if (input.indexable && transition.status === PublicationStatus.PUBLISHED) {
    const candidateMetadata: PostMetadata = {
      title: input.title.trim(),
      date: toIsoDate(transition.publishedAt ?? current.createdAt),
      updated: toIsoDate(new Date()),
      category: input.category.trim(),
      author: input.author?.trim() || undefined,
      authorUrl: input.authorUrl?.trim() || undefined,
      reviewer: input.reviewer?.trim() || undefined,
      reviewerUrl: input.reviewerUrl?.trim() || undefined,
      readTime: input.readTime.trim(),
      excerpt: input.excerpt.trim(),
      summary: input.summary.trim(),
      methodology: input.methodology.trim(),
      sources: input.sources,
      indexable: input.indexable,
      cover: input.cover.trim(),
    };
    const issues = getPostIndexabilityIssues(candidateMetadata);
    if (issues.length > 0) {
      throw new ApiError(
        `Chưa đủ điều kiện duyệt Indexable khi xuất bản: ${issues.join("; ")}`,
        {
          status: 400,
          code: "ARTICLE_EDITORIAL_GATE_FAILED",
          details: { issues },
        },
      );
    }
  }

  try {
    const updated = await prisma.article.update({
      where: { id },
      data: {
        title: input.title.trim(),
        slug: input.slug.trim(),
        category: input.category.trim(),
        readTime: input.readTime.trim(),
        coverUrl: input.cover.trim(),
        excerpt: input.excerpt.trim(),
        summary: input.summary.trim(),
        methodology: input.methodology.trim(),
        content: input.content,
        author: input.author?.trim() || null,
        authorUrl: input.authorUrl?.trim() || null,
        reviewer: input.reviewer?.trim() || null,
        reviewerUrl: input.reviewerUrl?.trim() || null,
        sources: input.sources as unknown as Prisma.InputJsonValue,
        indexable: input.indexable,
        status: transition.status,
        publishedAt: transition.publishedAt,
      },
    });

    const auditAction =
      input.requestedAction === "PUBLISH"
        ? "ARTICLE_PUBLISHED"
        : input.requestedAction === "ARCHIVE"
          ? "ARTICLE_ARCHIVED"
          : input.requestedAction === "RESTORE_DRAFT"
            ? "ARTICLE_RESTORED_DRAFT"
            : "ARTICLE_SAVED";

    await recordAudit({
      actor,
      action: auditAction,
      entityType: "article",
      entityId: id,
      beforeState: { status: current.status, indexable: current.indexable },
      afterState: { status: updated.status, indexable: updated.indexable },
    });

    return serializeArticle(updated);
  } catch (error: unknown) {
    if (
      typeof error === "object" &&
      error !== null &&
      "code" in error &&
      (error as { code?: unknown }).code === "P2002"
    ) {
      throw new ApiError("Slug bài viết đã tồn tại.", {
        status: 409,
        code: "ARTICLE_SLUG_CONFLICT",
      });
    }
    throw error;
  }
}

export async function deleteDraftArticle(
  id: string,
  actor?: AdminActorProfile,
): Promise<void> {
  const prisma = getPrisma();
  const result = await prisma.article.deleteMany({
    where: { id, status: PublicationStatus.DRAFT },
  });

  if (result.count === 1) {
    await recordAudit({
      actor,
      action: "ARTICLE_DRAFT_DELETED",
      entityType: "article",
      entityId: id,
    });
    return;
  }

  const existing = await prisma.article.findUnique({
    where: { id },
    select: { id: true },
  });
  if (!existing) {
    throw new ApiError("Không tìm thấy bài viết.", {
      status: 404,
      code: "ARTICLE_NOT_FOUND",
    });
  }

  throw new ApiError(
    "Chỉ có thể xóa vĩnh viễn bài viết bản nháp; hãy lưu trữ bài đã xuất bản.",
    { status: 409, code: "ARTICLE_DELETE_REQUIRES_DRAFT" },
  );
}
