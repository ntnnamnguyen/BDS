"use client";

import type { ProjectsViewMode } from "@/features/projects/components/useProjectsMapSync";
import { getSalesStatusLabel, SALES_STATUSES } from "@/features/projects/schemas";
import { cn } from "@/lib/utils";

export interface FilterSelectOption {
  readonly value: string;
  readonly label: string;
}

export const SALES_STATUS_FILTER_OPTIONS: readonly FilterSelectOption[] = [
  { value: "", label: "Tất cả trạng thái" },
  ...SALES_STATUSES.map((status) => ({
    value: status,
    label: getSalesStatusLabel(status),
  })),
];

const BASE_SELECT_CLASS =
  "min-h-11 w-full rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 py-2.5 font-sans text-xs font-medium leading-5 text-tlc-ink transition-colors focus:border-tlc-pine focus:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine/20";

interface ProjectFilterSelectProps {
  id?: string;
  name: string;
  ariaLabel: string;
  options: readonly FilterSelectOption[];
  value?: string;
  defaultValue?: string;
  onChange?: (value: string) => void;
  className?: string;
}

/** Shared `<select>` control for both controlled and uncontrolled project filter forms. */
export function ProjectFilterSelect({
  id,
  name,
  ariaLabel,
  options,
  value,
  defaultValue,
  onChange,
  className,
}: ProjectFilterSelectProps) {
  return (
    <select
      id={id}
      name={name}
      aria-label={ariaLabel}
      value={value}
      defaultValue={value === undefined ? defaultValue : undefined}
      onChange={
        onChange ? (event) => onChange(event.target.value) : undefined
      }
      className={cn(BASE_SELECT_CLASS, className)}
    >
      {options.map((option) => (
        <option key={option.value || "all"} value={option.value}>
          {option.label}
        </option>
      ))}
    </select>
  );
}

interface ProjectFilterHiddenFieldsProps {
  tag?: string;
  featured?: boolean;
  view?: ProjectsViewMode;
  search?: string;
  productType?: string;
  budget?: string;
  minLegalMilestones?: string;
  salesStatus?: string;
}

/** Renders hidden `<input>` elements for active filter params not directly bound in a form. */
export function ProjectFilterHiddenFields({
  tag,
  featured,
  view,
  search,
  productType,
  budget,
  minLegalMilestones,
  salesStatus,
}: ProjectFilterHiddenFieldsProps) {
  return (
    <>
      {tag && <input type="hidden" name="tag" value={tag} />}
      {featured && <input type="hidden" name="featured" value="true" />}
      {view && view !== "split" && (
        <input type="hidden" name="view" value={view} />
      )}
      {search && <input type="hidden" name="search" value={search} />}
      {productType && (
        <input type="hidden" name="productType" value={productType} />
      )}
      {budget && <input type="hidden" name="budget" value={budget} />}
      {minLegalMilestones && (
        <input
          type="hidden"
          name="minLegalMilestones"
          value={minLegalMilestones}
        />
      )}
      {salesStatus && (
        <input type="hidden" name="salesStatus" value={salesStatus} />
      )}
    </>
  );
}
