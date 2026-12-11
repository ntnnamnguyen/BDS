'use client';

import type { SalesStatus } from '@/features/projects/schemas';

interface SalesStatusSelectProps {
  defaultValue: string;
  options: readonly { value: SalesStatus; label: string }[];
}

export function SalesStatusSelect({
  defaultValue,
  options,
}: SalesStatusSelectProps) {
  return (
    <select
      name="salesStatus"
      aria-label="Lọc theo trạng thái bán hàng"
      defaultValue={defaultValue}
      onChange={(event) => event.currentTarget.form?.requestSubmit()}
      className="h-10 border border-luxury-taupe bg-luxury-base px-3 py-0 font-sans text-xs leading-10 uppercase tracking-[0.14em] text-luxury-ink focus:border-luxury-bronze focus:outline-none"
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
