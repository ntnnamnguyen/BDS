import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export type LuxuryButtonVariant = "primary" | "outline" | "ghost" | "subtle";
export type LuxuryButtonSize = "sm" | "md" | "lg";

type LuxuryButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "variant" | "size"
> & {
  variant?: LuxuryButtonVariant;
  size?: LuxuryButtonSize;
};

const LUXURY_VARIANTS: Record<LuxuryButtonVariant, string> = {
  primary:
    "border border-tlc-pine bg-tlc-pine text-tlc-pine-on hover:bg-tlc-pine-hover",
  outline:
    "border border-tlc-pine bg-transparent text-tlc-pine hover:bg-tlc-pine hover:text-tlc-pine-on",
  ghost:
    "bg-transparent text-tlc-body hover:bg-tlc-surface hover:text-tlc-pine",
  subtle:
    "border border-tlc-pine-border bg-tlc-pine-tint text-tlc-pine hover:bg-tlc-pine hover:text-tlc-pine-on",
};

const LUXURY_SIZES: Record<LuxuryButtonSize, string> = {
  sm: "h-9 px-3 text-xs",
  md: "h-10 px-3.5 text-xs",
  lg: "h-11 px-5 text-sm",
};

const BUTTON_BASE_VARIANT_MAP = {
  primary: "default",
  outline: "outline",
  ghost: "ghost",
  subtle: "secondary",
} as const;

export function LuxuryButton({
  variant = "primary",
  size = "lg",
  className,
  ...props
}: LuxuryButtonProps) {
  return (
    <Button
      variant={BUTTON_BASE_VARIANT_MAP[variant]}
      className={cn(
        "cursor-pointer gap-2 rounded-[6px] font-sans font-semibold transition-colors",
        LUXURY_SIZES[size],
        LUXURY_VARIANTS[variant],
        className,
      )}
      {...props}
    />
  );
}
