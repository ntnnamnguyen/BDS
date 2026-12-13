"use client";

import { createElement, useState } from "react";
import { FileDown, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import type {
  ProjectComparisonBenchmark,
  ProjectComparisonItem,
} from "@/features/projects/compare";
import { trackAnalyticsEventOnce } from "@/lib/analytics/events";
import { downloadReactPdfDocument } from "@/lib/pdf/download-pdf";

interface ComparisonPdfButtonProps {
  items: readonly ProjectComparisonItem[];
  benchmark: ProjectComparisonBenchmark;
}

export function ComparisonPdfButton({
  items,
  benchmark,
}: ComparisonPdfButtonProps) {
  const [isGenerating, setIsGenerating] = useState(false);

  if (items.length < 2) return null;

  const fileName = `hanoi-estate-so-sanh-${items.map((item) => item.slug).join("-vs-")}.pdf`;

  const handleDownload = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    try {
      await downloadReactPdfDocument(async () => {
        const { ComparisonReportPdf } = await import(
          "@/features/projects/components/ComparisonReportPdf"
        );
        return createElement(ComparisonReportPdf, { items, benchmark });
      }, fileName);

      trackAnalyticsEventOnce("compare-pdf", "download_report", {
        report_type: "project_comparison",
      });
      toast.success("Đã tạo và tải xuống bảng so sánh PDF.");
    } catch (error) {
      console.error("[PDF] Lỗi khi xuất bảng so sánh:", error);
      toast.error("Không thể xuất bảng so sánh PDF lúc này. Vui lòng thử lại.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <button
      type="button"
      disabled={isGenerating}
      onClick={() => void handleDownload()}
      className="inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[6px] border border-tlc-pine bg-tlc-pine-tint px-4 text-xs font-semibold text-tlc-pine transition-colors hover:bg-tlc-pine hover:text-tlc-pine-on disabled:cursor-wait disabled:opacity-70"
    >
      {isGenerating ? (
        <>
          <LoaderCircle className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
          <span>Đang xuất PDF...</span>
        </>
      ) : (
        <>
          <FileDown className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Tải bảng so sánh PDF</span>
        </>
      )}
    </button>
  );
}
