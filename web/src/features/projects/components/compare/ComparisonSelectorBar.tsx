"use client";

import { Plus, X } from "lucide-react";

import {
  MAX_COMPARE_PROJECTS,
  type ProjectComparisonItem,
} from "@/features/projects/compare";
import type { AvailableCompareOption } from "@/features/projects/components/compare/ComparisonTablePrimitives";

interface ComparisonSelectorBarProps {
  items: readonly ProjectComparisonItem[];
  remainingOptions: readonly AvailableCompareOption[];
  pickerSlug: string;
  onPickerSlugChange: (slug: string) => void;
  onAddSlug: (slug: string) => void;
  onRemoveSlug: (slug: string) => void;
}

/** Manages the active comparison project chips and quick-add picker. */
export function ComparisonSelectorBar({
  items,
  remainingOptions,
  pickerSlug,
  onPickerSlugChange,
  onAddSlug,
  onRemoveSlug,
}: ComparisonSelectorBarProps) {
  return (
    <>
      <section
        aria-label="Quản lý danh sách dự án so sánh"
        className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[10px] border border-tlc-border bg-tlc-surface p-4 sm:p-5"
      >
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-bold uppercase tracking-[0.05em] text-tlc-muted">
            Đang đối chiếu ({items.length}/{MAX_COMPARE_PROJECTS}):
          </span>
          {items.map((item) => (
            <span
              key={item.slug}
              className="inline-flex items-center gap-2 rounded-[6px] border border-tlc-border bg-tlc-elevated px-3 py-1.5 text-xs font-semibold text-tlc-ink"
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
            <select
              aria-label="Chọn dự án thêm vào bảng so sánh"
              value={pickerSlug}
              onChange={(event) => onPickerSlugChange(event.target.value)}
              className="min-h-10 min-w-0 max-w-full flex-1 rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 py-2 text-xs font-medium leading-5 text-tlc-ink focus:border-tlc-pine focus:outline-none sm:w-64 sm:flex-initial"
            >
              <option value="">+ Chọn dự án để thêm...</option>
              {remainingOptions.map((option) => (
                <option key={option.slug} value={option.slug}>
                  {option.name}
                  {option.location ? ` (${option.location})` : ""}
                </option>
              ))}
            </select>
            <button
              type="button"
              disabled={!pickerSlug}
              onClick={() => onAddSlug(pickerSlug)}
              className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-[6px] bg-tlc-pine px-4 text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover disabled:opacity-40"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Thêm
            </button>
          </div>
        )}
      </section>

      {items.length < 2 && (
        <section className="mt-8 space-y-5 rounded-[10px] border border-tlc-border bg-tlc-surface p-8 text-center sm:p-10">
          <h2 className="font-heading text-2xl font-semibold text-tlc-ink">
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
          <div className="flex flex-wrap justify-center gap-2.5 pt-2">
            {remainingOptions.slice(0, 5).map((option) => (
              <button
                key={option.slug}
                type="button"
                onClick={() => onAddSlug(option.slug)}
                className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[6px] border border-tlc-border bg-tlc-elevated px-4 text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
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
