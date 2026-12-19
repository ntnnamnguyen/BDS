"use client";

import { useEffect } from "react";
import Link from "next/link";
import { MessageSquare, RotateCcw } from "lucide-react";

import { RouteStatusView } from "@/components/layout/RouteStatusView";
import { LuxuryButton } from "@/components/ui/luxury-button";

interface ProjectsErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

const QUICK_LINKS = [
  { href: "/", label: "Trang chủ" },
  { href: "/projects", label: "Danh sách dự án" },
  { href: "/analysis", label: "Tính dòng tiền" },
] as const;

export default function ProjectsError({ error, reset }: ProjectsErrorProps) {
  useEffect(() => {
    console.error("[ProjectsErrorBoundary]", error);
  }, [error]);

  return (
    <RouteStatusView
      code="503"
      tone="risk"
      title="Danh mục tạm gián đoạn"
      description="Hệ thống dữ liệu dự án chưa phản hồi. Anh/chị vui lòng thử tải lại hoặc nhắn trực tiếp để nhận hồ sơ."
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
