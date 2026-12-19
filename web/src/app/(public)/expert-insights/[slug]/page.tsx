import type { Metadata } from "next";
import { notFound } from "next/navigation";

import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { absoluteUrl, safeAbsoluteHttpUrl, siteConfig } from "@/config/site";
import {
  ArticleContentRenderer,
  extractArticleHeadings,
} from "@/features/insights/components/ArticleContentRenderer";
import { PostLayout } from "@/features/insights/components/PostLayout";
import { getPostBySlug } from "@/features/insights/content.server";
import { isPostIndexable } from "@/features/insights/editorial";
import { isPublicMockBadgeEnabled } from "@/lib/env.server";
import { isUiMockModeEnabled } from "@/lib/mocks/config";
import { getMockInsightArticle } from "@/lib/mocks/insights";
import { createBreadcrumbSchema, serializeJsonLd } from "@/lib/seo/json-ld";
import { createPageMetadata } from "@/lib/seo/metadata";

export const dynamic = "force-dynamic";

interface PageProps {
  params: Promise<{ slug: string }>;
}

async function findInsightPost(slug: string) {
  const post = await getPostBySlug(slug);
  if (post) return { post, isMock: false } as const;
  if (!isUiMockModeEnabled()) return null;

  const mockPost = getMockInsightArticle(slug);
  return mockPost ? ({ post: mockPost, isMock: true } as const) : null;
}

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const resolvedPost = await findInsightPost(slug);
  const post = resolvedPost?.post;

  if (!post) {
    return {
      title: "Không tìm thấy bài viết",
      robots: { index: false, follow: false },
    };
  }

  const indexable = isPostIndexable(post.metadata) && !resolvedPost.isMock;

  return createPageMetadata({
    title: post.metadata.title,
    description: post.metadata.excerpt,
    path: `/expert-insights/${slug}`,
    type: "article",
    image: post.metadata.cover,
    imageAlt: post.metadata.title,
    publishedTime: post.metadata.date,
    modifiedTime: post.metadata.updated,
    authors: post.metadata.author ? [post.metadata.author] : undefined,
    noIndex: !indexable,
  });
}

export default async function PostPage({ params }: PageProps) {
  const { slug } = await params;
  const resolvedPost = await findInsightPost(slug);

  if (!resolvedPost) {
    notFound();
  }

  const { post, isMock } = resolvedPost;
  const indexable = isPostIndexable(post.metadata) && !isMock;
  const canonical = absoluteUrl(`/expert-insights/${slug}`);
  const image = safeAbsoluteHttpUrl(post.metadata.cover);
  const breadcrumbSchema = createBreadcrumbSchema([
    { name: "Trang chủ", path: "/" },
    { name: "Góc nhìn chuyên gia", path: "/expert-insights" },
    { name: post.metadata.title, path: `/expert-insights/${slug}` },
  ]);
  const articleSchema = indexable
    ? {
        "@context": "https://schema.org",
        "@type": "Article",
        headline: post.metadata.title,
        description: post.metadata.excerpt,
        mainEntityOfPage: canonical,
        ...(image ? { image } : {}),
        datePublished: post.metadata.date,
        dateModified: post.metadata.updated,
        author: {
          "@type": "Person",
          name: post.metadata.author,
          url: absoluteUrl(post.metadata.authorUrl || "/about"),
        },
        publisher: {
          "@id": `${absoluteUrl("/")}#organization`,
          "@type": "Organization",
          name: siteConfig.name,
          url: absoluteUrl("/"),
        },
      }
    : null;

  const headings = extractArticleHeadings(post.content);

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: serializeJsonLd(breadcrumbSchema) }}
      />
      {articleSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: serializeJsonLd(articleSchema) }}
        />
      )}
      {isMock && isPublicMockBadgeEnabled() && (
        <div className="fixed bottom-6 left-6 z-50 rounded-[4px] border border-tlc-border bg-tlc-elevated p-2 shadow-sm">
          <MockDataBadge />
        </div>
      )}
      <PostLayout
        slug={slug}
        metadata={post.metadata}
        headings={headings}
        rawContent={post.content}
      >
        <ArticleContentRenderer source={post.content} />
      </PostLayout>
    </>
  );
}
