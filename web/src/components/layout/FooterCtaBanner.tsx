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
    <div className="mb-12 flex flex-col items-start justify-between gap-6 rounded-[10px] border border-tlc-border bg-tlc-elevated p-6 sm:p-8 lg:flex-row lg:items-center">
      <div className="max-w-2xl space-y-2">
        <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
          Thẩm định độc lập 1-1
        </p>
        <h2 className="font-heading text-xl font-semibold text-tlc-ink sm:text-2xl">
          Cần thẩm định riêng một quỹ căn Starlake hoặc Ciputra anh/chị đang cân nhắc?
        </h2>
        <p className="text-sm leading-relaxed text-tlc-body">
          Gửi tầm tài chính và dự án quan tâm — tôi phản hồi bằng bảng tính dòng tiền và lưu ý pháp lý trong 24 giờ, cam kết không gọi điện làm phiền nếu chọn nhận PDF qua Zalo.
        </p>
      </div>
      <Link
        href="/contact"
        className="inline-flex h-11 shrink-0 items-center justify-center gap-2 rounded-[6px] bg-tlc-pine px-5 text-sm font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine"
      >
        <span>Trao đổi 1-1 ngay</span>
        <ArrowRight className="h-4 w-4" aria-hidden="true" />
      </Link>
    </div>
  );
}
