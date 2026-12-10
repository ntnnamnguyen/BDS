import "server-only";

import {
  type AdminArticle,
  type PostMetadata,
  type PostSummary,
} from "@/features/insights/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { ApiError } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { getMockInsightArticle, mockInsightPosts } from "@/lib/mocks/insights";
import {
  findAdminArticleById,
  findAdminArticles,
  findPublishedArticleBySlug,
  findPublishedArticles,
} from "@/server/articles/articles.service";

export async function getAllPosts(): Promise<PostSummary[]> {
  if (isApiMockFallbackEnabled()) {
    try {
      return await findPublishedArticles();
    } catch {
      return mockInsightPosts;
    }
  }

  return findPublishedArticles();
}

export async function getPostBySlug(
  slug: string,
): Promise<{ metadata: PostMetadata; content: string } | null> {
  if (isApiMockFallbackEnabled()) {
    try {
      return await findPublishedArticleBySlug(slug);
    } catch {
      return getMockInsightArticle(slug);
    }
  }

  return findPublishedArticleBySlug(slug);
}

export async function getAdminArticles(): Promise<{
  articles: AdminArticle[];
  usingMock: boolean;
}> {
  await requireAdminPermission("content:read");

  try {
    const articles = await findAdminArticles();
    return { articles, usingMock: false };
  } catch (error) {
    if (isApiMockFallbackEnabled()) {
      const articles: AdminArticle[] = mockInsightPosts.map((post, idx) => ({
        ...post,
        id: `mock-article-${idx + 1}`,
        content: getMockInsightArticle(post.slug)?.content ?? "",
        status: "PUBLISHED",
        publishedAt: new Date(post.date).toISOString(),
        createdAt: new Date(post.date).toISOString(),
        updatedAt: new Date(post.updated || post.date).toISOString(),
      }));
      return { articles, usingMock: true };
    }
    throw error;
  }
}

export async function getAdminArticleById(id: string): Promise<AdminArticle> {
  await requireAdminPermission("content:read");

  if (isApiMockFallbackEnabled()) {
    try {
      return await findAdminArticleById(id);
    } catch (error) {
      if (error instanceof ApiError && error.status === 404) throw error;
      const index = Number(id.replace("mock-article-", "")) - 1;
      const mockPost = mockInsightPosts[index] ?? mockInsightPosts[0];
      if (!mockPost) {
        throw new ApiError("Không tìm thấy bài viết.", {
          status: 404,
          code: "ARTICLE_NOT_FOUND",
        });
      }
      return {
        ...mockPost,
        id,
        content: getMockInsightArticle(mockPost.slug)?.content ?? "",
        status: "PUBLISHED",
        publishedAt: new Date(mockPost.date).toISOString(),
        createdAt: new Date(mockPost.date).toISOString(),
        updatedAt: new Date(mockPost.updated || mockPost.date).toISOString(),
      };
    }
  }

  return findAdminArticleById(id);
}
