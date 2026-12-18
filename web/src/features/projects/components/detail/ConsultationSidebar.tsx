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
        <div className="rounded-[10px] border border-tlc-border bg-tlc-elevated p-6">
          <p className="text-center text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
            Trao đổi độc lập 1-1
          </p>
          <h2 className="mt-1 text-center font-heading text-xl font-semibold text-tlc-ink">
            Nhận bảng giá &amp; dòng tiền dự án này
          </h2>
          {preview ? (
            <p className="mt-4 text-center text-sm text-tlc-muted">
              Biểu mẫu liên hệ bị tắt trong chế độ xem trước.
            </p>
          ) : (
            <div className="mt-5">
              <PrivateContactForm
                projectId={projectId}
                sourcePath={sourcePath}
              />
            </div>
          )}
        </div>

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
