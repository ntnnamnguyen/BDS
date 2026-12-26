import Link from "next/link";
import { ArrowRight, Mail, Phone } from "lucide-react";

import { BrandMark3B } from "@/components/brand/BrandLogo";
import {
  buildResolvedSiteContact,
  siteConfig,
  type ResolvedSiteContact,
} from "@/config/site";
import { SocialLinks } from "@/components/ui/social-links";

import { FooterCtaBanner } from "./FooterCtaBanner";

export default function Footer({
  contact,
}: {
  contact?: ResolvedSiteContact;
}) {
  const resolved = contact ?? buildResolvedSiteContact();
  return (
    <footer className="site-footer border-t border-tlc-brand-gold/40 bg-tlc-surface text-tlc-ink">
      <div className="mx-auto max-w-7xl px-4 py-14 sm:px-6 lg:px-8">
        {/* Callout chuyển đổi nhẹ nhàng trước footer links (tự ẩn ở /contact) */}
        <FooterCtaBanner />

        {/* 4 cột thông tin cân đối theo Penpot Footer */}
        <div className="grid grid-cols-1 gap-10 border-b border-tlc-border pb-10 sm:grid-cols-2 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <div className="flex items-center gap-2.5">
              <BrandMark3B size={28} />
              <span className="font-heading text-lg font-medium tracking-tight text-tlc-ink">
                {siteConfig.name}
              </span>
            </div>
            <p className="max-w-sm text-sm leading-relaxed text-tlc-body">
              Hồ sơ pháp lý, mặt bằng và dòng tiền chung cư Hà Nội — đối chiếu 6 mốc pháp lý gốc, so sánh dự án và Stress-Test trả góp.
            </p>
            <div className="flex flex-wrap items-center gap-2 pt-1">
              <a
                href={resolved.telHref}
                aria-label={`Gọi ${resolved.phoneDisplay}`}
                className="metric-value inline-flex h-9 items-center gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-canvas px-3 font-sans text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
              >
                <Phone className="h-3.5 w-3.5 shrink-0 text-tlc-pine" aria-hidden="true" />
                <span>{resolved.phoneDisplay}</span>
              </a>
              <SocialLinks variant="compact" links={resolved.socialLinks} />
            </div>
            {resolved.mailtoHref && resolved.email && (
              <div className="pt-0.5 text-xs text-tlc-body">
                <a
                  href={resolved.mailtoHref}
                  className="inline-flex items-center gap-1.5 transition-colors hover:text-tlc-pine hover:underline"
                >
                  <Mail className="h-3.5 w-3.5 shrink-0 text-tlc-muted" aria-hidden="true" />
                  <span>{resolved.email}</span>
                </a>
              </div>
            )}
          </div>

          <div className="space-y-3 lg:col-span-3">
            <h3 className="font-sans text-xs font-semibold text-tlc-muted">
              Hồ sơ &amp; Công cụ
            </h3>
            <ul className="space-y-2.5 text-sm text-tlc-body">
              <li>
                <Link
                  href="/projects?productType=APARTMENT"
                  className="transition-colors hover:text-tlc-pine"
                >
                  Căn hộ chung cư
                </Link>
              </li>
              <li>
                <Link
                  href="/projects?minLegalMilestones=5"
                  className="transition-colors hover:text-tlc-pine"
                >
                  Hồ sơ pháp lý ≥ 5/6 mốc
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
            <h3 className="font-sans text-xs font-semibold text-tlc-muted">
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
                  Về {siteConfig.author} &amp; {siteConfig.name}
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
              <li>
                <Link
                  href="/contact?tab=work"
                  className="transition-colors hover:text-tlc-pine"
                >
                  Góp ý &amp; Liên hệ công việc
                </Link>
              </li>
            </ul>
          </div>

          <div className="space-y-3 lg:col-span-2">
            <h3 className="font-sans text-xs font-semibold text-tlc-muted">
              Phân tích &amp; Thị trường
            </h3>
            <p className="text-sm leading-relaxed text-tlc-body">
              Cập nhật hồ sơ pháp lý, tiến độ dự án và mặt bằng giá định kỳ.
            </p>
            <Link
              href="/expert-insights"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-tlc-pine hover:underline"
            >
              Xem báo cáo phân tích
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>

        <div className="flex flex-col justify-between gap-4 pt-6 text-xs text-tlc-muted sm:flex-row sm:items-center">
          <p>
            © 2026 {siteConfig.name} · {siteConfig.author} · {resolved.phoneDisplay}
          </p>
          <p>
            Thông tin tham khảo từ dữ liệu công bố, không thay thế tư vấn pháp lý chính thức.
          </p>
        </div>
      </div>
    </footer>
  );
}
