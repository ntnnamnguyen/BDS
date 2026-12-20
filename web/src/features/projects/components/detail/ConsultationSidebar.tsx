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
      className="mx-auto w-full max-w-7xl scroll-mt-24 px-4 py-10 sm:px-6 lg:col-start-4 lg:row-start-1 lg:mx-0 lg:max-w-none lg:px-0 lg:pt-0 lg:pb-10"
    >
      <div className="space-y-6 lg:sticky lg:top-24">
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
          <ProjectWatchlistWidget
            projectId={projectId}
            projectName={projectName}
            sourcePath={sourcePath}
            mockConfig={leadMockConfig}
            variant="card"
          />
        )}
      </div>
    </aside>
  );
}
