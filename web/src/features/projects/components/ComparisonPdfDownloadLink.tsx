"use client";

import { PDFDownloadLink } from "@react-pdf/renderer";
import { Download } from "lucide-react";

import type {
  ProjectComparisonBenchmark,
  ProjectComparisonItem,
} from "@/features/projects/compare";
import { ComparisonReportPdf } from "@/features/projects/components/ComparisonReportPdf";
import { trackAnalyticsEventOnce } from "@/lib/analytics/events";

interface ComparisonPdfDownloadLinkProps {
  items: readonly ProjectComparisonItem[];
  benchmark: ProjectComparisonBenchmark;
  fileName: string;
}

export function ComparisonPdfDownloadLink({
  items,
  benchmark,
  fileName,
}: ComparisonPdfDownloadLinkProps) {
  return (
    <PDFDownloadLink
      document={<ComparisonReportPdf items={items} benchmark={benchmark} />}
      fileName={fileName}
      onClick={() =>
        trackAnalyticsEventOnce("compare-pdf", "download_report", {
          report_type: "project_comparison",
        })
      }
      className="inline-flex h-10 items-center justify-center gap-2 rounded-[6px] border border-tlc-pine bg-tlc-pine-tint px-4 text-xs font-semibold text-tlc-pine transition-colors hover:bg-tlc-pine hover:text-tlc-pine-on"
    >
      {({ loading }) => (
        <>
          <Download className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{loading ? "Đang tạo PDF..." : "Tải bảng so sánh PDF"}</span>
        </>
      )}
    </PDFDownloadLink>
  );
}
