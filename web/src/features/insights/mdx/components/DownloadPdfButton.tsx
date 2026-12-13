"use client";

import { createElement, useState } from "react";
import { FileDown, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import type { PostMetadata } from "@/features/insights/schemas";
import { trackAnalyticsEventOnce } from "@/lib/analytics/events";
import { downloadReactPdfDocument } from "@/lib/pdf/download-pdf";

interface DownloadPdfButtonProps {
  slug?: string;
  metadata?: PostMetadata;
  rawContent?: string;
}

export const DownloadPdfButton = ({
  slug,
  metadata,
  rawContent = "",
}: DownloadPdfButtonProps) => {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownload = async () => {
    if (!metadata) {
      window.print();
      return;
    }
    if (isGenerating) return;

    setIsGenerating(true);
    const safeSlug = slug?.trim() || "bao-cao-thuc-dia";
    const fileName = `hanoi-estate-${safeSlug}.pdf`;

    try {
      await downloadReactPdfDocument(async () => {
        const { ArticleReportPdf } = await import(
          "@/features/insights/mdx/components/ArticleReportPdf"
        );
        return createElement(ArticleReportPdf, { metadata, rawContent });
      }, fileName);

      trackAnalyticsEventOnce(`article-pdf-${safeSlug}`, "download_report", {
        report_type: "editorial_article",
      });
      toast.success("Đã tạo và tải xuống báo cáo PDF lưu trữ.");
    } catch (error) {
      console.error("[PDF] Lỗi khi xuất bài viết PDF:", error);
      toast.error("Không thể tạo file PDF lúc này. Vui lòng thử lại.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <button
      type="button"
      disabled={isGenerating}
      onClick={() => void handleDownload()}
      className="print:hidden inline-flex h-10 cursor-pointer items-center gap-2 rounded-[6px] border border-tlc-pine bg-tlc-elevated px-4 text-xs font-semibold text-tlc-pine transition-colors hover:bg-tlc-pine hover:text-tlc-pine-on disabled:cursor-wait disabled:opacity-70"
    >
      {isGenerating ? (
        <>
          <LoaderCircle size={15} className="animate-spin" aria-hidden="true" />
          <span>Đang tạo file PDF...</span>
        </>
      ) : (
        <>
          <FileDown size={15} aria-hidden="true" />
          <span>Tải báo cáo PDF (Lưu trữ)</span>
        </>
      )}
    </button>
  );
};
