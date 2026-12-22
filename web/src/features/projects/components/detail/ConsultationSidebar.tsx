import { CtaPanel } from "@/components/ui/layout-compositions";
import { PrivateContactForm } from "@/features/leads/components/PrivateContactForm";
import { ProjectWatchlistWidget } from "@/features/leads/components/ProjectWatchlistWidget";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";

interface ConsultationSidebarProps {
  projectId: string;
  projectName: string;
  projectSlug: string;
  preview: boolean;
  leadMockConfig: LeadMockUiConfig;
}

/** Sticky consultation & watchlist sidebar for project detail pages. */
export function ConsultationSidebar({
  projectId,
  projectName,
  projectSlug,
  preview,
  leadMockConfig,
}: ConsultationSidebarProps) {
  const sourcePath = `/projects/${projectSlug}`;

  return (
    <aside
      id="project-private-consultation"
      className="min-w-0 scroll-mt-24 space-y-4"
    >
      <CtaPanel
        headingAs="h2"
        align="auto"
        tone="elevated"
        className="dark:bg-tlc-surface"
        title="Nhận bảng giá & dòng tiền dự án này"
        actions={
          preview ? (
            <p className="text-sm text-tlc-muted">
              Biểu mẫu liên hệ bị tắt trong chế độ xem trước.
            </p>
          ) : (
            <PrivateContactForm
              projectId={projectId}
              sourcePath={sourcePath}
              triggerClassName="w-full"
            />
          )
        }
      />

      {!preview && (
        <section
          aria-labelledby="watchlist-sidebar-heading"
          className="space-y-3 rounded-[4px] border border-tlc-border bg-tlc-surface p-4 sm:p-5"
        >
          <div className="space-y-1">
            <h2
              id="watchlist-sidebar-heading"
              className="font-heading text-lg font-medium text-tlc-ink"
            >
              Theo dõi biến động dự án
            </h2>
            <p className="text-xs leading-relaxed text-tlc-body">
              Nhận thông báo khi có bảng giá hoặc pháp lý mới.
            </p>
          </div>
          <ProjectWatchlistWidget
            projectId={projectId}
            projectName={projectName}
            sourcePath={sourcePath}
            mockConfig={leadMockConfig}
            variant="dialog"
            triggerLabel="Đăng ký nhận biến động giá & pháp lý"
          />
        </section>
      )}
    </aside>
  );
}
