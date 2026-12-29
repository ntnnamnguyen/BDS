import "server-only";

import {
  getPostIndexabilityIssues,
  isPostIndexable,
} from "@/features/insights/editorial";
import {
  rankRelatedArticlesForArea,
  rankRelatedArticlesForProject,
  type RankRelatedArticlesForAreaInput,
  type RankRelatedArticlesInput,
} from "@/features/insights/related";
import {
  adminArticleSchema,
  contentSourceSchema,
  type AdminArticle,
  type ArticleStatus,
  type CreateArticleInput,
  type PostMetadata,
  type PostSummary,
  type UpdateArticleInput,
} from "@/features/insights/schemas";
import { MediaEntityType, Prisma, PublicationStatus } from "@/generated/prisma/client";
import { ApiError } from "@/lib/api/errors";
import { slugifyVietnamese } from "@/lib/format";
import { hasAdminPermission, type AdminActorProfile } from "@/lib/rbac";
import { recordAudit } from "@/server/audit/audit.service";
import { deleteDraftEntity } from "@/server/db/draft-delete";
import { getPrisma } from "@/server/db/prisma";
import {
  isPrismaUniqueConstraintError,
  toDiagnosticDatabaseError,
} from "@/server/db/prisma-errors";
import {
  cleanupEntityMediaLinks,
  runSafeUsageSync,
  syncArticleMediaUsageLinks,
} from "@/server/media/media-links.service";
import { resolvePublicationAuditAction } from "@/server/publication-transition";
import { resolveArticlePublicationTransition } from "./publication-policy";

type PrismaClientInstance = ReturnType<typeof getPrisma>;

interface ArticleRow {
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
}

function toIsoDate(value: Date): string {
  return value.toISOString().slice(0, 10);
}

function parseSources(raw: unknown) {
  if (!Array.isArray(raw)) return [];
  const parsed = contentSourceSchema.array().safeParse(raw);
  return parsed.success ? parsed.data : [];
}

const DEFAULT_ARTICLE_COVER = "/images/project-fallback.svg";

function normalizeArticleCover(raw: string | null | undefined): string {
  const trimmed = raw?.trim();
  if (!trimmed || trimmed === "/window.svg") {
    return DEFAULT_ARTICLE_COVER;
  }
  return trimmed;
}

const articleSummarySelect = {
  slug: true,
  title: true,
  category: true,
  excerpt: true,
  summary: true,
  methodology: true,
  coverUrl: true,
  readTime: true,
  author: true,
  authorUrl: true,
  reviewer: true,
  reviewerUrl: true,
  sources: true,
  indexable: true,
  publishedAt: true,
  createdAt: true,
  updatedAt: true,
} satisfies Prisma.ArticleSelect;

type ArticleSummaryRow = Prisma.ArticleGetPayload<{
  select: typeof articleSummarySelect;
}>;

function serializeArticle(row: ArticleRow): AdminArticle {
  return adminArticleSchema.parse({
    id: row.id,
    slug: row.slug,
    title: row.title,
    category: row.category,
    excerpt: row.excerpt,
    summary: row.summary,
    methodology: row.methodology,
    content: row.content,
    cover: normalizeArticleCover(row.coverUrl),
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

async function requireArticleById(
  prisma: PrismaClientInstance,
  id: string,
): Promise<ArticleRow> {
  const row = await prisma.article.findUnique({ where: { id } });
  if (!row) {
    throw new ApiError("Không tìm thấy bài viết.", {
      status: 404,
      code: "ARTICLE_NOT_FOUND",
    });
  }
  return row;
}

function assertEditorialGateIfPublished(
  input: UpdateArticleInput,
  nextStatus: PublicationStatus,
  publishedAt: Date | null,
  createdAt: Date,
): void {
  if (!input.indexable || nextStatus !== PublicationStatus.PUBLISHED) return;

  const candidateMetadata: PostMetadata = {
    title: input.title.trim(),
    date: toIsoDate(publishedAt ?? createdAt),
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

function buildArticleUpdateData(
  input: UpdateArticleInput,
  transition: { publicationStatus: PublicationStatus; publishedAt: Date | null },
): Prisma.ArticleUpdateInput {
  return {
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
    status: transition.publicationStatus,
    publishedAt: transition.publishedAt,
  };
}

function toPostSummaryFromRow(row: ArticleSummaryRow): PostSummary {
  return {
    slug: row.slug,
    title: row.title,
    date: toIsoDate(row.publishedAt ?? row.createdAt),
    updated: toIsoDate(row.updatedAt),
    category: row.category,
    author: row.author || undefined,
    authorUrl: row.authorUrl || undefined,
    reviewer: row.reviewer || undefined,
    reviewerUrl: row.reviewerUrl || undefined,
    readTime: row.readTime || "5 phút đọc",
    excerpt: row.excerpt,
    summary: row.summary,
    methodology: row.methodology,
    sources: parseSources(row.sources),
    indexable: row.indexable,
    cover: normalizeArticleCover(row.coverUrl),
  };
}

export async function findPublishedArticles(): Promise<PostSummary[]> {
  const prisma = getPrisma();
  const rows = await prisma.article.findMany({
    where: { status: PublicationStatus.PUBLISHED },
    select: articleSummarySelect,
    orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
  });
  return rows.map(toPostSummaryFromRow);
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

export async function findPublishedIndexableArticlesWithContent(
  limit = 50,
): Promise<Array<{ slug: string; metadata: PostMetadata; content: string }>> {
  const prisma = getPrisma();
  const rows = await prisma.article.findMany({
    where: { status: PublicationStatus.PUBLISHED, indexable: true },
    orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
  });
  return rows
    .map((row) => {
      const serialized = serializeArticle(row);
      return {
        slug: serialized.slug,
        metadata: toPostSummary(serialized),
        content: serialized.content,
      };
    })
    .filter((article) => isPostIndexable(article.metadata))
    .slice(0, Math.max(1, limit));
}

export async function hasPersistedArticles(): Promise<boolean> {
  const prisma = getPrisma();
  return (await prisma.article.count()) > 0;
}

export async function findRelatedPublishedArticlesForProject(
  input: RankRelatedArticlesInput,
): Promise<PostSummary[]> {
  const prisma = getPrisma();
  const rows = await prisma.article.findMany({
    where: { status: PublicationStatus.PUBLISHED, indexable: true },
    select: {
      ...articleSummarySelect,
      content: true,
    },
    orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
    take: 80,
  });

  return rankRelatedArticlesForProject(
    rows.map((row) => ({
      summary: toPostSummaryFromRow(row),
      content: row.content,
    })),
    input,
  );
}

export async function findRelatedPublishedArticlesForArea(
  input: RankRelatedArticlesForAreaInput,
): Promise<PostSummary[]> {
  const prisma = getPrisma();
  const rows = await prisma.article.findMany({
    where: { status: PublicationStatus.PUBLISHED, indexable: true },
    select: {
      ...articleSummarySelect,
      content: true,
    },
    orderBy: [{ publishedAt: "desc" }, { updatedAt: "desc" }],
    take: 80,
  });

  return rankRelatedArticlesForArea(
    rows.map((row) => ({
      summary: toPostSummaryFromRow(row),
      content: row.content,
    })),
    input,
  );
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
  const row = await requireArticleById(prisma, id);
  return serializeArticle(row);
}

export async function createArticle(
  input: CreateArticleInput,
  actor?: AdminActorProfile,
): Promise<AdminArticle> {
  const prisma = getPrisma();
  const baseSlug = slugifyVietnamese(input.title);
  if (!baseSlug) {
    throw new ApiError("Tiêu đề không thể tạo slug hợp lệ.", {
      status: 400,
      code: "ARTICLE_SLUG_INVALID",
    });
  }

  const existing = await prisma.article.findUnique({
    where: { slug: baseSlug },
    select: { id: true },
  });
  const slug = existing
    ? `${baseSlug}-${Date.now().toString().slice(-4)}`
    : baseSlug;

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

  await runSafeUsageSync("article.createArticle", () =>
    syncArticleMediaUsageLinks(prisma, created.id),
  );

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
  const current = await requireArticleById(prisma, id);

  if (
    actor &&
    current.status === PublicationStatus.PUBLISHED &&
    !hasAdminPermission(actor.role, "content:publish")
  ) {
    throw new ApiError(
      "Chỉ ADMIN mới có quyền chỉnh sửa trực tiếp bài viết đã xuất bản.",
      { status: 403, code: "ADMIN_PERMISSION_REQUIRED" },
    );
  }

  const transition = resolveArticlePublicationTransition(
    current.status,
    current.publishedAt,
    input.requestedAction,
  );

  assertEditorialGateIfPublished(
    input,
    transition.publicationStatus,
    transition.publishedAt,
    current.createdAt,
  );

  try {
    const updated = await prisma.article.update({
      where: { id },
      data: buildArticleUpdateData(input, transition),
    });

    await runSafeUsageSync("article.updateArticle", () =>
      syncArticleMediaUsageLinks(prisma, id),
    );

    await recordAudit({
      actor,
      action: resolvePublicationAuditAction(
        "ARTICLE",
        input.requestedAction,
        "ARTICLE_SAVED",
      ),
      entityType: "article",
      entityId: id,
      beforeState: { status: current.status, indexable: current.indexable },
      afterState: { status: updated.status, indexable: updated.indexable },
    });

    return serializeArticle(updated);
  } catch (error: unknown) {
    const dbError = toDiagnosticDatabaseError(error);
    if (dbError) throw dbError;
    if (isPrismaUniqueConstraintError(error)) {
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
  await deleteDraftEntity({
    id,
    actor,
    entityType: "article",
    auditAction: "ARTICLE_DRAFT_DELETED",
    notFoundError: {
      message: "Không tìm thấy bài viết.",
      code: "ARTICLE_NOT_FOUND",
    },
    requiresDraftError: {
      message:
        "Chỉ có thể xóa vĩnh viễn bài viết bản nháp; hãy lưu trữ bài đã xuất bản.",
      code: "ARTICLE_DELETE_REQUIRES_DRAFT",
    },
    deleteDraft: () =>
      prisma.article.deleteMany({
        where: { id, status: PublicationStatus.DRAFT },
      }),
    findExists: () =>
      prisma.article.findUnique({ where: { id }, select: { id: true } }),
  });

  await runSafeUsageSync("article.deleteDraftArticle", () =>
    cleanupEntityMediaLinks(prisma, MediaEntityType.ARTICLE, id),
  );
}
