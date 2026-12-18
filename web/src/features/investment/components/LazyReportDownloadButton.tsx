"use client";

import { createElement } from "react";
import { FileDown, LoaderCircle } from "lucide-react";

import { usePdfDownload } from "@/components/ui/use-pdf-download";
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
  const { isGenerating, runDownload } = usePdfDownload();

  const handleDownload = () => {
    void runDownload(
      async () => {
        await downloadReactPdfDocument(async () => {
          const { InvestmentReport } = await import(
            "@/features/investment/components/InvestmentReport"
          );
          return createElement(InvestmentReport, { data });
        }, fileName);

        trackAnalyticsEventOnce("investment-pdf", "download_report", {
          report_type: "investment_scenario",
        });
      },
      {
        successMessage: "Đã tạo và tải xuống báo cáo PDF dòng tiền.",
        errorMessage: "Không thể tạo báo cáo PDF lúc này. Vui lòng thử lại.",
        logContext: "Lỗi khi xuất báo cáo dòng tiền",
      },
    );
  };

  return (
    <button
      type="button"
      disabled={isGenerating}
      onClick={handleDownload}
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
