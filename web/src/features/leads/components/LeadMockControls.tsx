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
}: LeadMockControlsProps) {
  if (!config.enabled) {
    return null;
  }

  return (
    <div className="space-y-3 rounded-[8px] border border-tlc-bronze-border bg-tlc-warn-bg p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <MockDataBadge className="border-tlc-bronze-border bg-tlc-elevated text-tlc-warn" />
        <span className="text-[10px] font-semibold uppercase tracking-[0.06em] text-tlc-muted">
          Chỉ development
        </span>
      </div>

      <div className="space-y-1.5">
        <label
          className="block text-[10px] font-semibold uppercase tracking-[0.06em] text-tlc-ink"
          htmlFor={controlId}
        >
          Kết quả gửi thử
        </label>
        <select
          className="h-10 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 text-base text-tlc-ink focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm"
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
