import { ListOrdered } from "lucide-react";

import type { ArticleHeadingItem } from "@/features/insights/components/PostLayout";

interface ArticleTocProps {
  headings: readonly ArticleHeadingItem[];
  variant: "mobile" | "desktop";
}

function ArticleTocList({ headings }: { headings: readonly ArticleHeadingItem[] }) {
  return (
    <ol className="mt-3 space-y-2 border-l border-tlc-border pl-3.5 text-xs">
      {headings.map((heading, idx) => (
        <li key={heading.id}>
          <a
            href={`#${heading.id}`}
            className="block leading-snug text-tlc-body transition-colors hover:text-tlc-bronze"
          >
            {idx + 1}. {heading.text}
          </a>
        </li>
      ))}
    </ol>
  );
}

export function ArticleToc({ headings, variant }: ArticleTocProps) {
  if (headings.length === 0) return null;

  if (variant === "mobile") {
    return (
      <details className="group mb-8 rounded-[10px] border border-tlc-border bg-tlc-surface p-4 lg:hidden print:hidden">
        <summary className="flex cursor-pointer list-none items-center justify-between gap-2 text-xs font-bold uppercase tracking-[0.06em] text-tlc-ink [&::-webkit-details-marker]:hidden">
          <span className="inline-flex items-center gap-2">
            <ListOrdered
              className="h-3.5 w-3.5 text-tlc-pine"
              aria-hidden="true"
            />
            Mục lục báo cáo ({headings.length} mục)
          </span>
          <span className="text-[11px] font-semibold text-tlc-pine">
            <span className="group-open:hidden">Mở mục lục</span>
            <span className="hidden group-open:inline">Thu gọn</span>
          </span>
        </summary>
        <ArticleTocList headings={headings} />
      </details>
    );
  }

  return (
    <nav
      aria-label="Mục lục bài viết"
      className="hidden rounded-[10px] border border-tlc-border bg-tlc-surface p-5 lg:block"
    >
      <p className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
        <ListOrdered className="h-3.5 w-3.5 text-tlc-pine" aria-hidden="true" />
        Mục lục báo cáo
      </p>
      <ArticleTocList headings={headings} />
    </nav>
  );
}
