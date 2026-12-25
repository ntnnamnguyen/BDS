"use client";

import { ChevronDown, Plus, Scale, X } from "lucide-react";

import {
  MAX_COMPARE_PROJECTS,
  type ProjectComparisonItem,
  type SuggestedComparisonPair,
} from "@/features/projects/compare";
import type { AvailableCompareOption } from "@/features/projects/components/compare/ComparisonTablePrimitives";
import { CATALOG_DISPLAY_LIMITS } from "@/features/projects/display-limits";
import { cn } from "@/lib/utils";

interface ComparisonSelectorBarProps {
  items: readonly ProjectComparisonItem[];
  remainingOptions: readonly AvailableCompareOption[];
  suggestedPairs?: readonly SuggestedComparisonPair[];
  pickerSlug: string;
  embedded?: boolean;
  onPickerSlugChange: (slug: string) => void;
  onAddSlug: (slug: string) => void;
  onRemoveSlug: (slug: string) => void;
  onSelectSlugs?: (slugs: string[]) => void;
}

/** Manages the active comparison project chips and quick-add picker. */
export function ComparisonSelectorBar({
  items,
  remainingOptions,
  suggestedPairs = [],
  pickerSlug,
  embedded = false,
  onPickerSlugChange,
  onAddSlug,
  onRemoveSlug,
  onSelectSlugs,
}: ComparisonSelectorBarProps) {
  return (
    <>
      <section
        aria-label="Quản lý danh sách dự án so sánh"
        className={cn(
          "flex flex-wrap items-center justify-between",
          embedded
            ? "gap-2.5 px-3.5 py-2.5 sm:px-4"
            : "mt-6 gap-4 rounded-[4px] border border-tlc-border bg-tlc-surface p-4 sm:p-5",
        )}
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="font-sans text-xs font-medium text-tlc-muted">
            Đang đối chiếu ({items.length}/{MAX_COMPARE_PROJECTS}):
          </span>
          {items.map((item) => (
            <span
              key={item.slug}
              className={cn(
                "inline-flex items-center rounded-[4px] border border-tlc-border bg-tlc-elevated text-xs font-medium text-tlc-ink",
                embedded ? "gap-1.5 px-2.5 py-1" : "gap-2 px-3 py-1.5",
              )}
            >
              {item.name}
              <button
                type="button"
                onClick={() => onRemoveSlug(item.slug)}
                aria-label={`Bỏ ${item.name}`}
                className="cursor-pointer text-tlc-muted transition-colors hover:text-tlc-risk"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          ))}
          {items.length === 0 && (
            <span className="text-xs text-tlc-muted">
              {remainingOptions.length >= 2
                ? "Chưa chọn dự án nào. Chọn ít nhất 2 dự án bên cạnh để bắt đầu."
                : "Hiện chưa có đủ dự án đã xuất bản trong danh mục để đối chiếu."}
            </span>
          )}
        </div>

        {items.length < MAX_COMPARE_PROJECTS && remainingOptions.length > 0 && (
          <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap">
            <div className="relative min-w-0 flex-1 sm:w-64 sm:flex-initial">
              <select
                aria-label="Chọn dự án thêm vào bảng so sánh"
                value={pickerSlug}
                onChange={(event) => onPickerSlugChange(event.target.value)}
                className={cn(
                  "w-full min-w-0 max-w-full appearance-none rounded-[4px] border border-tlc-border bg-tlc-canvas text-xs font-medium text-tlc-ink focus:border-tlc-pine focus:outline-none",
                  embedded
                    ? "h-8 min-h-8 py-1.5 pl-2.5 pr-8 leading-4"
                    : "min-h-10 py-2 pl-3 pr-9 leading-5",
                )}
              >
                <option value="">+ Chọn dự án để thêm...</option>
                {remainingOptions.map((option) => (
                  <option key={option.slug} value={option.slug}>
                    {option.name}
                    {option.location ? ` (${option.location})` : ""}
                  </option>
                ))}
              </select>
              <ChevronDown
                className={cn(
                  "pointer-events-none absolute top-1/2 -translate-y-1/2 text-tlc-muted",
                  embedded ? "right-2 h-3.5 w-3.5" : "right-2.5 h-4 w-4",
                )}
                aria-hidden="true"
              />
            </div>
            <button
              type="button"
              disabled={!pickerSlug}
              onClick={() => onAddSlug(pickerSlug)}
              className={cn(
                "inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-[4px] bg-tlc-pine text-xs font-medium text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover disabled:opacity-40",
                embedded ? "h-8 px-3" : "h-10 px-4",
              )}
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Thêm
            </button>
          </div>
        )}
      </section>

      {items.length < 2 && (
        <section className="mt-8 space-y-5 rounded-[4px] border border-tlc-border bg-tlc-surface p-8 text-center sm:p-10">
          <h2 className="font-heading text-2xl font-medium text-tlc-ink">
            {remainingOptions.length === 0 && items.length === 0
              ? "Chưa có dữ liệu dự án đã xuất bản để so sánh"
              : items.length === 0
                ? "Chọn từ 2 đến 3 dự án để đối chiếu song song"
                : `Đã chọn "${items[0]?.name}". Hãy thêm ít nhất 1 dự án nữa để bắt đầu so sánh.`}
          </h2>
          <p className="mx-auto max-w-xl text-sm text-tlc-body">
            {remainingOptions.length > 0
              ? 'Anh/chị có thể bấm nhanh một dự án gợi ý bên dưới hoặc quay lại danh mục và nhấn "+ So sánh".'
              : "Vui lòng quay lại danh mục dự án hoặc xuất bản thêm dự án trong Admin."}
          </p>
          {items.length === 0 &&
            suggestedPairs.length > 0 &&
            onSelectSlugs && (
              <div className="mx-auto max-w-4xl space-y-2.5 pt-2">
                <p className="text-xs font-semibold text-tlc-pine">
                  Cặp đối chiếu gợi ý
                </p>
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-3">
                  {suggestedPairs.map((pair) => (
                    <button
                      key={pair.slugs.join("::")}
                      type="button"
                      onClick={() => onSelectSlugs([...pair.slugs])}
                      className="flex cursor-pointer flex-col items-start gap-1 rounded-[4px] border border-tlc-border bg-tlc-elevated px-3.5 py-3 text-left transition-colors hover:border-tlc-pine"
                    >
                      <span className="flex w-full items-center gap-1.5 text-xs font-semibold text-tlc-ink">
                        <Scale
                          className="h-3.5 w-3.5 shrink-0 text-tlc-pine"
                          aria-hidden="true"
                        />
                        <span className="min-w-0 truncate">
                          {pair.names[0]} vs {pair.names[1]}
                        </span>
                      </span>
                      {pair.reason && (
                        <span className="text-[11px] text-tlc-muted">
                          {pair.reason}
                        </span>
                      )}
                    </button>
                  ))}
                </div>
              </div>
            )}

          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            {remainingOptions
              .slice(0, CATALOG_DISPLAY_LIMITS.compareEmptyQuickAdd)
              .map((option) => (
              <button
                key={option.slug}
                type="button"
                onClick={() => onAddSlug(option.slug)}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-elevated px-4 text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
              >
                <Plus className="h-3.5 w-3.5 text-tlc-pine" aria-hidden="true" />
                {option.name}
              </button>
            ))}
          </div>
        </section>
      )}
    </>
  );
}
