"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";

/**
 * Callout chuyển đổi nhẹ ở đầu footer, tự ẩn trên `/contact` để tránh tự trỏ vòng.
 */
export function FooterCtaBanner() {
  const pathname = usePathname();

  if (pathname === "/contact") {
    return null;
  }

  return (
    <div className="mb-10 flex flex-col items-start justify-between gap-5 rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 sm:mb-12 sm:p-8 lg:flex-row lg:items-center dark:bg-tlc-surface">
      <div className="max-w-2xl space-y-1.5">
        <h2 className="font-heading text-[length:var(--text-fluid-h2)] font-medium text-tlc-ink">
          Cần thẩm định riêng một dự án anh/chị đang cân nhắc?
        </h2>
        <p className="text-[length:var(--text-fluid-body)] leading-relaxed text-tlc-body">
          Phản hồi bảng tính &amp; pháp lý trong 24h — không gọi điện nếu chọn nhận PDF qua Zalo.
        </p>
      </div>
      <Link
        href="/contact"
        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[4px] bg-tlc-pine px-5 text-sm font-medium text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine"
      >
        <span>Trao đổi 1-1 ngay</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
