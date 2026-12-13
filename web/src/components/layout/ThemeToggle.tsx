"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTheme } from "next-themes";

import { cn } from "@/lib/utils";

const emptySubscribe = () => () => {};

interface ThemeToggleProps {
  className?: string;
}

export function ThemeToggle({ className }: ThemeToggleProps) {
  const { resolvedTheme, setTheme } = useTheme();
  const mounted = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false,
  );

  const isDark = mounted && resolvedTheme === "dark";

  return (
    <button
      type="button"
      onClick={() => setTheme(isDark ? "light" : "dark")}
      aria-label={
        isDark
          ? "Chuyển sang giao diện Sáng (Light Mode)"
          : "Chuyển sang giao diện Đọc đêm (Dark Mode)"
      }
      title={isDark ? "Chế độ Sáng (mặc định)" : "Chế độ Đọc đêm"}
      className={cn(
        "inline-flex size-10 cursor-pointer items-center justify-center rounded-[6px] border border-tlc-border bg-tlc-surface text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine",
        className,
      )}
    >
      {mounted ? (
        isDark ? (
          <Sun className="h-4 w-4" aria-hidden="true" />
        ) : (
          <Moon className="h-4 w-4" aria-hidden="true" />
        )
      ) : (
        <Moon className="h-4 w-4 opacity-60" aria-hidden="true" />
      )}
    </button>
  );
}
