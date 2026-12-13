"use client";
import { FileDown } from "lucide-react";

export const DownloadPdfButton = () => {
  return (
    <button
      onClick={() => window.print()}
      className="print:hidden inline-flex h-10 cursor-pointer items-center gap-2 rounded-[6px] border border-tlc-pine bg-tlc-elevated px-4 text-xs font-semibold text-tlc-pine transition-colors hover:bg-tlc-pine hover:text-tlc-pine-on"
    >
      <FileDown size={16} />
      Tải báo cáo PDF (Lưu trữ)
    </button>
  );
};
