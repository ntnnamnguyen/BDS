import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { MDXRemote } from 'next-mdx-remote/rsc';

import { MockDataBadge } from '@/components/ui/mock-data-badge';
import { absoluteUrl, safeAbsoluteHttpUrl, siteConfig } from '@/config/site';
import { PostLayout } from '@/features/insights/components/PostLayout';
import { getAllPosts, getPostBySlug } from '@/features/insights/content.server';
import { mdxComponents } from '@/features/insights/mdx/components';
import { isUiMockModeEnabled } from '@/lib/mocks/config';
import { getMockInsightArticle } from '@/lib/mocks/insights';
import { isPostIndexable } from '@/features/insights/editorial';
import { serializeJsonLd } from '@/lib/seo/json-ld';
import { createPageMetadata } from '@/lib/seo/metadata';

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

// 1. Tối ưu hóa hiệu năng: Tạo sẵn các route tĩnh khi Build (Static Site Generation)
export async function generateStaticParams() {
  const posts = getAllPosts();
  return posts.map((post) => ({
    slug: post.slug,
  }));
}

// 2. SEO Metadata động: Tự động lấy dữ liệu từ Frontmatter của MDX
export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { slug } = await params;
  const resolvedPost = await findInsightPost(slug);
  const post = resolvedPost?.post;

  if (!post) {
    return {
      title: 'Không tìm thấy bài viết',
      robots: { index: false, follow: false },
    };
  }

  const indexable = isPostIndexable(post.metadata) && !resolvedPost.isMock;

  return createPageMetadata({
    title: post.metadata.title,
    description: post.metadata.excerpt,
    path: `/expert-insights/${slug}`,
    type: 'article',
    image: post.metadata.cover,
    imageAlt: post.metadata.title,
    publishedTime: post.metadata.date,
    modifiedTime: post.metadata.updated,
    authors: post.metadata.author ? [post.metadata.author] : undefined,
    noIndex: !indexable,
  });
}

// 3. Render trang chi tiết bài viết
export default async function PostPage({ params }: PageProps) {
  const { slug } = await params;
  const resolvedPost = await findInsightPost(slug);

  // Nếu không tìm thấy file MDX tương ứng với slug, trả về trang 404
  if (!resolvedPost) {
    notFound();
  }

  const { post, isMock } = resolvedPost;
  const indexable = isPostIndexable(post.metadata) && !isMock;
  const canonical = absoluteUrl(`/expert-insights/${slug}`);
  const image = safeAbsoluteHttpUrl(post.metadata.cover);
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

  return (
    <>
      {articleSchema && (
        <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: serializeJsonLd(articleSchema) }} />
      )}
      {isMock && (
        <div className="fixed bottom-6 right-6 z-50 rounded-sm bg-white/95 p-2 shadow-lg backdrop-blur-sm">
          <MockDataBadge />
        </div>
      )}
      <PostLayout metadata={post.metadata}>
        {/* MDXRemote/RSC giúp render trực tiếp từ Server, 
            không cần 'use client' ở file này.
        */}
        <MDXRemote 
          source={post.content} 
          components={mdxComponents} 
        />
      </PostLayout>
    </>
  );
}
