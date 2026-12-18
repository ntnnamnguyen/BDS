"use client";

import React from "react";
import Link from "next/link";
import { ArrowRight, Calculator, ListOrdered, Scale } from "lucide-react";

import { DownloadPdfButton } from "@/features/insights/mdx/components/DownloadPdfButton";
import { PrintFooter } from "@/features/insights/mdx/components/PrintFooter";
import { PrintHeader } from "@/features/insights/mdx/components/PrintHeader";
import type { PostMetadata } from "@/features/insights/schemas";
import { getPostIndexabilityIssues } from "@/features/insights/editorial";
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

        {/* Breadcrumb & Actions */}
        <div className="print:hidden mb-8 flex flex-wrap items-center justify-between gap-4">
          <nav aria-label="Breadcrumb" className="text-xs text-tlc-muted">
            <ol className="flex flex-wrap items-center gap-2">
              <li>
                <Link href="/" className="hover:text-tlc-pine">
                  Trang chủ
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li>
                <Link href="/expert-insights" className="hover:text-tlc-pine">
                  Báo cáo thực địa
                </Link>
              </li>
              <li aria-hidden="true">/</li>
              <li aria-current="page" className="font-medium text-tlc-ink">
                {metadata.category}
              </li>
            </ol>
          </nav>

          <DownloadPdfButton
            slug={slug}
            metadata={metadata}
            rawContent={rawContent}
          />
        </div>

        {/* Header bài viết */}
        <header className="mb-10 max-w-4xl print:mb-8">
          <span className="inline-flex items-center rounded-full border border-tlc-pine-border bg-tlc-pine-tint px-3 py-1 text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
            {metadata.category}
          </span>

          <h1 className="mt-4 font-heading text-3xl font-bold leading-tight text-tlc-ink sm:text-4xl lg:text-[40px]">
            {metadata.title}
          </h1>

          <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2 border-y border-tlc-border py-4 text-xs text-tlc-muted">
            <div>
              <span>Tác giả: </span>
              {metadata.author && metadata.authorUrl ? (
                <Link
                  href={metadata.authorUrl}
                  className="font-semibold text-tlc-ink underline decoration-tlc-pine/40 underline-offset-4 hover:text-tlc-pine"
                >
                  {metadata.author}
                </Link>
              ) : (
                <span className="font-semibold text-tlc-warn">
                  Chưa xác minh
                </span>
              )}
            </div>
            <div className="tabular-nums">
              <span>Xuất bản: </span>
              <span className="font-medium text-tlc-body">{metadata.date}</span>
            </div>
            {metadata.updated && (
              <div className="tabular-nums">
                <span>Cập nhật: </span>
                <span className="font-medium text-tlc-body">
                  {metadata.updated}
                </span>
              </div>
            )}
            {metadata.reviewer && (
              <div>
                <span>Kiểm duyệt: </span>
                {metadata.reviewerUrl ? (
                  <Link
                    href={metadata.reviewerUrl}
                    className="font-semibold text-tlc-ink underline underline-offset-4"
                  >
                    {metadata.reviewer}
                  </Link>
                ) : (
                  <span className="font-medium text-tlc-body">
                    {metadata.reviewer}
                  </span>
                )}
              </div>
            )}
            {metadata.readTime && (
              <div>
                <span>Thời lượng: </span>
                <span className="font-medium text-tlc-body">
                  {metadata.readTime}
                </span>
              </div>
            )}
          </div>
        </header>

        {indexabilityIssues.length > 0 && (
          <aside className="mb-8 rounded-[8px] border border-amber-600/30 bg-tlc-warn-bg p-4 text-sm text-tlc-ink">
            <p className="font-semibold text-tlc-warn">
              Bài viết đang chờ kiểm duyệt nội dung và nguồn.
            </p>
            <p className="mt-1 text-xs text-tlc-body">
              Còn thiếu: {indexabilityIssues.join(", ")}. Trang này được đặt
              noindex cho đến khi hoàn tất.
            </p>
          </aside>
        )}

        {/* Layout 2 cột: Nội dung + Mục lục TOC / CTA */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
          <div className="min-w-0 lg:col-span-8">
            {metadata.summary && (
              <section
                className="mb-8 rounded-[8px] border border-tlc-pine-border border-l-4 border-l-tlc-pine bg-tlc-pine-tint p-5 sm:p-6"
                aria-labelledby="article-summary-heading"
              >
                <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
                  Tóm tắt nhanh trong 30 giây (TL;DR)
                </p>
                <h2
                  id="article-summary-heading"
                  className="mt-1 font-heading text-lg font-semibold text-tlc-ink"
                >
                  Kết luận trọng tâm
                </h2>
                <p className="mt-2 text-sm leading-relaxed text-tlc-ink">
                  {metadata.summary}
                </p>
              </section>
            )}

            {headings.length > 0 && (
              <details className="group print:hidden mb-8 rounded-[10px] border border-tlc-border bg-tlc-surface p-4 lg:hidden">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-bold uppercase tracking-[0.06em] text-tlc-ink [&::-webkit-details-marker]:hidden">
                  <span className="inline-flex items-center gap-2">
                    <ListOrdered
                      className="h-3.5 w-3.5 text-tlc-pine"
                      aria-hidden="true"
                    />
                    Mục lục báo cáo ({headings.length} mục)
                  </span>
                  <span className="text-[11px] font-semibold text-tlc-pine">
                    <span className="group-open:hidden">Mở mục lục</span>
                    <span className="hidden group-open:inline">Thu gọn</span>
                  </span>
                </summary>
                <ol className="mt-3 space-y-2 border-l border-tlc-border pl-3.5 text-xs">
                  {headings.map((heading, idx) => (
                    <li key={heading.id}>
                      <a
                        href={`#${heading.id}`}
                        className="block leading-snug text-tlc-body transition-colors hover:text-tlc-pine"
                      >
                        {idx + 1}. {heading.text}
                      </a>
                    </li>
                  ))}
                </ol>
              </details>
            )}

            <div
              className={cn(
                "prose max-w-none text-tlc-body",
                "print:prose-sm print:text-black",
              )}
            >
              {children}
            </div>

            <section
              className="mt-12 rounded-[10px] border border-tlc-border bg-tlc-surface p-6"
              aria-labelledby="methodology-sources-heading"
            >
              <h2
                id="methodology-sources-heading"
                className="font-heading text-xl font-semibold text-tlc-ink"
              >
                Phương pháp và nguồn kiểm chứng
              </h2>
              <p className="mt-2.5 text-sm leading-relaxed text-tlc-body">
                {metadata.methodology ||
                  "Phương pháp chưa được người biên tập xác minh."}
              </p>
              {metadata.sources.length > 0 ? (
                <ol className="mt-4 list-decimal space-y-2 pl-5 text-sm text-tlc-body">
                  {metadata.sources.map((source) => (
                    <li key={source.url}>
                      <a
                        href={source.url}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-tlc-pine underline underline-offset-4"
                      >
                        {source.title}
                      </a>
                      {source.publisher ? ` — ${source.publisher}` : ""}
                      {source.accessedAt
                        ? ` (truy cập ${source.accessedAt})`
                        : ""}
                    </li>
                  ))}
                </ol>
              ) : (
                <p className="mt-3 text-sm font-medium text-tlc-warn">
                  Chưa có nguồn được kiểm duyệt để công bố.
                </p>
              )}
            </section>
          </div>

          {/* Cột phải sticky: TOC + Công cụ so sánh / tính dòng tiền */}
          <aside className="print:hidden lg:col-span-4">
            <div className="space-y-5 lg:sticky lg:top-24">
              {headings.length > 0 && (
                <nav
                  aria-label="Mục lục bài viết"
                  className="hidden rounded-[10px] border border-tlc-border bg-tlc-surface p-5 lg:block"
                >
                  <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
                    <ListOrdered className="h-3.5 w-3.5 text-tlc-pine" aria-hidden="true" />
                    Mục lục báo cáo
                  </p>
                  <ol className="mt-3 space-y-2 border-l border-tlc-border pl-3.5 text-xs">
                    {headings.map((heading, idx) => (
                      <li key={heading.id}>
                        <a
                          href={`#${heading.id}`}
                          className="block leading-snug text-tlc-body transition-colors hover:text-tlc-pine"
                        >
                          {idx + 1}. {heading.text}
                        </a>
                      </li>
                    ))}
                  </ol>
                </nav>
              )}

              <div className="space-y-3 rounded-[10px] border border-tlc-border bg-tlc-elevated p-5">
                <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
                  Công cụ ra quyết định
                </p>
                <h2 className="font-heading text-lg font-semibold text-tlc-ink">
                  Kiểm chứng lại bằng số liệu riêng của anh/chị
                </h2>
                <div className="space-y-2 pt-1">
                  <Link
                    href="/projects/compare"
                    className="flex h-10 w-full items-center justify-between rounded-[6px] border border-tlc-border bg-tlc-surface px-3.5 text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Scale className="h-3.5 w-3.5 text-tlc-pine" aria-hidden="true" />
                      Mở bảng so sánh dự án
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/analysis"
                    className="flex h-10 w-full items-center justify-between rounded-[6px] border border-tlc-border bg-tlc-surface px-3.5 text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                  >
                    <span className="inline-flex items-center gap-2">
                      <Calculator className="h-3.5 w-3.5 text-tlc-pine" aria-hidden="true" />
                      Chạy Stress-Test dòng tiền
                    </span>
                    <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
                  </Link>
                  <Link
                    href="/contact"
                    className="flex h-10 w-full items-center justify-center rounded-[6px] bg-tlc-pine px-4 text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
                  >
                    Trao đổi 1-1 về bài toán này
                  </Link>
                </div>
              </div>
            </div>
          </aside>
        </div>

        <nav
          className="print:hidden mt-12 grid gap-3 border-t border-tlc-border pt-6 text-xs font-semibold text-tlc-pine sm:grid-cols-2 md:grid-cols-4"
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
