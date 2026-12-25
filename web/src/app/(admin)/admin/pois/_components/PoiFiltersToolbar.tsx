"use client";

import { Plus, Search, X } from "lucide-react";

import {
  adminPrimaryButtonClass,
  adminSubtleInputClass,
} from "@/components/admin/form-styles";

export interface PoiCategoryCount {
  category: string;
  count: number;
}

export interface PoiFiltersToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  totalCount: number;
  categoriesWithCounts: PoiCategoryCount[];
  canWrite: boolean;
  onCreateClick: () => void;
}

export function PoiFiltersToolbar({
  search,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  totalCount,
  categoriesWithCounts,
  canWrite,
  onCreateClick,
}: PoiFiltersToolbarProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="relative flex-1 max-w-md">
          <Search
            size={16}
            aria-hidden="true"
            className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            type="search"
            value={search}
            onChange={(event) => onSearchChange(event.target.value)}
            placeholder="Tìm tên địa điểm, địa chỉ, ghi chú..."
            className={`${adminSubtleInputClass} pl-10 pr-9`}
          />
          {search && (
            <button
              type="button"
              aria-label="Xóa từ khóa tìm kiếm"
              onClick={() => onSearchChange("")}
              className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
            >
              <X size={14} aria-hidden="true" />
            </button>
          )}
        </div>

        {canWrite && (
          <button
            type="button"
            onClick={onCreateClick}
            className={adminPrimaryButtonClass}
          >
            <Plus size={16} aria-hidden="true" />
            Thêm địa điểm POI
          </button>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={() => onCategoryChange("ALL")}
          className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
            selectedCategory === "ALL"
              ? "bg-[#1F3A32] text-white"
              : "bg-slate-100 text-slate-600 hover:bg-slate-200"
          }`}
        >
          Tất cả
          <span className="font-mono tabular-nums opacity-80">
            {totalCount}
          </span>
        </button>
        {categoriesWithCounts.map(({ category, count }) => {
          const active = selectedCategory === category;
          return (
            <button
              key={category}
              type="button"
              onClick={() => onCategoryChange(category)}
              className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                active
                  ? "bg-[#1F3A32] text-white"
                  : "bg-slate-100 text-slate-600 hover:bg-slate-200"
              }`}
            >
              {category}
              <span className="font-mono tabular-nums opacity-80">{count}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
