import { CheckCircle2 } from "lucide-react";

import { cn } from "@/lib/utils";

interface ProjectHighlightsSectionProps {
  features: readonly string[];
}

/** Editorial field highlights and key specs card placed above the legal dossier. */
export function ProjectHighlightsSection({
  features,
}: ProjectHighlightsSectionProps) {
  if (features.length === 0) return null;

  return (
    <section
      id="project-highlights"
      aria-labelledby="project-highlights-heading"
      className="scroll-mt-24 rounded-[4px] border border-tlc-border border-t-2 border-t-tlc-pine bg-tlc-surface p-4 sm:p-6"
    >
      <h2
        id="project-highlights-heading"
        className="font-heading text-lg font-medium text-tlc-ink sm:text-xl"
      >
        Điểm nổi bật &amp; Thông số thực tế
      </h2>

      <ul
        className={cn(
          "mt-4 grid gap-2.5 lg:gap-3",
          features.length === 3 ? "sm:grid-cols-3" : "sm:grid-cols-2",
        )}
      >
        {features.map((feature) => (
          <li
            key={feature}
            className="flex items-start gap-2.5 rounded-[4px] border border-tlc-border bg-tlc-elevated px-3.5 py-2.5 text-xs leading-relaxed text-tlc-ink sm:text-sm dark:bg-tlc-canvas"
          >
            <CheckCircle2
              className="mt-0.5 h-4 w-4 shrink-0 text-tlc-pine"
              aria-hidden="true"
            />
            <span>{feature}</span>
          </li>
        ))}
      </ul>
    </section>
  );
}
