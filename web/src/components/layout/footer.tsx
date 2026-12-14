import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { siteConfig } from "@/config/site";

export default function Footer() {
  return (
    <footer className="site-footer border-t border-tlc-border bg-tlc-surface text-tlc-ink">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {/* Callout chuyển đổi nhẹ nhàng trước footer links */}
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

        {/* 4 cột thông tin cân đối theo Penpot Footer */}
        <div className="grid grid-cols-1 gap-10 border-b border-tlc-border pb-10 sm:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <div className="flex items-center gap-2.5">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/mark-light.svg"
                alt=""
                aria-hidden="true"
                className="h-7 w-auto shrink-0 dark:hidden"
              />
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img
                src="/brand/mark-dark.svg"
                alt=""
                aria-hidden="true"
                className="hidden h-7 w-auto shrink-0 dark:block"
              />
              <span className="font-heading text-lg font-bold tracking-tight text-tlc-ink">
                {siteConfig.name}
              </span>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-tlc-body">
              Nền tảng thẩm định dữ liệu BĐS hạng sang Tây Hồ &amp; Hà Nội. Minh bạch 6 mốc pháp lý gốc, giá bán thực tế gồm VAT và bài toán dòng tiền Stress-Test.
            </p>
          </div>

          <div className="space-y-3 lg:col-span-3">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
              Hồ sơ &amp; Công cụ
            </h3>
            <ul className="space-y-2.5 text-sm text-tlc-body">
              <li>
                <Link
                  href="/projects?productType=APARTMENT"
                  className="transition-colors hover:text-tlc-pine"
                >
                  Căn hộ Starlake &amp; Tây Hồ
                </Link>
              </li>
              <li>
                <Link
                  href="/projects?productType=LOW_RISE"
                  className="transition-colors hover:text-tlc-pine"
                >
                  Biệt thự &amp; Thấp tầng Tây Hồ
                </Link>
              </li>
              <li>
                <Link
                  href="/projects/compare"
                  className="transition-colors hover:text-tlc-pine"
                >
                  So sánh dự án song song
                </Link>
              </li>
              <li>
                <Link
                  href="/analysis"
                  className="transition-colors hover:text-tlc-pine"
                >
                  Tính dòng tiền Stress-Test
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 lg:col-span-3">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
              Chuẩn thẩm định
            </h3>
            <ul className="space-y-2.5 text-sm text-tlc-body">
              <li>
                <Link
                  href="/methodology"
                  className="transition-colors hover:text-tlc-pine"
                >
                  Phương pháp thẩm định 5 tiêu chí
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="transition-colors hover:text-tlc-pine"
                >
                  Về Nguyễn Thế Nam &amp; Thế Nam Advisory
                </Link>
              </li>
              <li>
                <Link
                  href="/disclaimer"
                  className="transition-colors hover:text-tlc-pine"
                >
                  Tuyên bố miễn trừ trách nhiệm
                </Link>
              </li>
              <li>
                <Link
                  href="/privacy"
                  className="transition-colors hover:text-tlc-pine"
                >
                  Chính sách bảo mật
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 lg:col-span-2">
            <h3 className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
              Cập nhật thực địa
            </h3>
            <p className="text-sm leading-relaxed text-tlc-body">
              Đồng bộ hiện trường Tây Hồ và bảng giá hàng tuần.
            </p>
            <Link
              href="/expert-insights"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-tlc-pine hover:underline"
            >
              Xem báo cáo thực địa
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 pt-6 text-xs text-tlc-muted sm:flex-row sm:items-center">
          <p>
            © 2026 Thế Nam Advisory · Nguyễn Thế Nam · Dữ liệu thẩm định BĐS Hà Nội.
          </p>
          <p>
            Thông tin tham khảo độc lập, không thay thế tư vấn pháp lý chính thức.
          </p>
        </div>
      </div>
    </footer>
  );
}
