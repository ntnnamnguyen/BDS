import { getProductTypeLabel } from "@/features/projects/labels";
import type { ProjectProductType } from "@/features/projects/schemas";
import { cn } from "@/lib/utils";

interface ProductTypeBadgeProps {
  productType: ProjectProductType | null | undefined;
  size?: "compact" | "default";
  className?: string;
}

/** Displays the semantic product-type tag (Apartment neutral, Low-Rise in Bronze). */
export function ProductTypeBadge({
  productType,
  size = "default",
  className,
}: ProductTypeBadgeProps) {
  const resolved = productType ?? "APARTMENT";
  const isLowRise = resolved === "LOW_RISE";

  return (
    <span
      className={cn(
        "inline-flex max-w-full items-center truncate rounded-[4px] border font-sans font-medium",
        size === "compact"
          ? "px-1.5 py-0.5 text-[10px] leading-tight"
          : "px-2 py-0.5 text-[11px] leading-tight",
        isLowRise
          ? "border-tlc-bronze-border bg-tlc-bronze-tint text-tlc-bronze"
          : "border-tlc-border bg-tlc-surface text-tlc-body",
        className,
      )}
    >
      {getProductTypeLabel(resolved)}
    </span>
  );
}
