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
      className="flex w-full items-center justify-center bg-luxury-bronze px-8 py-6 font-sans text-xs font-semibold uppercase tracking-luxury text-white transition-colors duration-500 hover:bg-luxury-ink"
    >
      {({ loading }) =>
        loading ? "Đang khởi tạo PDF..." : "Tải báo cáo PDF chi tiết"
      }
    </PDFDownloadLink>
  );
}
