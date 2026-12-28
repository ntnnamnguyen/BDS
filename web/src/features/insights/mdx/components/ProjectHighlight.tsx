"use client";

import { cn, parseData } from "@/lib/utils";

interface HighlightEntry {
  label?: string;
  value?: string | number;
}

interface ProjectHighlightProps {
  items: HighlightEntry[] | string;
}

export const ProjectHighlight = ({ items }: ProjectHighlightProps) => {
  const safeItems = parseData<HighlightEntry>(items);
  const total = safeItems.length;
  const mobileLastRowStart = Math.floor(Math.max(0, total - 1) / 2) * 2;
  const desktopLastRowStart = Math.floor(Math.max(0, total - 1) / 4) * 4;

  return (
    <div className="my-8 grid grid-cols-2 gap-0 overflow-hidden rounded-[4px] border border-tlc-border bg-tlc-elevated md:grid-cols-4 dark:bg-tlc-surface">
      {safeItems.map((item, index) => {
        const hasMobileBottomBorder = index < mobileLastRowStart;
        const hasMobileRightBorder = index % 2 === 0 && index !== total - 1;
        const hasDesktopBottomBorder = index < desktopLastRowStart;
        const hasDesktopRightBorder =
          (index + 1) % 4 !== 0 && index !== total - 1;

        return (
          <div
            key={`${item.label || "highlight"}-${index}`}
            className={cn(
              "flex min-w-0 flex-col items-center p-5 text-center border-tlc-border",
              hasMobileBottomBorder ? "border-b" : "border-b-0",
              hasMobileRightBorder ? "border-r" : "border-r-0",
              hasDesktopBottomBorder ? "md:border-b" : "md:border-b-0",
              hasDesktopRightBorder ? "md:border-r" : "md:border-r-0",
            )}
          >
            <span className="mb-1.5 font-sans text-xs text-tlc-muted">
              {item.label}
            </span>
            <span className="max-w-full break-words font-sans text-sm font-semibold leading-snug tabular-nums text-tlc-ink">
              {item.value}
            </span>
          </div>
        );
      })}
    </div>
  );
};
