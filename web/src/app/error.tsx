"use client";

import { useEffect } from "react";
import Link from "next/link";
import { Building2, RotateCcw } from "lucide-react";

import { RouteStatusView } from "@/components/layout/RouteStatusView";
import { LuxuryButton } from "@/components/ui/luxury-button";

interface GlobalErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

const QUICK_LINKS = [
  { href: "/", label: "Trang chủ" },
  { href: "/contact", label: "Trao đổi 1-1" },
  { href: "/analysis", label: "Tính dòng tiền" },
] as const;

export default function GlobalError({ error, reset }: GlobalErrorProps) {
  useEffect(() => {
    console.error("[AppErrorBoundary]", error);
  }, [error]);

  return (
    <RouteStatusView
      code="500"
      tone="risk"
      title="Hệ thống tạm gián đoạn"
      description="Kết nối dữ liệu chưa phản hồi ổn định. Anh/chị vui lòng thử tải lại hoặc chuyển sang danh mục dự án."
      referenceCode={error.digest}
      actions={
        <>
          <LuxuryButton
            type="button"
            variant="primary"
            size="lg"
            onClick={reset}
          >
            <RotateCcw className="h-4 w-4 shrink-0" aria-hidden="true" />
            Thử tải lại
          </LuxuryButton>
          <LuxuryButton asChild variant="outline" size="lg">
            <Link href="/projects">
              <Building2 className="h-4 w-4 shrink-0" aria-hidden="true" />
              Danh sách dự án
            </Link>
          </LuxuryButton>
        </>
      }
      quickLinks={QUICK_LINKS}
    />
  );
}
