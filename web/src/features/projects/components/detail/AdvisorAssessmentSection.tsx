import { ShieldAlert } from "lucide-react";

import type { ProjectDetail } from "@/features/projects/schemas";
import { formatViDate } from "@/lib/format";

interface AdvisorAssessmentSectionProps {
  project: ProjectDetail;
}

/** Editorial context, verified field highlights, and two-way advisor risk assessment. */
export function AdvisorAssessmentSection({
  project,
}: AdvisorAssessmentSectionProps) {
  const features = project.features ?? [];
  const pros = project.analysis?.pros ?? [];
  const cons = project.analysis?.cons ?? [];
  const notSuitableFor = project.analysis?.notSuitableFor ?? [];
  const hasAdvisorAssessment =
    pros.length > 0 || cons.length > 0 || notSuitableFor.length > 0;

  return (
    <div className="mx-auto w-full max-w-7xl space-y-10 px-4 pb-10 sm:px-6 lg:col-start-2 lg:row-start-1 lg:mx-0 lg:max-w-none lg:px-0 lg:pb-10">
      {project.description && (
        <section className="rounded-[10px] border border-tlc-border bg-tlc-surface p-6 sm:p-8">
          <h2 className="mb-3 text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
            Bối cảnh &amp; Nhận định tổng thể
          </h2>
          <p className="text-base leading-relaxed text-tlc-ink sm:text-lg">
            {project.description}
          </p>
          <dl className="mt-6 grid grid-cols-1 gap-4 border-t border-tlc-border pt-5 text-xs sm:grid-cols-3">
            <div>
              <dt className="text-tlc-muted">Người phân tích / Kiểm duyệt</dt>
              <dd className="mt-1 font-semibold text-tlc-ink">
                {project.analystName || "Chưa rõ"} ·{" "}
                {project.reviewerName || "Chưa kiểm duyệt"}
              </dd>
            </div>
            <div>
              <dt className="text-tlc-muted">Cập nhật / Xuất bản</dt>
              <dd className="mt-1 tabular-nums text-tlc-ink">
                {formatViDate(project.updatedAt, "Chưa xác minh")} ·{" "}
                {formatViDate(project.publishedAt, "Chưa xác minh")}
              </dd>
            </div>
            <div>
              <dt className="text-tlc-muted">Công bố xung đột lợi ích</dt>
              <dd className="mt-1 text-tlc-body">
                {project.commercialDisclosure || "Chưa có công bố."}
              </dd>
            </div>
          </dl>
        </section>
      )}

      {features.length > 0 && (
        <section className="rounded-[10px] border border-tlc-border bg-tlc-elevated p-6 sm:p-8">
          <h2 className="font-heading text-xl font-semibold text-tlc-ink">
            Điểm nổi bật &amp; Thông số thực tế
          </h2>
          <ul className="mt-4 grid gap-3 sm:grid-cols-2">
            {features.map((feature) => (
              <li
                key={feature}
                className="flex items-start gap-2.5 text-sm text-tlc-body"
              >
                <span
                  aria-hidden="true"
                  className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-tlc-pine"
                />
                <span>{feature}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {hasAdvisorAssessment && (
        <section
          id="advisor-assessment"
          className="scroll-mt-24 rounded-[10px] border border-tlc-border bg-tlc-elevated p-4 sm:p-8"
        >
          <h2 className="font-heading text-xl font-semibold text-tlc-ink sm:text-2xl">
            Thẩm định 2 chiều của Cố vấn
          </h2>
          {(pros.length > 0 || cons.length > 0) && (
            <div className="mt-4 grid gap-4 sm:mt-6 sm:gap-6 md:grid-cols-2">
              <div className="rounded-[8px] border border-tlc-pine-border bg-tlc-safe-bg p-4 sm:p-5">
                <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-tlc-safe">
                  Điểm cộng thực địa
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-tlc-ink sm:mt-3 sm:space-y-2 sm:text-sm">
                  {pros.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>
              <div className="rounded-[8px] border border-tlc-risk-border bg-tlc-risk-bg p-4 sm:p-5">
                <h3 className="text-xs font-bold uppercase tracking-[0.06em] text-tlc-risk">
                  Điểm trừ &amp; Lưu ý rủi ro
                </h3>
                <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-tlc-ink sm:mt-3 sm:space-y-2 sm:text-sm">
                  {cons.map((item) => (
                    <li key={item}>• {item}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          {notSuitableFor.length > 0 && (
            <aside
              aria-label="Đối tượng không phù hợp với dự án"
              className="mt-4 rounded-[8px] border border-tlc-risk-border border-l-4 border-l-tlc-risk bg-tlc-risk-bg p-4 sm:mt-6 sm:p-5"
            >
              <div className="flex items-center gap-2 text-tlc-risk">
                <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
                <h3 className="text-xs font-bold uppercase tracking-[0.06em]">
                  Không phù hợp nếu anh/chị…
                </h3>
              </div>
              <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-tlc-ink sm:mt-3 sm:space-y-2 sm:text-sm">
                {notSuitableFor.map((item) => (
                  <li key={item} className="flex items-start gap-2.5">
                    <span
                      aria-hidden="true"
                      className="mt-2 h-1.5 w-1.5 shrink-0 rounded-full bg-tlc-risk"
                    />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </aside>
          )}
        </section>
      )}
    </div>
  );
}
