"use client";

import React from "react";
import Link from "next/link";
import { motion } from "framer-motion";

import { DownloadPdfButton } from "@/features/insights/mdx/components/DownloadPdfButton";
import { PrintFooter } from "@/features/insights/mdx/components/PrintFooter";
import { PrintHeader } from "@/features/insights/mdx/components/PrintHeader";
import type { PostMetadata } from "@/features/insights/schemas";
import { getPostIndexabilityIssues } from "@/features/insights/editorial";
import { cn } from "@/lib/utils";

interface PostLayoutProps {
  children: React.ReactNode;
  metadata: PostMetadata;
}

export const PostLayout = ({ children, metadata }: PostLayoutProps) => {
  const indexabilityIssues = getPostIndexabilityIssues(metadata);

  return (
    <article className="relative max-w-4xl mx-auto px-6 py-12 md:py-20 bg-white">
      {/* 1. PDF ONLY: Header bản quyền xuất hiện ở đầu mỗi trang in */}
      <PrintHeader />

      {/* 2. WEB ONLY: Điều hướng & Actions */}
      <div className="print:hidden flex justify-between items-center mb-12">
        <motion.div 
          initial={{ opacity: 0, x: -20 }}
          animate={{ opacity: 1, x: 0 }}
          className="flex items-center gap-3"
        >
          <div className="h-[1px] w-8 bg-luxury-bronze" />
          <span className="text-[10px] uppercase tracking-[0.3em] text-luxury-bronze font-bold">
            {metadata.category}
          </span>
        </motion.div>
        
        <DownloadPdfButton />
      </div>

      {/* 3. MAIN HEADER: Xuất hiện trên cả Web & PDF */}
      <header className="mb-16 print:mb-10">
        <motion.h1 
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          className="font-serif text-4xl md:text-6xl text-slate-900 leading-[1.1] italic mb-8"
        >
          {metadata.title}
        </motion.h1>

        <div className="flex flex-wrap items-center gap-x-8 gap-y-4 text-[10px] text-slate-400 uppercase tracking-[0.2em] border-y border-slate-100 py-6">
          <div className="flex items-center gap-2">
            <span className="text-slate-300">Tác giả:</span>
            {metadata.author && metadata.authorUrl ? (
              <Link href={metadata.authorUrl} className="font-semibold text-slate-900 underline">
                {metadata.author}
              </Link>
            ) : (
              <span className="font-semibold text-amber-700">Chưa xác minh</span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <span className="text-slate-300">Ngày xuất bản:</span>
            <span className="text-slate-600">{metadata.date}</span>
          </div>
          {metadata.updated && (
            <div className="flex items-center gap-2">
              <span className="text-slate-300">Cập nhật:</span>
              <span className="text-slate-600">{metadata.updated}</span>
            </div>
          )}
          {metadata.reviewer && (
            <div className="flex items-center gap-2">
              <span className="text-slate-300">Kiểm duyệt:</span>
              {metadata.reviewerUrl ? (
                <Link href={metadata.reviewerUrl} className="font-semibold text-slate-900 underline">
                  {metadata.reviewer}
                </Link>
              ) : (
                <span className="text-slate-600">{metadata.reviewer}</span>
              )}
            </div>
          )}
          {metadata.readTime && (
            <div className="flex items-center gap-2">
              <span className="text-slate-300">Thời gian đọc:</span>
              <span className="text-slate-600">{metadata.readTime}</span>
            </div>
          )}
        </div>
      </header>

      {indexabilityIssues.length > 0 && (
        <aside className="mb-10 border border-amber-200 bg-amber-50 p-5 text-sm text-amber-950">
          <p className="font-semibold">Bài viết đang chờ kiểm duyệt nội dung và nguồn.</p>
          <p className="mt-2 text-xs leading-relaxed">
            Còn thiếu: {indexabilityIssues.join(", ")}. Trang này được đặt noindex cho đến khi hoàn tất.
          </p>
        </aside>
      )}

      {metadata.summary && (
        <section className="mb-10 border-l-2 border-luxury-bronze bg-slate-50 p-6" aria-labelledby="article-summary-heading">
          <h2 id="article-summary-heading" className="font-serif text-2xl text-slate-900">Kết luận ngắn</h2>
          <p className="mt-3 text-sm leading-relaxed text-slate-700">{metadata.summary}</p>
        </section>
      )}

      {/* 4. CONTENT AREA: Typography được tinh chỉnh */}
      <main className={cn(
        "prose prose-slate max-w-none",
        "prose-headings:font-serif prose-headings:italic prose-headings:text-slate-900",
        "prose-p:text-slate-600 prose-p:leading-relaxed prose-p:font-light text-justify",
        "prose-strong:text-slate-900 prose-strong:font-medium",
        "print:prose-sm print:prose-p:text-black" // Khi in, chữ chuyển sang đen để rõ nét
      )}>
        {children}
      </main>

      <section className="mt-16 border-t border-slate-200 pt-10" aria-labelledby="methodology-sources-heading">
        <h2 id="methodology-sources-heading" className="font-serif text-3xl text-slate-900">
          Phương pháp và nguồn
        </h2>
        <p className="mt-4 text-sm leading-relaxed text-slate-600">
          {metadata.methodology || "Phương pháp chưa được người biên tập xác minh."}
        </p>
        {metadata.sources.length > 0 ? (
          <ol className="mt-6 space-y-3 text-sm text-slate-600">
            {metadata.sources.map((source) => (
              <li key={source.url}>
                <a href={source.url} target="_blank" rel="noreferrer" className="underline decoration-luxury-bronze underline-offset-4">
                  {source.title}
                </a>
                {source.publisher ? ` — ${source.publisher}` : ""}
                {source.accessedAt ? ` (truy cập ${source.accessedAt})` : ""}
              </li>
            ))}
          </ol>
        ) : (
          <p className="mt-4 text-sm text-amber-700">Chưa có nguồn được kiểm duyệt để công bố.</p>
        )}
      </section>

      <nav className="print:hidden mt-12 grid gap-3 border-y border-slate-100 py-8 text-sm sm:grid-cols-2" aria-label="Nội dung liên quan">
        <Link href="/methodology" className="underline decoration-luxury-bronze underline-offset-4">Phương pháp thẩm định</Link>
        <Link href="/analysis" className="underline decoration-luxury-bronze underline-offset-4">Kiểm tra kịch bản dòng tiền</Link>
        <Link href="/projects" className="underline decoration-luxury-bronze underline-offset-4">Dự án đang phân tích</Link>
        <Link href="/contact" className="underline decoration-luxury-bronze underline-offset-4">Gửi bối cảnh cần làm rõ</Link>
      </nav>

      {/* 5. PDF ONLY: Footer bản quyền & Số trang */}
      <PrintFooter />

      {/* 6. WEB ONLY: Chữ ký cuối bài mang phong cách cá nhân */}
      <div className="print:hidden mt-20 pt-12 border-t border-slate-100 flex flex-col items-center text-center">
        <div className="w-12 h-12 rounded-full bg-slate-900 mb-4 flex items-center justify-center text-luxury-bronze font-serif italic text-xl">
          H
        </div>
        <p className="font-serif italic text-slate-800 mb-2">Đội ngũ Phân tích Hanoi Estate</p>
        <p className="text-[10px] uppercase tracking-widest text-slate-400">
          Cung cấp góc nhìn thực tế từ trái tim Hà Nội
        </p>
      </div>
    </article>
  );
};
