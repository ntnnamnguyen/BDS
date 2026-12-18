"use client";

import type { ReactNode } from "react";
import { ChevronDown, ChevronUp } from "lucide-react";

import type { ProjectComparisonItem } from "@/features/projects/compare";
import { cn } from "@/lib/utils";

export interface AvailableCompareOption {
  slug: string;
  name: string;
  location: string | null;
}

export type GroupKey = "pricing" | "legal" | "density" | "advisor";

export function formatMillionPerSqm(value: number): string {
  const millions = value / 1_000_000;
  return `${millions.toFixed(1).replace(/\.0$/, "")} tr/m²`;
}

export function hasRowDifference(
  values: readonly (string | null | undefined)[],
): boolean {
  const normalized = values.map((value) => (value ?? "").trim());
  return new Set(normalized).size > 1;
}

export function shortProjectName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length <= 14) return trimmed;
  const words = trimmed.split(/\s+/);
  if (words.length >= 2) {
    const twoWords = `${words[0]} ${words[1]}`;
    if (twoWords.length <= 16) return twoWords;
  }
  return `${trimmed.slice(0, 13)}…`;
}

const MOBILE_ROW_TH_BASE =
  "block w-full border-b border-r-0 border-tlc-border bg-tlc-surface/70 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.04em] md:sticky md:left-0 md:z-10 md:table-cell md:w-auto md:border-b-0 md:border-r md:bg-tlc-elevated md:p-3.5 md:text-xs md:normal-case md:tracking-normal";

const MOBILE_DATA_TD_BASE =
  "block border-r border-tlc-border p-3 last:border-r-0 md:table-cell md:p-3.5";

export function ComparisonGroupHeaderRow({
  id,
  title,
  colSpan,
  isOpen,
  onToggle,
}: {
  id: string;
  title: string;
  colSpan: number;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <tr id={id} role="row" className="block bg-tlc-surface md:table-row">
      <td
        role="cell"
        colSpan={colSpan}
        className="block w-full px-4 py-3 md:table-cell"
      >
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={onToggle}
          className="flex w-full cursor-pointer items-center justify-between text-left text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-ink"
        >
          <span>{title}</span>
          {isOpen ? (
            <ChevronUp className="h-4 w-4 text-tlc-pine" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-tlc-pine" aria-hidden="true" />
          )}
        </button>
      </td>
    </tr>
  );
}

export function ComparisonDataRow({
  label,
  labelClassName,
  cellClassName,
  items,
  isColumnHiddenOnMobile,
  renderCell,
}: {
  label: ReactNode;
  labelClassName?: string;
  cellClassName?: string;
  items: readonly ProjectComparisonItem[];
  isColumnHiddenOnMobile: (index: number) => boolean;
  renderCell: (item: ProjectComparisonItem) => ReactNode;
}) {
  const isSingleItem = items.length === 1;
  return (
    <tr
      role="row"
      className={cn(
        "grid md:table-row",
        isSingleItem ? "grid-cols-1" : "grid-cols-2",
      )}
    >
      <th
        role="rowheader"
        scope="row"
        className={cn(
          MOBILE_ROW_TH_BASE,
          isSingleItem ? "col-span-1" : "col-span-2",
          labelClassName,
        )}
      >
        {label}
      </th>
      {items.map((item, columnIndex) => (
        <td
          key={item.slug}
          role="cell"
          className={cn(
            MOBILE_DATA_TD_BASE,
            cellClassName,
            isColumnHiddenOnMobile(columnIndex) && "hidden md:table-cell",
          )}
        >
          {renderCell(item)}
        </td>
      ))}
    </tr>
  );
}
