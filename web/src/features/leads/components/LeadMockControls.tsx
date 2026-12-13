"use client";

import { MockDataBadge } from "@/components/ui/mock-data-badge";
import type {
  LeadMockOutcome,
  LeadMockUiConfig,
} from "@/lib/mocks/leads";

const outcomeOptions = [
  { value: "success", label: "Thành công" },
  { value: "conflict", label: "Trùng thông tin (409)" },
  { value: "error", label: "Lỗi hệ thống" },
] as const satisfies readonly {
  value: LeadMockOutcome;
  label: string;
}[];

interface LeadMockControlsProps {
  config: LeadMockUiConfig;
  controlId: string;
  theme?: "dark" | "light" | "auto";
}

export function LeadMockControls({
  config,
  controlId,
  theme = "auto",
}: LeadMockControlsProps) {
  if (!config.enabled) {
    return null;
  }

  const isDark = theme === "dark";

  return (
    <div
      className={
        isDark
          ? "space-y-3 rounded-[8px] border border-amber-400/25 bg-amber-400/5 p-4"
          : "space-y-3 rounded-[8px] border border-amber-600/30 bg-tlc-warn-bg p-4"
      }
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <MockDataBadge
          className={
            isDark
              ? "border-amber-300/40 bg-amber-300/10 text-amber-200"
              : "border-amber-600/30 bg-tlc-elevated text-tlc-warn"
          }
        />
        <span
          className={
            isDark
              ? "text-[10px] font-semibold uppercase tracking-[0.06em] text-white/60"
              : "text-[10px] font-semibold uppercase tracking-[0.06em] text-tlc-muted"
          }
        >
          Chỉ development
        </span>
      </div>

      <div className="space-y-1.5">
        <label
          className={
            isDark
              ? "block text-[10px] font-semibold uppercase tracking-[0.06em] text-white/75"
              : "block text-[10px] font-semibold uppercase tracking-[0.06em] text-tlc-ink"
          }
          htmlFor={controlId}
        >
          Kết quả gửi thử
        </label>
        <select
          className={
            isDark
              ? "h-10 w-full rounded-[6px] border border-white/15 bg-zinc-900 px-3 text-sm text-white outline-none focus:border-amber-300"
              : "h-10 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 text-sm text-tlc-ink outline-none focus:border-tlc-pine"
          }
          defaultValue={config.defaultOutcome}
          id={controlId}
          name="mockLead"
        >
          {outcomeOptions.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </div>
    </div>
  );
}
