import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";

type LuxuryButtonProps = Omit<
  React.ComponentProps<typeof Button>,
  "variant"
> & {
  variant?: "primary" | "outline" | "ghost";
};

const variants = {
  primary:
    "bg-tlc-pine text-tlc-pine-on hover:bg-tlc-pine-hover",
  outline:
    "border border-tlc-pine bg-transparent text-tlc-pine hover:bg-tlc-pine hover:text-tlc-pine-on",
  ghost:
    "bg-transparent text-tlc-body hover:bg-tlc-surface hover:text-tlc-pine",
} as const;

export function LuxuryButton({
  variant = "primary",
  className,
  ...props
}: LuxuryButtonProps) {
  return (
    <Button
      variant={variant === "primary" ? "default" : variant}
      className={cn(
        "h-11 rounded-[6px] px-5 font-sans text-sm font-semibold transition-colors",
        variants[variant],
        className,
      )}
      {...props}
    />
  );
}
