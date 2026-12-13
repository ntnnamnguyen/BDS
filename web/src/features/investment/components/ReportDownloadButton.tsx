"use client";

import { PDFDownloadLink } from "@react-pdf/renderer";

import type { InvestmentReportData } from "@/features/investment/calculator";
import { InvestmentReport } from "@/features/investment/components/InvestmentReport";
import { trackAnalyticsEventOnce } from "@/lib/analytics/events";

interface ReportDownloadButtonProps {
  data: InvestmentReportData;
  fileName: string;
}

export function ReportDownloadButton({
  data,
  fileName,
}: ReportDownloadButtonProps) {
  return (
    <PDFDownloadLink
      document={<InvestmentReport data={data} />}
      fileName={fileName}
      onClick={() =>
        trackAnalyticsEventOnce("investment-pdf", "download_report", {
          report_type: "investment_scenario",
        })
      }
      className="inline-flex h-11 w-full items-center justify-center rounded-[6px] bg-tlc-pine px-5 font-sans text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
    >
      {({ loading }) =>
        loading ? "Đang khởi tạo PDF..." : "Tải báo cáo PDF chi tiết"
      }
    </PDFDownloadLink>
  );
}
