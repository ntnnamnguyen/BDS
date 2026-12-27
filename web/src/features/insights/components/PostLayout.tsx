"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Calculator, Scale } from "lucide-react";

import { MetaList } from "@/components/ui/layout-primitives";
import { ShareButton } from "@/components/ui/share-button";
import { ArticleSourcesSection } from "@/features/insights/components/ArticleSourcesSection";
import { ArticleToc } from "@/features/insights/components/ArticleToc";
import { getPostIndexabilityIssues } from "@/features/insights/editorial";
import { DownloadPdfButton } from "@/features/insights/mdx/components/DownloadPdfButton";
import { PrintFooter } from "@/features/insights/mdx/components/PrintFooter";
import { PrintHeader } from "@/features/insights/mdx/components/PrintHeader";
import type { PostMetadata } from "@/features/insights/schemas";
import { cn } from "@/lib/utils";

export interface ArticleHeadingItem {
  id: string;
  text: string;
}

interface PostLayoutProps {
  children: React.ReactNode;
  metadata: PostMetadata;
  headings?: readonly ArticleHeadingItem[];
  slug?: string;
  rawContent?: string;
}

export const PostLayout = ({
  children,
  metadata,
  headings = [],
  slug,
  rawContent,
}: PostLayoutProps) => {
  const indexabilityIssues = getPostIndexabilityIssues(metadata);

  return (
    <main className="min-h-screen bg-tlc-canvas py-10 text-tlc-ink sm:py-14">
      <article className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <PrintHeader />

        <div className="mb-8 flex items-center justify-between gap-3 print:hidden">
          <nav
            aria-label="Breadcrumb"
            className="min-w-0 flex-1 text-xs text-tlc-muted"
          >
            <ol className="flex min-w-0 items-center gap-1.5 sm:gap-2">
              <li className="hidden shrink-0 whitespace-nowrap sm:list-item">
                <Link href="/" className="hover:text-tlc-bronze">
                  Trang chủ
                </Link>
              </li>
              <li aria-hidden="true" className="hidden shrink-0 sm:list-item">
                /
              </li>
              <li className="shrink-0 whitespace-nowrap">
                <Link href="/expert-insights" className="hover:text-tlc-bronze">
                  Phân tích &amp; Thị trường
                </Link>
              </li>
              <li aria-hidden="true" className="shrink-0">
                /
              </li>
              <li
                aria-current="page"
                className="min-w-0 truncate font-medium text-tlc-ink"
              >
                {metadata.category}
              </li>
            </ol>
          </nav>

          <div className="flex shrink-0 items-center gap-2 whitespace-nowrap [&>*]:whitespace-nowrap">
            <DownloadPdfButton
              slug={slug}
              metadata={metadata}
              rawContent={rawContent}
            />
            <ShareButton
              display="icon"
              label="Chia sẻ"
              title={metadata.title}
              path={slug ? `/expert-insights/${slug}` : undefined}
              size="md"
              variant="outline"
              className="h-10 w-10"
            />
          </div>
        </div>

        <header className="mb-10 max-w-4xl print:mb-8">
          <span className="inline-flex items-center rounded-[4px] border border-tlc-pine-border bg-tlc-pine-tint px-2.5 py-0.5 font-sans text-xs font-medium text-tlc-pine">
            {metadata.category}
          </span>

          <h1 className="mt-4 font-heading text-3xl font-normal leading-tight text-tlc-ink sm:text-4xl lg:text-[40px]">
            {metadata.title}
          </h1>

          <MetaList
            showDotFrom="sm"
            className="mt-6 border-y border-tlc-border py-3.5 text-xs text-tlc-muted"
            items={[
              <span key="author">
                <span>Tác giả: </span>
                {metadata.author && metadata.authorUrl && /^https?:\/\//i.test(metadata.authorUrl.trim()) ? (
                  <a
                    href={metadata.authorUrl.trim()}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="font-semibold text-tlc-ink underline decoration-tlc-brand-gold/60 underline-offset-4 hover:text-tlc-bronze"
                  >
                    {metadata.author}
                  </a>
                ) : metadata.author &&
                  metadata.authorUrl &&
                  metadata.authorUrl.trim().startsWith("/") &&
                  !metadata.authorUrl.trim().startsWith("//") ? (
                  <Link
                    href={metadata.authorUrl.trim()}
                    className="font-semibold text-tlc-ink underline decoration-tlc-brand-gold/60 underline-offset-4 hover:text-tlc-bronze"
                  >
                    {metadata.author}
                  </Link>
                ) : metadata.author ? (
                  <span className="font-semibold text-tlc-ink">
                    {metadata.author}
                  </span>
                ) : (
                  <span className="font-semibold text-tlc-warn">
                    Chưa xác minh
                  </span>
                )}
              </span>,
              <span key="date" className="tabular-nums">
                <span>Xuất bản: </span>
                <span className="font-medium text-tlc-body">{metadata.date}</span>
              </span>,
              metadata.updated ? (
                <span key="updated" className="tabular-nums">
                  <span>Cập nhật: </span>
                  <span className="font-medium text-tlc-body">
                    {metadata.updated}
                  </span>
                </span>
              ) : null,
              metadata.reviewer ? (
                <span key="reviewer">
                  <span>Kiểm duyệt: </span>
                  {metadata.reviewerUrl && /^https?:\/\//i.test(metadata.reviewerUrl.trim()) ? (
                    <a
                      href={metadata.reviewerUrl.trim()}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="font-semibold text-tlc-ink underline underline-offset-4"
                    >
                      {metadata.reviewer}
                    </a>
                  ) : metadata.reviewerUrl &&
                    metadata.reviewerUrl.trim().startsWith("/") &&
                    !metadata.reviewerUrl.trim().startsWith("//") ? (
                    <Link
                      href={metadata.reviewerUrl.trim()}
                      className="font-semibold text-tlc-ink underline underline-offset-4"
                    >
                      {metadata.reviewer}
                    </Link>
                  ) : (
                    <span className="font-medium text-tlc-body">
                      {metadata.reviewer}
                    </span>
                  )}
                </span>
              ) : null,
              metadata.readTime ? (
                <span key="readTime">
                  <span>Thời lượng: </span>
                  <span className="font-medium text-tlc-body">
                    {metadata.readTime}
                  </span>
                </span>
              ) : null,
            ]}
          />
        </header>

        {indexabilityIssues.length > 0 && (
          <aside className="mb-8 rounded-[4px] border border-tlc-warn-border bg-tlc-warn-bg p-4 text-sm text-tlc-ink">
            <p className="font-semibold text-tlc-warn">
              Bài viết đang chờ kiểm duyệt nội dung và nguồn.
            </p>
            <p className="mt-1 text-xs text-tlc-body">
              Còn thiếu: {indexabilityIssues.join(", ")}. Trang này được đặt
              noindex cho đến khi hoàn tất.
            </p>
          </aside>
        )}

        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-8">
            {metadata.summary && (
              <section
                className="mb-8 rounded-[4px] border border-tlc-bronze-border border-l-2 border-l-tlc-brand-gold bg-tlc-bronze-tint p-5 sm:p-6"
                aria-labelledby="article-summary-heading"
              >
                <h2
                  id="article-summary-heading"
                  className="font-heading text-lg font-medium text-tlc-ink"
                >
                  Kết luận trọng tâm
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-tlc-ink">
                  {metadata.summary}
                </p>
              </section>
            )}

            <ArticleToc headings={headings} variant="mobile" />

            <div
              className={cn(
                "prose max-w-none text-tlc-body",
                "print:prose-sm print:text-black",
              )}
            >
              {children}
            </div>

            <ArticleSourcesSection
              methodology={metadata.methodology}
              sources={metadata.sources}
            />
          </div>

          <aside className="lg:col-span-4 print:hidden">
            <div className="space-y-5 lg:sticky lg:top-24">
              <ArticleToc headings={headings} variant="desktop" />

              <div className="space-y-3 rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 dark:bg-tlc-surface">
                <h2 className="font-heading text-lg font-medium text-tlc-ink">
                  Kiểm chứng lại bằng số liệu riêng của anh/chị
                </h2>
                <div className="space-y-2 pt-1">
                  <Link
                    href="/projects/compare"
                    className="flex h-10 w-full items-center justify-between rounded-[4px] border border-tlc-border bg-tlc-surface px-3.5 text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-elevated"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Scale className="h-3.5 w-3.5 text-tlc-pine" aria-hidden="true" />
                      Mở bảng so sánh dự án
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/analysis"
                    className="flex h-10 w-full items-center justify-between rounded-[4px] border border-tlc-border bg-tlc-surface px-3.5 text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-elevated"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Calculator className="h-3.5 w-3.5 text-tlc-pine" aria-hidden="true" />
                      Chạy Stress-Test dòng tiền
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/contact"
                    className="flex h-10 w-full items-center justify-center rounded-[4px] bg-tlc-pine px-4 text-xs font-medium text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
                  >
                    Trao đổi 1-1 về bài toán này
                  </Link>
                </div>
              </div>
            </div>
          </aside>
        </div>

        <nav
          className="mt-12 grid gap-3 border-t border-tlc-border pt-6 text-xs font-semibold text-tlc-pine sm:grid-cols-2 md:grid-cols-4 print:hidden"
          aria-label="Nội dung liên quan"
        >
          <Link href="/projects" className="hover:underline">
            Danh mục dự án đã thẩm định →
          </Link>
          <Link href="/projects/compare" className="hover:underline">
            So sánh dự án song song →
          </Link>
          <Link href="/analysis" className="hover:underline">
            Tính Stress-Test dòng tiền →
          </Link>
          <Link href="/methodology" className="hover:underline">
            Phương pháp 5 tiêu chí →
          </Link>
        </nav>

        <PrintFooter />
      </article>
    </main>
  );
};
