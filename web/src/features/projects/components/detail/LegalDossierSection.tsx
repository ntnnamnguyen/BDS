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
  legalStatus: string | null;
  legalCheckedAt: string | null | undefined;
  legalSourceUrl: string | null;
  normalizedLegalDossier: LegalDossier | null;
  legalSummary: LegalDossierSummary | null;
}

/** Six-milestone legal verification dossier section with R2 evidence links. */
export function LegalDossierSection({
  legalStatus,
  legalCheckedAt,
  legalSourceUrl,
  normalizedLegalDossier,
  legalSummary,
}: LegalDossierSectionProps) {
  return (
    <section
      className="mb-12 scroll-mt-24 rounded-[10px] border border-tlc-border bg-tlc-elevated p-6 sm:p-8"
      aria-labelledby="legal-dossier-heading"
    >
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-tlc-border pb-5">
        <div>
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
            Thẩm định văn bản &amp; Minh chứng R2
          </p>
          <h2
            id="legal-dossier-heading"
            className="mt-1 scroll-mt-24 font-heading text-2xl font-semibold text-tlc-ink"
          >
            Hồ sơ Pháp lý theo 6 cột mốc kiểm chứng
          </h2>
        </div>
        <div className="text-left md:text-right">
          <p className="text-xs text-tlc-muted">
            Kiểm tra lần cuối ngày{" "}
            {formatViDate(legalCheckedAt, "Chưa xác minh")}
          </p>
          {legalSourceUrl && (
            <a
              href={legalSourceUrl}
              target="_blank"
              rel="noreferrer"
              className="mt-1 inline-flex items-center gap-1 text-xs font-semibold text-tlc-pine hover:underline"
            >
              Nguồn đối chiếu gốc
              <ExternalLink className="h-3 w-3" aria-hidden="true" />
            </a>
          )}
        </div>
      </div>

      {normalizedLegalDossier && legalSummary ? (
        <div className="mt-5 space-y-5 sm:space-y-6">
          <LegalProgressBar legalDossier={normalizedLegalDossier} />

          {normalizedLegalDossier.summaryNote && (
            <p className="text-sm leading-relaxed text-tlc-body">
              {normalizedLegalDossier.summaryNote}
            </p>
          )}

          <div>
            <input
              id="legal-milestones-mobile-toggle"
              type="checkbox"
              className="peer sr-only md:hidden"
            />
            <label
              htmlFor="legal-milestones-mobile-toggle"
              className="flex cursor-pointer items-center justify-between gap-3 rounded-[8px] border border-tlc-border bg-tlc-surface px-4 py-3 text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine peer-checked:border-tlc-pine-border peer-checked:bg-tlc-pine-tint peer-checked:text-tlc-pine peer-checked:[&_.legal-chevron]:rotate-180 peer-checked:[&_.legal-when-closed]:hidden peer-checked:[&_.legal-when-open]:inline peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-tlc-pine md:hidden"
            >
              <span>
                <span className="legal-when-closed">
                  Xem chi tiết {normalizedLegalDossier.milestones.length} cột
                  mốc ({legalSummary.verifiedCount}/
                  {legalSummary.applicableCount} đạt chuẩn)
                </span>
                <span className="legal-when-open hidden">
                  Thu gọn {normalizedLegalDossier.milestones.length} cột mốc
                  pháp lý
                </span>
              </span>
              <ChevronDown
                className="legal-chevron h-4 w-4 shrink-0 text-tlc-pine transition-transform"
                aria-hidden="true"
              />
            </label>

            <ol className="mt-4 hidden gap-4 peer-checked:grid md:mt-0 md:grid md:grid-cols-2">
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
                    className="flex flex-col justify-between rounded-[8px] border border-tlc-border bg-tlc-surface p-4 sm:p-5"
                  >
                    <div className="space-y-2.5">
                      <div className="flex items-start justify-between gap-3">
                        <span className="font-mono text-xs font-bold text-tlc-pine">
                          Mốc 0{index + 1}
                        </span>
                        <span
                          className={cn(
                            "rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em]",
                            statusMeta.badgeClass,
                          )}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                      <h3 className="font-heading text-base font-semibold text-tlc-ink">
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
                          <span className="font-medium text-tlc-muted">
                            Số hiệu văn bản:{" "}
                          </span>
                          <span className="font-semibold text-tlc-ink">
                            {milestone.documentNumber}
                          </span>
                        </p>
                      )}
                      {milestone.issuedAt && (
                        <p>
                          <span className="font-medium text-tlc-muted">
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
                            className="inline-flex items-center gap-1.5 font-semibold text-tlc-pine hover:underline"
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
