import "server-only";

import { getPostIndexabilityIssues } from "@/features/insights/editorial";
import {
  postMetadataSchema,
  updateArticleInputSchema,
  type PostMetadata,
} from "@/features/insights/schemas";
import {
  createPoiLandmarkInputSchema,
  updatePoiLandmarkInputSchema,
} from "@/features/pois/schemas";
import { ApiError } from "@/lib/api/errors";
import { normalizeVietnameseText, slugifyVietnamese } from "@/lib/format";
import {
  assertDraftOnlyStatus,
  isForbiddenSvgImageUrl,
  lintArticleMarkdownForGuidelines,
} from "@/lib/mcp/internal-guards";
import {
  checkArticleEditorialGateInputSchema,
  getArticleInputSchema,
  inspectMediaAssetInputSchema,
  listArticlesInputSchema,
  listMediaAssetsInputSchema,
  listPoisInputSchema,
  updateMediaMetadataInputSchema,
  upsertArticleDraftInputSchema,
  upsertPoiLandmarkInputSchema,
} from "@/lib/mcp/internal-tool-schemas";
import type { McpToolResult } from "@/lib/mcp/protocol";
import {
  createArticle,
  findAdminArticleById,
  findAdminArticles,
  updateArticle,
} from "@/server/articles/articles.service";
import { getPrisma } from "@/server/db/prisma";
import {
  inspectMediaAssetForMcp,
  listMediaItems,
  updateMediaMetadata,
} from "@/server/media/media.service";
import {
  createPoiLandmark,
  listPoiLandmarks,
  updatePoiLandmark,
  verifyPoiCoordinateQuality,
} from "@/server/pois/pois.service";
import type { InternalMcpContext } from "@/server/mcp/internal-tools-projects";

const DEFAULT_ARTICLE_COVER = "/images/project-fallback.svg";

export function createContentToolHandlers(): Record<
  string,
  (args: unknown, context: InternalMcpContext) => Promise<unknown>
> {
  return {
    list_articles: async (rawArgs) => {
      const input = listArticlesInputSchema.parse(rawArgs);
      const all = await findAdminArticles();
      const needle = input.search
        ? normalizeVietnameseText(input.search)
        : "";
      const filtered = all.filter((article) => {
        if (input.status && article.status !== input.status) return false;
        if (input.category && article.category !== input.category) return false;
        if (needle) {
          const hay = normalizeVietnameseText(
            `${article.title} ${article.slug} ${article.excerpt}`,
          );
          if (!hay.includes(needle)) return false;
        }
        return true;
      });
      const slice = filtered.slice(0, input.limit);
      return {
        total: filtered.length,
        returned: slice.length,
        truncated: filtered.length > slice.length,
        items: slice.map((article) => {
          const issues = getPostIndexabilityIssues(article);
          return {
            id: article.id,
            slug: article.slug,
            title: article.title,
            category: article.category,
            status: article.status,
            readTime: article.readTime,
            excerpt: article.excerpt,
            author: article.author ?? null,
            reviewer: article.reviewer ?? null,
            publishedAt: article.publishedAt ?? null,
            updatedAt: article.updatedAt ?? null,
            editorialIssuesCount: issues.length,
            adminEditUrl: `/admin/content/${article.id}/edit`,
          };
        }),
      };
    },

    get_article: async (rawArgs) => {
      const input = getArticleInputSchema.parse(rawArgs);
      const article = await findAdminArticleById(input.articleId);
      const indexabilityIssues = getPostIndexabilityIssues(article);
      const guidelineLint = lintArticleMarkdownForGuidelines(article.content);
      return {
        article,
        indexabilityIssues,
        guidelineLint,
        adminEditUrl: `/admin/content/${article.id}/edit`,
      };
    },

    check_article_editorial_gate: async (rawArgs) => {
      const input = checkArticleEditorialGateInputSchema.parse(rawArgs);
      let metadata: PostMetadata;
      let content = "";

      if (input.articleId) {
        const article = await findAdminArticleById(input.articleId);
        metadata = article;
        content = article.content;
      } else {
        const rawCandidate = input.candidate ?? {};
        const today = new Date().toISOString().slice(0, 10);
        metadata = postMetadataSchema.parse({
          title: rawCandidate.title ?? "Bài viết kiểm tra",
          date: rawCandidate.date ?? today,
          updated: rawCandidate.updated ?? today,
          category: rawCandidate.category ?? "Thị trường",
          author: rawCandidate.author,
          authorUrl: rawCandidate.authorUrl,
          reviewer: rawCandidate.reviewer,
          reviewerUrl: rawCandidate.reviewerUrl,
          readTime: rawCandidate.readTime ?? "5 phút đọc",
          excerpt: rawCandidate.excerpt ?? "",
          summary: rawCandidate.summary ?? "",
          methodology: rawCandidate.methodology ?? "",
          sources: rawCandidate.sources ?? [],
          indexable: Boolean(rawCandidate.indexable),
          cover: rawCandidate.cover ?? DEFAULT_ARTICLE_COVER,
        });
        content =
          typeof rawCandidate.content === "string" ? rawCandidate.content : "";
      }

      const indexabilityIssues = getPostIndexabilityIssues({
        ...metadata,
        indexable: true,
      });
      const awaitingAdminApproval = !metadata.indexable;
      const guidelineLint = lintArticleMarkdownForGuidelines(content);
      return {
        editorialReady:
          indexabilityIssues.length === 0 && guidelineLint.errors.length === 0,
        awaitingAdminApproval,
        indexabilityIssues,
        guidelineLint,
      };
    },

    upsert_article_draft: async (rawArgs, context) => {
      const input = upsertArticleDraftInputSchema.parse(rawArgs);

      if (
        input.cover !== undefined &&
        isForbiddenSvgImageUrl(input.cover, { allowSystemFallback: true })
      ) {
        throw new ApiError(
          "Tuyệt đối không sử dụng ảnh SVG hoặc data:image/svg+xml làm ảnh bìa bài viết.",
          { status: 400, code: "MCP_SVG_FORBIDDEN" },
        );
      }

      let guidelineWarnings: string[] = [];
      if (input.content !== undefined) {
        const lint = lintArticleMarkdownForGuidelines(input.content);
        if (lint.errors.length > 0) {
          throw new ApiError(
            "Nội dung Markdown vi phạm quy chuẩn CONTENT_GUIDELINES.md.",
            {
              status: 400,
              code: "MCP_CONTENT_GUIDELINE_VIOLATION",
              details: { errors: lint.errors, warnings: lint.warnings },
            },
          );
        }
        guidelineWarnings = lint.warnings;
      }

      // Create path: validate full update payload BEFORE creating any draft row to avoid orphans.
      if (!input.id) {
        if (!input.title || !input.category) {
          throw new ApiError(
            "Tạo bài viết nháp mới bắt buộc truyền 'title' và 'category'.",
            { status: 400, code: "MCP_INVALID_ARGUMENTS" },
          );
        }

        const hasExtraFields =
          input.slug !== undefined ||
          input.readTime !== undefined ||
          input.cover !== undefined ||
          input.excerpt !== undefined ||
          input.summary !== undefined ||
          input.methodology !== undefined ||
          input.content !== undefined ||
          input.author !== undefined ||
          input.authorUrl !== undefined ||
          input.reviewer !== undefined ||
          input.reviewerUrl !== undefined ||
          input.sources !== undefined;

        const precomputedSlug =
          input.slug?.trim() || slugifyVietnamese(input.title) || "draft-article";

        const validatedCreateUpdate = hasExtraFields
          ? updateArticleInputSchema.parse({
              title: input.title,
              slug: precomputedSlug,
              category: input.category,
              readTime: input.readTime ?? "5 phút đọc",
              cover: input.cover ?? DEFAULT_ARTICLE_COVER,
              excerpt: input.excerpt ?? "",
              summary: input.summary ?? "",
              methodology: input.methodology ?? "",
              content:
                input.content ??
                `## Mở đầu\n\nNội dung phân tích chi tiết cho **${input.title.trim()}**.`,
              author: input.author ?? null,
              authorUrl: input.authorUrl ?? null,
              reviewer: input.reviewer ?? null,
              reviewerUrl: input.reviewerUrl ?? null,
              sources: input.sources ?? [],
            })
          : null;

        const explicitSlug = input.slug?.trim();
        if (explicitSlug) {
          const conflicting = await getPrisma().article.findUnique({
            where: { slug: explicitSlug },
            select: { id: true },
          });
          if (conflicting) {
            throw new ApiError("Slug bài viết đã tồn tại.", {
              status: 409,
              code: "ARTICLE_SLUG_CONFLICT",
              details: { slug: explicitSlug },
            });
          }
        }

        const created = await createArticle(
          { title: input.title, category: input.category },
          context.actor,
        );

        const finalArticle = validatedCreateUpdate
          ? await updateArticle(
              created.id,
              {
                ...validatedCreateUpdate,
                slug: input.slug?.trim() || created.slug,
                indexable: false,
                requestedAction: "NONE",
              },
              context.actor,
            )
          : created;

        return {
          article: finalArticle,
          indexabilityIssues: getPostIndexabilityIssues(finalArticle),
          guidelineWarnings,
          adminEditUrl: `/admin/content/${finalArticle.id}/edit`,
        };
      }

      // Update path: enforce DRAFT-only before mutating.
      const current = await findAdminArticleById(input.id);
      assertDraftOnlyStatus(current.status, "bài viết");

      const mergedPayload = updateArticleInputSchema.parse({
        title: input.title ?? current.title,
        slug: input.slug ?? current.slug,
        category: input.category ?? current.category,
        readTime: input.readTime ?? current.readTime,
        cover: input.cover ?? current.cover,
        excerpt: input.excerpt ?? current.excerpt,
        summary: input.summary ?? current.summary,
        methodology: input.methodology ?? current.methodology,
        content: input.content ?? current.content,
        author: input.author !== undefined ? input.author : (current.author ?? null),
        authorUrl:
          input.authorUrl !== undefined
            ? input.authorUrl
            : (current.authorUrl ?? null),
        reviewer:
          input.reviewer !== undefined ? input.reviewer : (current.reviewer ?? null),
        reviewerUrl:
          input.reviewerUrl !== undefined
            ? input.reviewerUrl
            : (current.reviewerUrl ?? null),
        sources: input.sources ?? current.sources,
      });

      const updated = await updateArticle(
        input.id,
        {
          ...mergedPayload,
          indexable: false,
          requestedAction: "NONE",
        },
        context.actor,
      );

      return {
        article: updated,
        indexabilityIssues: getPostIndexabilityIssues(updated),
        guidelineWarnings,
        adminEditUrl: `/admin/content/${updated.id}/edit`,
      };
    },

    list_pois: async (rawArgs) => {
      const input = listPoisInputSchema.parse(rawArgs);
      const all = await listPoiLandmarks({
        search: input.search,
        category: input.category,
        status: input.status,
      });
      const slice = all.slice(0, input.limit);
      return {
        total: all.length,
        returned: slice.length,
        truncated: all.length > slice.length,
        items: slice,
      };
    },

    upsert_poi_landmark: async (rawArgs, context) => {
      const input = upsertPoiLandmarkInputSchema.parse(rawArgs);
      const saved = input.id
        ? await updatePoiLandmark(
            input.id,
            updatePoiLandmarkInputSchema.parse({
              name: input.name,
              slug: input.slug,
              category: input.category,
              status: input.status,
              address: input.address,
              lat: input.lat,
              lng: input.lng,
              note: input.note,
              isRegional: input.isRegional,
            }),
            context.actor,
          )
        : await createPoiLandmark(
            createPoiLandmarkInputSchema.parse({
              name: input.name,
              slug: input.slug,
              category: input.category,
              status: input.status,
              address: input.address,
              lat: input.lat,
              lng: input.lng,
              note: input.note,
              isRegional: input.isRegional,
            }),
            context.actor,
          );

      const coordinateVerification =
        input.verifyCoordinates !== false
          ? await verifyPoiCoordinateQuality({
              lat: saved.lat,
              lng: saved.lng,
              address: saved.address,
              excludeId: saved.id,
            }).catch(() => null)
          : null;

      return {
        poi: saved,
        coordinateVerification,
      };
    },

    list_media_assets: async (rawArgs) => {
      const query = listMediaAssetsInputSchema.parse(rawArgs);
      return listMediaItems({
        entityType: query.entityType,
        entityId: query.entityId,
        unscoped: query.unscoped,
        assetKind: query.assetKind,
        folder: query.folder,
        aiStatus: query.aiStatus,
        usage: query.usage,
        search: query.search,
        status: "ACTIVE",
        page: query.page ?? 1,
        limit: Math.min(query.limit ?? 20, 30),
        includeUsage: query.includeUsage ?? false,
      });
    },

    inspect_media_asset: async (rawArgs): Promise<McpToolResult> => {
      const input = inspectMediaAssetInputSchema.parse(rawArgs);
      const inspected = await inspectMediaAssetForMcp(input.mediaId);
      if (inspected.previewAvailable && inspected.image) {
        return {
          content: [
            {
              type: "text",
              text: JSON.stringify(
                { ...inspected.metadata, previewAvailable: true },
                null,
                2,
              ),
            },
            {
              type: "image",
              data: inspected.image.data,
              mimeType: inspected.image.mimeType,
            },
          ],
        };
      }
      return {
        content: [
          {
            type: "text",
            text: JSON.stringify(
              {
                ...inspected.metadata,
                previewAvailable: false,
                reason: inspected.reason,
              },
              null,
              2,
            ),
          },
        ],
      };
    },

    update_media_metadata: async (rawArgs, context) => {
      const input = updateMediaMetadataInputSchema.parse(rawArgs);
      const emptyToNull = (val: string | undefined): string | null | undefined => {
        if (val === undefined) return undefined;
        return val.trim().length > 0 ? val.trim() : null;
      };
      return updateMediaMetadata(
        input.mediaId,
        {
          ...(input.assetKind !== undefined ? { assetKind: input.assetKind } : {}),
          ...(input.title !== undefined ? { title: emptyToNull(input.title) } : {}),
          ...(input.altText !== undefined ? { altText: emptyToNull(input.altText) } : {}),
          ...(input.caption !== undefined ? { caption: emptyToNull(input.caption) } : {}),
          ...(input.aiSummary !== undefined
            ? { aiSummary: emptyToNull(input.aiSummary) }
            : {}),
          ...(input.aiTags !== undefined ? { aiTags: input.aiTags } : {}),
          ...(input.aiStatus !== undefined ? { aiStatus: input.aiStatus } : {}),
          ...(input.capturedAt !== undefined
            ? { capturedAt: emptyToNull(input.capturedAt) }
            : {}),
          ...(input.sourceCredit !== undefined
            ? { sourceCredit: emptyToNull(input.sourceCredit) }
            : {}),
          ...(input.addScopes !== undefined ? { addScopes: input.addScopes } : {}),
          ...(input.removeScopes !== undefined
            ? { removeScopes: input.removeScopes }
            : {}),
        },
        context.actor,
      );
    },
  };
}
