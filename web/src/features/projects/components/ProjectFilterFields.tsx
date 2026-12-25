"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Check, ChevronDown } from "lucide-react";

import type { ProjectsViewMode } from "@/features/projects/components/useProjectsMapSync";
import {
  HANOI_AREA_GROUPS,
  normalizeProjectAreaKey,
  normalizeQueryAreaList,
  normalizeQueryTagList,
} from "@/features/projects/filters";
import { getSalesStatusLabel, SALES_STATUSES } from "@/features/projects/schemas";
import {
  normalizeProjectTagKey,
  PROJECT_LIFESTYLE_TAG_GROUPS,
} from "@/features/projects/tags";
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
  "min-h-10 w-full rounded-[4px] border border-tlc-border bg-tlc-elevated px-3 py-2 font-sans text-xs font-normal leading-5 text-tlc-ink transition-colors hover:border-tlc-border-strong focus:border-tlc-pine focus:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine/20 dark:bg-tlc-surface";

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
    <div className="relative min-w-0">
      <select
        id={id}
        name={name}
        aria-label={ariaLabel}
        value={value}
        defaultValue={value === undefined ? defaultValue : undefined}
        onChange={
          onChange ? (event) => onChange(event.target.value) : undefined
        }
        className={cn(BASE_SELECT_CLASS, "cursor-pointer appearance-none pr-8", className)}
      >
        {options.map((option) => (
          <option key={option.value || "all"} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      <ChevronDown
        size={14}
        aria-hidden="true"
        className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-tlc-muted"
      />
    </div>
  );
}

export interface FilterMultiSelectGroup {
  readonly id: string;
  readonly label?: string;
  readonly options: readonly string[];
}

export interface FilterMultiSelectProps {
  id?: string;
  name: string;
  label: string;
  ariaLabel?: string;
  placeholder: string;
  groups: readonly FilterMultiSelectGroup[];
  selectedValues?: readonly string[];
  defaultSelectedValues?: readonly string[];
  onChange?: (nextValues: string[]) => void;
  normalizeKey: (value: string) => string;
  normalizeValues: (values: readonly string[]) => string[];
  className?: string;
}

/** Shared multi-select popover matching native `<select>` height (`min-h-11`) with hidden inputs. */
export function FilterMultiSelect({
  id,
  name,
  label,
  ariaLabel,
  placeholder,
  groups,
  selectedValues,
  defaultSelectedValues,
  onChange,
  normalizeKey,
  normalizeValues,
  className,
}: FilterMultiSelectProps) {
  const [open, setOpen] = useState(false);
  const [internalValues, setInternalValues] = useState<string[]>(() =>
    normalizeValues(defaultSelectedValues ?? []),
  );
  const containerRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const popoverId = useId();

  const selected = normalizeValues(selectedValues ?? internalValues);
  const selectedKeys = new Set(selected.map(normalizeKey));
  const presetKeys = new Set(
    groups.flatMap((group) => group.options.map(normalizeKey)),
  );
  const customSelectedValues = selected.filter(
    (item) => !presetKeys.has(normalizeKey(item)),
  );
  const lowerLabel = label.toLocaleLowerCase("vi");
  const effectiveAriaLabel = ariaLabel ?? `Lọc theo ${lowerLabel}`;

  useEffect(() => {
    if (!open) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (
        containerRef.current &&
        !containerRef.current.contains(event.target as Node)
      ) {
        setOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
        triggerRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open]);

  const updateSelection = (nextValues: string[]) => {
    const normalized = normalizeValues(nextValues);
    if (selectedValues === undefined) {
      setInternalValues(normalized);
    }
    onChange?.(normalized);
  };

  const toggleValue = (optionValue: string) => {
    const targetKey = normalizeKey(optionValue);
    if (selectedKeys.has(targetKey)) {
      updateSelection(
        selected.filter((item) => normalizeKey(item) !== targetKey),
      );
      return;
    }
    updateSelection([...selected, optionValue]);
  };

  const buttonLabel =
    selected.length === 0
      ? placeholder
      : selected.length === 1
        ? selected[0]
        : `${label} (${selected.length})`;

  const renderCheckboxOption = (optionValue: string, checked: boolean) => (
    <label
      key={optionValue}
      className={cn(
        "flex cursor-pointer items-center gap-2 rounded-[4px] px-2 py-1.5 text-xs transition-colors",
        checked
          ? "bg-tlc-pine-tint font-medium text-tlc-pine"
          : "text-tlc-body hover:bg-tlc-surface hover:text-tlc-ink",
      )}
    >
      <input
        type="checkbox"
        checked={checked}
        onChange={() => toggleValue(optionValue)}
        className="sr-only"
      />
      <span
        aria-hidden="true"
        className={cn(
          "inline-flex size-4 shrink-0 items-center justify-center rounded-[4px] border transition-colors",
          checked
            ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
            : "border-tlc-border bg-tlc-canvas",
        )}
      >
        {checked && <Check className="h-3 w-3" />}
      </span>
      <span className="min-w-0 truncate">{optionValue}</span>
    </label>
  );

  return (
    <div ref={containerRef} className={cn("relative min-w-0", className)}>
      {selected.map((item) => (
        <input key={item} type="hidden" name={name} value={item} />
      ))}

      <button
        ref={triggerRef}
        id={id}
        type="button"
        aria-label={effectiveAriaLabel}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={popoverId}
        onClick={() => setOpen((prev) => !prev)}
        className={cn(
          BASE_SELECT_CLASS,
          "flex cursor-pointer items-center justify-between gap-2 text-left",
          selected.length > 0 && "border-tlc-pine/60 text-tlc-ink",
        )}
      >
        <span
          className={cn(
            "min-w-0 truncate",
            selected.length > 1 && "tabular-nums",
          )}
        >
          {buttonLabel}
        </span>
        <ChevronDown
          size={14}
          aria-hidden="true"
          className={cn(
            "shrink-0 text-tlc-muted transition-transform",
            open && "rotate-180 text-tlc-pine",
          )}
        />
      </button>

      {open && (
        <div
          id={popoverId}
          role="dialog"
          aria-label={effectiveAriaLabel}
          className="absolute left-0 top-full z-50 mt-1.5 w-[290px] max-w-[calc(100vw-2rem)] rounded-[4px] border border-tlc-border bg-tlc-elevated p-3 shadow-sm"
        >
          <div className="mb-2 flex items-center justify-between gap-2 border-b border-tlc-border pb-2">
            <span className="text-xs font-medium text-tlc-muted tabular-nums">
              {selected.length > 0
                ? `Đã chọn ${selected.length} ${lowerLabel}`
                : `Chọn ${lowerLabel}`}
            </span>
            {selected.length > 0 && (
              <button
                type="button"
                onClick={() => updateSelection([])}
                className="cursor-pointer text-xs font-medium text-tlc-pine hover:underline"
              >
                Bỏ chọn
              </button>
            )}
          </div>

          <div className="max-h-[300px] space-y-3 overflow-y-auto pr-0.5">
            {customSelectedValues.length > 0 && (
              <div>
                <p className="mb-1 text-[11px] font-medium text-tlc-muted">
                  Đang lọc khác
                </p>
                <div className="space-y-1">
                  {customSelectedValues.map((item) =>
                    renderCheckboxOption(item, true),
                  )}
                </div>
              </div>
            )}

            {groups.map((group) => (
              <div key={group.id}>
                {group.label && (
                  <p className="mb-1 text-[11px] font-medium text-tlc-muted">
                    {group.label}
                  </p>
                )}
                <div className="space-y-1">
                  {group.options.map((optionValue) =>
                    renderCheckboxOption(
                      optionValue,
                      selectedKeys.has(normalizeKey(optionValue)),
                    ),
                  )}
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

export interface ProjectMultiSelectProps {
  id?: string;
  name?: string;
  ariaLabel?: string;
  value?: readonly string[];
  defaultValue?: readonly string[];
  onChange?: (nextValues: string[]) => void;
  className?: string;
}

export type ProjectTagMultiSelectProps = ProjectMultiSelectProps;

const AREA_FILTER_GROUPS: readonly FilterMultiSelectGroup[] =
  HANOI_AREA_GROUPS.map((group) => ({
    id: group.id,
    label: group.label,
    options: group.areas.map((area) => area.label),
  }));

const TAG_FILTER_GROUPS: readonly FilterMultiSelectGroup[] =
  PROJECT_LIFESTYLE_TAG_GROUPS.map((group) => ({
    id: group.id,
    label: group.label,
    options: group.tags,
  }));

const normalizeAreaList = (values: readonly string[]) =>
  normalizeQueryAreaList({ areas: values });

const normalizeTagList = (values: readonly string[]) =>
  normalizeQueryTagList({ tags: values });

/** Multi-select popover for Hanoi-wide areas (`OR` logic). */
export function ProjectAreaMultiSelect({
  id,
  name = "area",
  ariaLabel = "Lọc theo khu vực",
  value,
  defaultValue,
  onChange,
  className,
}: ProjectMultiSelectProps) {
  return (
    <FilterMultiSelect
      id={id}
      name={name}
      label="Khu vực"
      ariaLabel={ariaLabel}
      placeholder="Mọi khu vực"
      groups={AREA_FILTER_GROUPS}
      selectedValues={value}
      defaultSelectedValues={defaultValue}
      onChange={onChange}
      normalizeKey={normalizeProjectAreaKey}
      normalizeValues={normalizeAreaList}
      className={className}
    />
  );
}

/** Grouped multi-select popover for lifestyle tags with native form hidden inputs. */
export function ProjectTagMultiSelect({
  id,
  name = "tag",
  ariaLabel = "Lọc theo nhu cầu",
  value,
  defaultValue,
  onChange,
  className,
}: ProjectTagMultiSelectProps) {
  return (
    <FilterMultiSelect
      id={id}
      name={name}
      label="Nhu cầu"
      ariaLabel={ariaLabel}
      placeholder="Mọi nhu cầu"
      groups={TAG_FILTER_GROUPS}
      selectedValues={value}
      defaultSelectedValues={defaultValue}
      onChange={onChange}
      normalizeKey={normalizeProjectTagKey}
      normalizeValues={normalizeTagList}
      className={className}
    />
  );
}

interface ProjectFilterHiddenFieldsProps {
  area?: string;
  areas?: readonly string[];
  tag?: string;
  tags?: readonly string[];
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
  area,
  areas,
  tag,
  tags,
  featured,
  view,
  search,
  productType,
  budget,
  minLegalMilestones,
  salesStatus,
}: ProjectFilterHiddenFieldsProps) {
  const effectiveAreas =
    areas !== undefined
      ? normalizeQueryAreaList({ areas })
      : normalizeQueryAreaList({ area });
  const effectiveTags =
    tags !== undefined
      ? normalizeQueryTagList({ tags })
      : normalizeQueryTagList({ tag });

  return (
    <>
      {effectiveAreas.map((item) => (
        <input key={`area-${item}`} type="hidden" name="area" value={item} />
      ))}
      {effectiveTags.map((item) => (
        <input key={`tag-${item}`} type="hidden" name="tag" value={item} />
      ))}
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
