import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type LuxuryButtonVariant =
  | "primary"
  | "outline"
  | "ghost"
  | "subtle"
  | "editorial";
export type LuxuryButtonSize = "sm" | "md" | "lg";
export type LuxuryButtonFit = "nowrap" | "truncate" | "wrap";

type LuxuryButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "variant" | "size" | "fit"
> & {
  variant?: LuxuryButtonVariant;
  size?: LuxuryButtonSize;
  fit?: LuxuryButtonFit;
};

const LUXURY_VARIANTS: Record<LuxuryButtonVariant, string> = {
  primary:
    "border border-tlc-pine bg-tlc-pine text-tlc-pine-on hover:bg-tlc-pine-hover",
  outline:
    "border border-tlc-border-strong bg-tlc-elevated text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-surface",
  ghost:
    "bg-transparent text-tlc-body hover:bg-tlc-surface hover:text-tlc-pine",
  subtle:
    "border border-tlc-pine-border bg-tlc-pine-tint text-tlc-pine hover:bg-tlc-pine hover:text-tlc-pine-on",
  editorial:
    "h-auto rounded-none border-0 border-b border-tlc-pine bg-transparent px-0 pb-1 text-tlc-pine hover:border-tlc-pine-hover hover:bg-transparent hover:text-tlc-pine-hover",
};

const LUXURY_SIZES: Record<LuxuryButtonSize, string> = {
  sm: "h-9 px-3.5 text-xs",
  md: "h-10 px-4 text-[13px]",
  lg: "h-11 px-5 text-sm",
};

const LUXURY_WRAP_SIZES: Record<LuxuryButtonSize, string> = {
  sm: "min-h-9 px-3.5 py-2 text-xs",
  md: "min-h-10 px-4 py-2.5 text-[13px]",
  lg: "min-h-11 px-5 py-2.5 text-sm",
};

const BUTTON_BASE_VARIANT_MAP = {
  primary: "default",
  outline: "outline",
  ghost: "ghost",
  subtle: "secondary",
  editorial: "link",
} as const;

export function LuxuryButton({
  variant = "primary",
  size = "lg",
  fit = "nowrap",
  className,
  ...props
}: LuxuryButtonProps) {
  return (
    <Button
      variant={BUTTON_BASE_VARIANT_MAP[variant]}
      fit={fit}
      className={cn(
        "cursor-pointer gap-2 rounded-[4px] font-sans font-medium transition-colors",
        variant !== "editorial" &&
          (fit === "wrap" ? LUXURY_WRAP_SIZES[size] : LUXURY_SIZES[size]),
        LUXURY_VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}
