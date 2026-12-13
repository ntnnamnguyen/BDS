'use client';

import type { SalesStatus } from '@/features/projects/schemas';

interface SalesStatusSelectProps {
  id?: string;
  defaultValue: string;
  options: readonly { value: SalesStatus; label: string }[];
}

export function SalesStatusSelect({
  id,
  defaultValue,
  options,
}: SalesStatusSelectProps) {
  return (
    <select
      id={id}
      name="salesStatus"
      aria-label="Lọc theo trạng thái bán hàng"
      defaultValue={defaultValue}
      className="min-h-11 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 py-2.5 font-sans text-xs font-medium leading-5 text-tlc-ink transition-colors focus:border-tlc-pine focus:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine/20"
    >
      <option value="">Tất cả trạng thái</option>
      {options.map((option) => (
        <option key={option.value} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}
