import {
  getProductTypeLabel,
  type ProjectProductType,
} from "@/features/projects/schemas";
import { cn } from "@/lib/utils";

interface ProductTypeBadgeProps {
  productType: ProjectProductType | null | undefined;
  size?: "compact" | "default";
  className?: string;
}

/** Displays the semantic product-type pill (Apartment in Pine, Low-Rise in Bronze). */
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
        "inline-flex max-w-full items-center truncate rounded-full border font-bold uppercase",
        size === "compact"
          ? "px-1.5 py-0.5 text-[9px] tracking-[0.04em]"
          : "px-2.5 py-1 text-[10px] tracking-[0.06em]",
        isLowRise
          ? "border-tlc-bronze-border bg-tlc-bronze-tint text-tlc-bronze"
          : "border-tlc-pine-border bg-tlc-pine-tint text-tlc-pine",
        className,
      )}
    >
      {getProductTypeLabel(resolved)}
    </span>
  );
}
