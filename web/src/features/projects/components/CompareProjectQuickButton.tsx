"use client";

import { Check, Scale } from "lucide-react";

import {
  toCompareProjectRef,
  useOptionalCompareTray,
} from "@/features/projects/components/CompareTrayContext";
import { cn } from "@/lib/utils";

interface CompareProjectQuickButtonProps {
  projectId: string;
  slug: string;
  name: string;
  location: string | null;
  priceRange: string | null;
  thumbnailUrl: string | null;
  className?: string;
}

export function CompareProjectQuickButton({
  projectId,
  slug,
  name,
  location,
  priceRange,
  thumbnailUrl,
  className,
}: CompareProjectQuickButtonProps) {
  const tray = useOptionalCompareTray();
  if (!tray) return null;

  const isSelected = tray.isSelected(slug);

  return (
    <button
      type="button"
      onClick={() =>
        tray.toggleItem(
          toCompareProjectRef({
            id: projectId,
            slug,
            name,
            location,
            priceRange,
            thumbnailUrl,
          }),
        )
      }
      aria-pressed={isSelected}
      aria-label={
        isSelected
          ? "Bỏ dự án khỏi bảng so sánh"
          : "Thêm dự án vào bảng so sánh"
      }
      className={cn(
        "inline-flex h-9 shrink-0 cursor-pointer items-center justify-center gap-1.5 whitespace-nowrap rounded-[4px] border px-2.5 text-xs font-medium transition-colors sm:h-10 sm:px-3.5",
        isSelected
          ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on hover:bg-tlc-pine-hover"
          : "border-tlc-border bg-tlc-elevated text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-surface",
        className,
      )}
    >
      {isSelected ? (
        <Check className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      ) : (
        <Scale className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
      )}
      <span>{isSelected ? "Đã chọn" : "+ So sánh"}</span>
    </button>
  );
}
