import { ShieldAlert } from "lucide-react";

import type { ProjectDetail } from "@/features/projects/schemas";

interface AdvisorAssessmentSectionProps {
  project: ProjectDetail;
}

/** Two-way advisor pros, cons, and unsuitable-buyer assessment. */
export function AdvisorAssessmentSection({
  project,
}: AdvisorAssessmentSectionProps) {
  const pros = project.analysis?.pros ?? [];
  const cons = project.analysis?.cons ?? [];
  const notSuitableFor = project.analysis?.notSuitableFor ?? [];
  const hasAdvisorAssessment =
    pros.length > 0 || cons.length > 0 || notSuitableFor.length > 0;

  if (!hasAdvisorAssessment) return null;

  return (
    <div className="mx-auto w-full max-w-7xl px-4 pb-10 sm:px-6 lg:col-start-2 lg:row-start-1 lg:mx-0 lg:max-w-none lg:px-0 lg:pb-10">
      <section
        id="advisor-assessment"
        className="scroll-mt-24 rounded-[4px] border border-tlc-border bg-tlc-elevated p-4 sm:p-8 dark:bg-tlc-surface"
      >
        <h2 className="font-heading text-xl font-medium text-tlc-ink sm:text-2xl">
          Thẩm định 2 chiều của Cố vấn
        </h2>
        {(pros.length > 0 || cons.length > 0) && (
          <div className="mt-4 grid gap-4 sm:mt-6 sm:gap-6 md:grid-cols-2">
            <div className="rounded-[4px] border border-tlc-safe-border border-l-2 border-l-tlc-safe bg-tlc-safe-bg p-4 sm:p-5">
              <h3 className="text-xs font-semibold text-tlc-safe">
                Điểm cộng thực địa
              </h3>
              <ul className="mt-2.5 space-y-1.5 text-xs leading-relaxed text-tlc-ink sm:mt-3 sm:space-y-2 sm:text-sm">
                {pros.map((item) => (
                  <li key={item}>• {item}</li>
                ))}
              </ul>
            </div>
            <div className="rounded-[4px] border border-tlc-risk-border border-l-2 border-l-tlc-risk bg-tlc-risk-bg p-4 sm:p-5">
              <h3 className="text-xs font-semibold text-tlc-risk">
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
            className="mt-4 rounded-[4px] border border-tlc-risk-border border-l-[3px] border-l-tlc-risk bg-tlc-risk-bg p-4 sm:mt-6 sm:p-5"
          >
            <div className="flex items-center gap-2 text-tlc-risk">
              <ShieldAlert className="h-4 w-4 shrink-0" aria-hidden="true" />
              <h3 className="text-xs font-semibold">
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
    </div>
  );
}
