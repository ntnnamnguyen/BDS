"use client";

import { parseData } from "@/lib/utils";

interface HighlightEntry {
  label?: string;
  value?: string | number;
}

interface ProjectHighlightProps {
  items: HighlightEntry[] | string;
}

export const ProjectHighlight = ({ items }: ProjectHighlightProps) => {
  const safeItems = parseData<HighlightEntry>(items);

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-0 my-8 overflow-hidden rounded-[10px] border border-tlc-border bg-tlc-elevated">
      {safeItems.map((item, index) => (
        <div
          key={`${item.label || "highlight"}-${index}`}
          className="p-5 border-r last:border-0 border-tlc-border flex flex-col items-center text-center"
        >
          <span className="text-[11px] uppercase tracking-[0.05em] text-tlc-muted mb-1.5">
            {item.label}
          </span>
          <span className="font-heading text-sm font-bold text-tlc-ink">
            {item.value}
          </span>
        </div>
      ))}
    </div>
  );
};
