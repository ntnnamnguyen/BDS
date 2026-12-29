import { ChevronDown } from "lucide-react";

import {
  normalizeProjectFaq,
  type ProjectFaqItem,
} from "@/features/projects/faq";

interface ProjectFaqSectionProps {
  projectName: string;
  items: readonly ProjectFaqItem[];
}

/**
 * Pure Server Component rendering buyer-facing project Q&A with native `<details>`.
 * Keeps every answer in SSR HTML for crawlers and AI search while remaining compact on mobile.
 */
export function ProjectFaqSection({
  projectName,
  items,
}: ProjectFaqSectionProps) {
  const normalizedItems = normalizeProjectFaq(items);
  if (normalizedItems.length === 0) return null;

  const trimmedName = projectName.trim();

  return (
    <section
      id="project-faq"
      aria-labelledby="project-faq-heading"
      data-project-faq="true"
      className="scroll-mt-24 border-t border-tlc-border bg-tlc-canvas px-4 py-8 sm:px-6 sm:py-10 lg:px-8"
    >
      <div className="mx-auto max-w-7xl space-y-5">
        <h2
          id="project-faq-heading"
          className="min-w-0 break-words font-heading text-xl font-medium text-tlc-ink sm:text-2xl"
        >
          {trimmedName
            ? `Câu hỏi thực tế · ${trimmedName}`
            : "Câu hỏi thực tế về dự án"}
        </h2>

        <div className="space-y-3">
          {normalizedItems.map((item, index) => (
            <details
              key={item.question}
              open={index === 0}
              className="group rounded-[4px] border border-tlc-border bg-tlc-elevated dark:bg-tlc-surface"
            >
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-4 py-3.5 sm:px-5 sm:py-4 [&::-webkit-details-marker]:hidden">
                <h3 className="min-w-0 break-words font-sans text-sm font-medium leading-snug text-tlc-ink sm:text-base">
                  {item.question}
                </h3>
                <ChevronDown
                  className="h-4 w-4 shrink-0 text-tlc-muted transition-transform group-open:rotate-180"
                  aria-hidden="true"
                />
              </summary>
              <div className="border-t border-tlc-border/70 px-4 py-3.5 text-sm leading-relaxed whitespace-pre-line break-words text-tlc-body sm:px-5 sm:py-4">
                {item.answer}
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}
