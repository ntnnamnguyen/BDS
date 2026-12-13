"use client";

import { createElement, useState } from "react";
import { FileDown, LoaderCircle } from "lucide-react";
import { toast } from "sonner";

import type { InvestmentReportData } from "@/features/investment/calculator";
import { trackAnalyticsEventOnce } from "@/lib/analytics/events";
import { downloadReactPdfDocument } from "@/lib/pdf/download-pdf";

interface LazyReportDownloadButtonProps {
  data: InvestmentReportData;
  fileName: string;
}

export function LazyReportDownloadButton({
  data,
  fileName,
}: LazyReportDownloadButtonProps) {
  const [isGenerating, setIsGenerating] = useState(false);

  const handleDownload = async () => {
    if (isGenerating) return;
    setIsGenerating(true);
    try {
      await downloadReactPdfDocument(async () => {
        const { InvestmentReport } = await import(
          "@/features/investment/components/InvestmentReport"
        );
        return createElement(InvestmentReport, { data });
      }, fileName);

      trackAnalyticsEventOnce("investment-pdf", "download_report", {
        report_type: "investment_scenario",
      });
      toast.success("Đã tạo và tải xuống báo cáo PDF dòng tiền.");
    } catch (error) {
      console.error("[PDF] Lỗi khi xuất báo cáo dòng tiền:", error);
      toast.error("Không thể tạo báo cáo PDF lúc này. Vui lòng thử lại.");
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <button
      type="button"
      disabled={isGenerating}
      onClick={() => void handleDownload()}
      className="inline-flex h-11 w-full cursor-pointer items-center justify-center gap-2 rounded-[6px] bg-tlc-pine px-5 text-center text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover disabled:cursor-wait disabled:opacity-70"
    >
      {isGenerating ? (
        <>
          <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" />
          <span>Đang tạo &amp; tải file PDF...</span>
        </>
      ) : (
        <>
          <FileDown className="h-4 w-4" aria-hidden="true" />
          <span>Tải báo cáo PDF dòng tiền</span>
        </>
      )}
    </button>
  );
}
