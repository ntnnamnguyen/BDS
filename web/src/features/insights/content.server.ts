import "server-only";

import {
  rankRelatedArticlesForArea,
  rankRelatedArticlesForProject,
  type RankRelatedArticlesForAreaInput,
  type RankRelatedArticlesInput,
} from "@/features/insights/related";
import {
  type AdminArticle,
  type PostMetadata,
  type PostSummary,
} from "@/features/insights/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { ApiError } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { withMockFallback } from "@/lib/mock-fallback.server";
import { getMockInsightArticle, mockInsightPosts } from "@/lib/mocks/insights";
import {
  findAdminArticleById,
  findAdminArticles,
  findPublishedArticleBySlug,
  findPublishedArticles,
  findRelatedPublishedArticlesForArea,
  findRelatedPublishedArticlesForProject,
  hasPersistedArticles,
} from "@/server/articles/articles.service";

function buildMockAdminArticle(post: PostSummary, id: string): AdminArticle {
  return {
    ...post,
    id,
    content: getMockInsightArticle(post.slug)?.content ?? "",
    status: "PUBLISHED",
    publishedAt: new Date(post.date).toISOString(),
    createdAt: new Date(post.date).toISOString(),
    updatedAt: new Date(post.updated || post.date).toISOString(),
  };
}

export async function getAllPosts(): Promise<PostSummary[]> {
  return withMockFallback(findPublishedArticles, () => mockInsightPosts);
}

export async function getPostBySlug(
  slug: string,
): Promise<{ metadata: PostMetadata; content: string } | null> {
  return withMockFallback(
    () => findPublishedArticleBySlug(slug),
    () => getMockInsightArticle(slug),
  );
}

export async function getRelatedPostsForProject(
  input: RankRelatedArticlesInput,
): Promise<PostSummary[]> {
  const rankMockPosts = () =>
    rankRelatedArticlesForProject(
      mockInsightPosts.map((post) => ({
        summary: post,
        content: getMockInsightArticle(post.slug)?.content ?? "",
      })),
      input,
    );

  return withMockFallback(async () => {
    if (isApiMockFallbackEnabled() && !(await hasPersistedArticles())) {
      return rankMockPosts();
    }
    return findRelatedPublishedArticlesForProject(input);
  }, rankMockPosts);
}

export async function getRelatedPostsForArea(
  input: RankRelatedArticlesForAreaInput,
): Promise<PostSummary[]> {
  const rankMockPosts = () =>
    rankRelatedArticlesForArea(
      mockInsightPosts.map((post) => ({
        summary: post,
        content: getMockInsightArticle(post.slug)?.content ?? "",
      })),
      input,
    );

  return withMockFallback(async () => {
    if (isApiMockFallbackEnabled() && !(await hasPersistedArticles())) {
      return rankMockPosts();
    }
    return findRelatedPublishedArticlesForArea(input);
  }, rankMockPosts);
}

export async function getAdminArticles(): Promise<{
  articles: AdminArticle[];
  usingMock: boolean;
}> {
  await requireAdminPermission("content:read");

  return withMockFallback<{ articles: AdminArticle[]; usingMock: boolean }>(
    async () => ({ articles: await findAdminArticles(), usingMock: false }),
    () => ({
      articles: mockInsightPosts.map((post, idx) =>
        buildMockAdminArticle(post, `mock-article-${idx + 1}`),
      ),
      usingMock: true,
    }),
  );
}

export async function getAdminArticleById(id: string): Promise<AdminArticle> {
  await requireAdminPermission("content:read");

  return withMockFallback(
    () => findAdminArticleById(id),
    () => {
      const match = /^mock-article-(\d+)$/.exec(id.trim());
      const index = match ? Number(match[1]) - 1 : -1;
      const mockPost = index >= 0 ? mockInsightPosts[index] : undefined;

      if (!mockPost) {
        throw new ApiError("Không tìm thấy bài viết.", {
          status: 404,
          code: "ARTICLE_NOT_FOUND",
        });
      }

      return buildMockAdminArticle(mockPost, id.trim());
    },
  );
}
