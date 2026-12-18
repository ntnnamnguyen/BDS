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
      className={cn(
        "inline-flex h-10 cursor-pointer items-center justify-center gap-2 rounded-[6px] border px-3.5 text-xs font-semibold transition-colors",
        isSelected
          ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on hover:bg-tlc-pine-hover"
          : "border-tlc-border bg-tlc-elevated text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine",
        className,
      )}
    >
      {isSelected ? (
        <Check className="h-3.5 w-3.5" aria-hidden="true" />
      ) : (
        <Scale className="h-3.5 w-3.5" aria-hidden="true" />
      )}
      <span>
        {isSelected ? "Đã thêm vào so sánh" : "+ Đưa vào bảng so sánh"}
      </span>
    </button>
  );
}
