"use client";

import { ChevronDown } from "lucide-react";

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
}

export function LeadMockControls({
  config,
  controlId,
}: LeadMockControlsProps) {
  if (!config.enabled) {
    return null;
  }

  return (
    <div className="space-y-3 rounded-[4px] border border-tlc-bronze-border bg-tlc-warn-bg p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <MockDataBadge className="border-tlc-bronze-border bg-tlc-elevated text-tlc-warn" />
        <span className="font-sans text-[11px] font-medium text-tlc-muted">
          Chỉ development
        </span>
      </div>

      <div className="space-y-1.5">
        <label
          className="block font-sans text-xs font-medium text-tlc-ink"
          htmlFor={controlId}
        >
          Kết quả gửi thử
        </label>
        <div className="relative min-w-0">
          <select
            className="h-10 w-full appearance-none rounded-[4px] border border-tlc-border bg-tlc-canvas pl-3 pr-9 text-base text-tlc-ink focus-visible:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:text-sm dark:border-tlc-border-strong"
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
          <ChevronDown
            className="pointer-events-none absolute right-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-tlc-muted"
            aria-hidden="true"
          />
        </div>
      </div>
    </div>
  );
}
