import type { Metadata } from "next";
import Link from "next/link";
import { Building2, MessageSquare } from "lucide-react";

import { RouteStatusView } from "@/components/layout/RouteStatusView";
import { LuxuryButton } from "@/components/ui/luxury-button";
import { siteConfig } from "@/config/site";

export const metadata: Metadata = {
  title: `Không tìm thấy trang | ${siteConfig.name}`,
  robots: { index: false, follow: false },
};

const QUICK_LINKS = [
  { href: "/", label: "Trang chủ" },
  { href: "/projects/compare", label: "So sánh dự án" },
  { href: "/analysis", label: "Tính dòng tiền" },
] as const;

export default function NotFound() {
  return (
    <RouteStatusView
      code="404"
      tone="bronze"
      title="Không tìm thấy trang này"
      description="Hồ sơ dự án hoặc bài viết đã thay đổi đường dẫn, hoặc hiện không còn tồn tại."
      actions={
        <>
          <LuxuryButton asChild variant="primary" size="lg">
            <Link href="/projects">
              <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              Danh sách dự án
            </Link>
          </LuxuryButton>
          <LuxuryButton asChild variant="outline" size="lg">
            <Link href="/contact">
              <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
              Trao đổi 1-1
            </Link>
          </LuxuryButton>
        </>
      }
      quickLinks={QUICK_LINKS}
    />
  );
}
