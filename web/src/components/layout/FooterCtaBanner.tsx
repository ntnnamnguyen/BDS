"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight } from "lucide-react";

import { CtaPanel } from "@/components/ui/layout-compositions";

/**
 * Callout chuyển đổi nhẹ ở đầu footer, tự ẩn trên `/contact` để tránh tự trỏ vòng.
 */
export function FooterCtaBanner() {
  const pathname = usePathname();

  if (pathname === "/contact") {
    return null;
  }

  return (
    <CtaPanel
      headingAs="h2"
      align="auto"
      tone="elevated"
      className="mb-10 sm:mb-12 dark:bg-tlc-surface"
      title="Cần thẩm định riêng một dự án anh/chị đang cân nhắc?"
      description="Phản hồi bảng tính & pháp lý trong 24h — không gọi điện nếu chọn nhận PDF qua Zalo."
      actions={
        <Link
          href="/contact"
          className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[4px] bg-tlc-pine px-5 text-sm font-medium text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine"
        >
          <span>Trao đổi 1-1 ngay</span>
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      }
    />
  );
}
