import { CheckCircle2, Sparkles } from "lucide-react";

import { cn } from "@/lib/utils";

interface ProjectHighlightsSectionProps {
  features: readonly string[];
}

/** High-contrast field highlights and key specs banner placed above the legal dossier. */
export function ProjectHighlightsSection({
  features,
}: ProjectHighlightsSectionProps) {
  if (features.length === 0) return null;

  return (
    <section
      id="project-highlights"
      aria-labelledby="project-highlights-heading"
      className="mb-6 scroll-mt-24 rounded-[12px] border border-tlc-brand-panel-border border-t-2 border-t-tlc-brand-panel-gold bg-tlc-brand-panel p-5 text-tlc-brand-panel-on shadow-sm sm:mb-8 sm:p-6"
    >
      <div className="flex items-center gap-2.5">
        <span
          aria-hidden="true"
          className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-[8px] bg-tlc-brand-panel-gold/15 text-tlc-brand-panel-gold"
        >
          <Sparkles className="h-4 w-4" />
        </span>
        <h2
          id="project-highlights-heading"
          className="font-heading text-lg font-semibold text-tlc-brand-panel-on sm:text-xl"
        >
          Điểm nổi bật &amp; Thông số thực tế
        </h2>
      </div>

      <ul
        className={cn(
          "mt-4 grid gap-2.5 lg:gap-3",
          features.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2",
        )}
      >
        {features.map((feature) => (
          <li
            key={feature}
            className="flex items-start gap-2.5 rounded-[8px] border border-tlc-brand-panel-gold/25 bg-tlc-brand-panel-on/8 px-3.5 py-2.5 text-xs leading-relaxed text-tlc-brand-panel-on sm:text-sm"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-tlc-brand-panel-gold"
              aria-hidden="true"
            />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
