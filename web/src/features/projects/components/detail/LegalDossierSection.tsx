import { ChevronDown, ExternalLink, FileCheck2 } from "lucide-react";

import { LegalProgressBar } from "@/features/projects/components/LegalProgressBar";
import {
  LEGAL_MILESTONE_DEFINITIONS,
  LEGAL_MILESTONE_STATUS_META,
  resolveSafeLegalDocumentHref,
  type LegalDossierSummary,
} from "@/features/projects/legal-dossier";
import type { LegalDossier } from "@/features/projects/schemas";
import { formatViDate } from "@/lib/format";
import { cn } from "@/lib/utils";

interface LegalDossierSectionProps {
  projectName?: string;
  legalStatus: string | null;
  legalCheckedAt: string | null | undefined;
  legalSourceUrl: string | null;
  normalizedLegalDossier: LegalDossier | null;
  legalSummary: LegalDossierSummary | null;
}

/** Six-milestone legal verification dossier section with R2 evidence links. */
export function LegalDossierSection({
  projectName,
  legalStatus,
  legalCheckedAt,
  legalSourceUrl,
  normalizedLegalDossier,
  legalSummary,
}: LegalDossierSectionProps) {
  const verifiedMilestonesWithDocs =
    normalizedLegalDossier?.milestones.filter(
      (milestone) =>
        milestone.status === "VERIFIED" &&
        Boolean(milestone.documentNumber?.trim()),
    ) ?? [];
  const trimmedProjectName = projectName?.trim();

  return (
    <section
      className="scroll-mt-24 rounded-[4px] border border-tlc-border bg-tlc-elevated p-4 sm:p-5 dark:bg-tlc-surface"
      aria-labelledby="legal-dossier-heading"
    >
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-tlc-border pb-3">
        <h2
          id="legal-dossier-heading"
          className="min-w-0 scroll-mt-24 break-words font-heading text-lg font-medium text-tlc-ink sm:text-xl"
        >
          {trimmedProjectName
            ? `Hồ sơ pháp lý 6 mốc · ${trimmedProjectName}`
            : "Hồ sơ pháp lý 6 cột mốc"}
        </h2>
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
          <span className="font-heading italic tabular-nums text-tlc-muted">
            Kiểm tra {formatViDate(legalCheckedAt, "Chưa xác minh")}
          </span>
          {legalSourceUrl && (
            <a
              href={legalSourceUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1 font-medium text-tlc-pine hover:underline"
            >
              Nguồn gốc
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>

      {normalizedLegalDossier && legalSummary ? (
        <div className="mt-3.5 space-y-3">
          <LegalProgressBar legalDossier={normalizedLegalDossier} compact />

          {normalizedLegalDossier.summaryNote && (
            <p className="text-xs leading-relaxed text-tlc-body sm:text-[13px]">
              {normalizedLegalDossier.summaryNote}
            </p>
          )}

          {verifiedMilestonesWithDocs.length > 0 && (
            <ul
              data-legal-verified-summary="true"
              className="divide-y divide-tlc-border rounded-[4px] border border-tlc-border bg-tlc-surface/60 text-xs dark:bg-tlc-elevated/60"
            >
              {verifiedMilestonesWithDocs.map((milestone) => {
                const definition = LEGAL_MILESTONE_DEFINITIONS.find(
                  (def) => def.key === milestone.key,
                );
                const shortTitle = definition?.shortLabel ?? milestone.label;
                return (
                  <li
                    key={`summary-${milestone.key}`}
                    className="flex min-w-0 flex-col gap-0.5 px-3 py-2 sm:flex-row sm:items-baseline sm:justify-between sm:gap-3"
                  >
                    <span className="min-w-0 text-tlc-muted">{shortTitle}</span>
                    <div className="flex min-w-0 flex-wrap items-baseline gap-x-2.5 gap-y-0.5 sm:justify-end">
                      <span className="min-w-0 break-words font-medium tabular-nums text-tlc-ink">
                        {milestone.documentNumber}
                      </span>
                      {milestone.issuedAt && (
                        <span className="shrink-0 whitespace-nowrap tabular-nums text-tlc-muted">
                          {milestone.issuedAt}
                        </span>
                      )}
                    </div>
                  </li>
                );
              })}
            </ul>
          )}

          <div>
            <input
              id="legal-milestones-toggle"
              type="checkbox"
              className="peer sr-only"
            />
            <label
              htmlFor="legal-milestones-toggle"
              className="flex cursor-pointer items-center justify-between gap-3 rounded-[4px] border border-tlc-border bg-tlc-surface px-3.5 py-2 text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine peer-checked:border-tlc-pine-border peer-checked:bg-tlc-pine-tint peer-checked:text-tlc-pine peer-checked:[&_.legal-chevron]:rotate-180 peer-checked:[&_.legal-when-closed]:hidden peer-checked:[&_.legal-when-open]:inline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-tlc-pine dark:bg-tlc-elevated"
            >
              <span>
                <span className="legal-when-closed">
                  Xem chi tiết {normalizedLegalDossier.milestones.length} cột mốc
                </span>
                <span className="legal-when-open hidden">
                  Thu gọn {normalizedLegalDossier.milestones.length} cột mốc
                </span>
              </span>
              <ChevronDown
                className="legal-chevron h-3.5 w-3.5 shrink-0 text-tlc-pine transition-transform"
                aria-hidden="true"
              />
            </label>

            <ol className="mt-4 hidden gap-4 peer-checked:grid md:grid-cols-2">
              {normalizedLegalDossier.milestones.map((milestone, index) => {
                const statusMeta = LEGAL_MILESTONE_STATUS_META[milestone.status];
                const definition = LEGAL_MILESTONE_DEFINITIONS.find(
                  (def) => def.key === milestone.key,
                );
                const docHref = resolveSafeLegalDocumentHref(
                  milestone.sourceUrl,
                );

                return (
                  <li
                    key={milestone.key}
                    className="flex flex-col justify-between rounded-[4px] border border-tlc-border bg-tlc-canvas/60 p-4 sm:p-5 dark:bg-tlc-elevated"
                  >
                    <div className="space-y-2">
                      <div className="flex items-start justify-between gap-3">
                        <span className="font-sans text-xs font-semibold tabular-nums text-tlc-pine">
                          Mốc 0{index + 1}
                        </span>
                        <span
                          className={cn(
                            "rounded-[4px] border px-2 py-0.5 text-[11px] font-medium",
                            statusMeta.badgeClass,
                          )}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                      <h3 className="font-heading text-base font-medium text-tlc-ink">
                        {milestone.label}
                      </h3>
                      {definition?.guidance && (
                        <p className="text-xs leading-relaxed text-tlc-muted">
                          {definition.guidance}
                        </p>
                      )}
                    </div>

                    <div className="mt-4 space-y-1.5 border-t border-tlc-border pt-3 text-xs text-tlc-body">
                      {milestone.documentNumber && (
                        <p>
                          <span className="font-normal text-tlc-muted">
                            Số hiệu văn bản:{" "}
                          </span>
                          <span className="font-medium text-tlc-ink">
                            {milestone.documentNumber}
                          </span>
                        </p>
                      )}
                      {milestone.issuedAt && (
                        <p>
                          <span className="font-normal text-tlc-muted">
                            Ngày ban hành / ghi nhận:{" "}
                          </span>
                          <span className="tabular-nums text-tlc-ink">
                            {milestone.issuedAt}
                          </span>
                        </p>
                      )}
                      {milestone.note && (
                        <p className="leading-relaxed text-tlc-body">
                          {milestone.note}
                        </p>
                      )}
                      {docHref && (
                        <div className="pt-1">
                          <a
                            href={docHref}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1.5 font-medium text-tlc-pine hover:underline"
                          >
                            <FileCheck2
                              className="h-3.5 w-3.5"
                              aria-hidden="true"
                            />
                            Xem văn bản / tài liệu kiểm chứng
                            <ExternalLink
                              className="h-3 w-3"
                              aria-hidden="true"
                            />
                          </a>
                        </div>
                      )}
                    </div>
                  </li>
                );
              })}
            </ol>
          </div>
        </div>
      ) : (
        <div className="mt-5 space-y-2 text-sm text-tlc-body">
          <p className="font-medium text-tlc-ink">
            {legalStatus || "Chưa có thông tin pháp lý được xác minh."}
          </p>
        </div>
      )}
    </section>
  );
}
