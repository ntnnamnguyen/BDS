"use client";

import {
  Download,
  FileUp,
  Globe2,
  Map as MapIcon,
  Plus,
  Search,
  Table2,
  X,
} from "lucide-react";

import {
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
  adminSubtleInputClass,
} from "@/components/admin/form-styles";
import { PoiStatusDot } from "@/features/pois/components/PoiStatusDot";
import {
  POI_OPERATIONAL_STATUSES,
  POI_STATUS_META,
  resolvePoiCategoryColor,
  type PoiOperationalStatus,
} from "@/features/pois/visuals";

export interface PoiCategoryCount {
  category: string;
  count: number;
}

export type PoiManagerViewMode = "table" | "map";

export interface PoiFiltersToolbarProps {
  search: string;
  onSearchChange: (value: string) => void;
  selectedCategory: string;
  onCategoryChange: (category: string) => void;
  selectedStatus: "ALL" | PoiOperationalStatus;
  onStatusChange: (status: "ALL" | PoiOperationalStatus) => void;
  statusCounts: Record<PoiOperationalStatus, number>;
  onlyRegional: boolean;
  onOnlyRegionalChange: (next: boolean) => void;
  regionalCount: number;
  viewMode: PoiManagerViewMode;
  onViewModeChange: (mode: PoiManagerViewMode) => void;
  totalCount: number;
  categoriesWithCounts: PoiCategoryCount[];
  canWrite: boolean;
  canBulkImport: boolean;
  onCreateClick: () => void;
  onExportJsonClick: () => void;
  onImportJsonClick: () => void;
}

export function PoiFiltersToolbar({
  search,
  onSearchChange,
  selectedCategory,
  onCategoryChange,
  selectedStatus,
  onStatusChange,
  statusCounts,
  onlyRegional,
  onOnlyRegionalChange,
  regionalCount,
  viewMode,
  onViewModeChange,
  totalCount,
  categoriesWithCounts,
  canWrite,
  canBulkImport,
  onCreateClick,
  onExportJsonClick,
  onImportJsonClick,
}: PoiFiltersToolbarProps) {
  return (
    <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-3.5">
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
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
            placeholder="Tìm tên địa điểm, slug, địa chỉ, ghi chú..."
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

        <div className="flex flex-wrap items-center gap-2">
          <div className="inline-flex rounded-lg border border-slate-200 bg-slate-50 p-0.5">
            <button
              type="button"
              onClick={() => onViewModeChange("table")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === "table"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <Table2 size={14} aria-hidden="true" />
              Bảng
            </button>
            <button
              type="button"
              onClick={() => onViewModeChange("map")}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                viewMode === "map"
                  ? "bg-white text-slate-900 shadow-xs"
                  : "text-slate-600 hover:text-slate-900"
              }`}
            >
              <MapIcon size={14} aria-hidden="true" />
              Bản đồ tổng quan
            </button>
          </div>

          <button
            type="button"
            onClick={onExportJsonClick}
            className={adminSecondaryButtonClass}
          >
            <Download size={15} aria-hidden="true" />
            Xuất JSON
          </button>

          {canBulkImport && (
            <button
              type="button"
              onClick={onImportJsonClick}
              className={adminSecondaryButtonClass}
            >
              <FileUp size={15} aria-hidden="true" />
              Nhập JSON
            </button>
          )}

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
      </div>

      {/* Hàng lọc theo 6 phân loại + màu đại diện */}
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
          const color = resolvePoiCategoryColor(category, active);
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
              <span
                aria-hidden="true"
                className="h-2 w-2 rounded-full shrink-0"
                style={{ backgroundColor: color }}
              />
              {category}
              <span className="font-mono tabular-nums opacity-80">{count}</span>
            </button>
          );
        })}
      </div>

      {/* Hàng lọc theo 3 mốc trạng thái (● ◎ ○) + Regional */}
      <div className="flex flex-wrap items-center gap-2 border-t border-slate-100 pt-2.5">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 mr-1">
          Trạng thái:
        </span>
        <button
          type="button"
          onClick={() => onStatusChange("ALL")}
          className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
            selectedStatus === "ALL"
              ? "border-[#1F3A32] bg-[#EDF3F0] text-[#1F3A32]"
              : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
          }`}
        >
          Mọi trạng thái
        </button>

        {POI_OPERATIONAL_STATUSES.map((statusKey) => {
          const active = selectedStatus === statusKey;
          const meta = POI_STATUS_META[statusKey];
          return (
            <button
              key={statusKey}
              type="button"
              onClick={() => onStatusChange(statusKey)}
              className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-medium transition-colors cursor-pointer ${
                active
                  ? "border-[#1F3A32] bg-[#EDF3F0] text-[#1F3A32] font-semibold"
                  : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
              }`}
            >
              <PoiStatusDot
                status={statusKey}
                color="#1F3A32"
                size={11}
              />
              {meta.label}
              <span className="font-mono tabular-nums opacity-75">
                {statusCounts[statusKey]}
              </span>
            </button>
          );
        })}

        <button
          type="button"
          onClick={() => onOnlyRegionalChange(!onlyRegional)}
          className={`ml-auto inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold transition-colors cursor-pointer ${
            onlyRegional
              ? "border-amber-400 bg-amber-100 text-amber-900"
              : "border-amber-200 bg-amber-50/60 text-amber-800 hover:bg-amber-100/70"
          }`}
        >
          <Globe2 size={12} aria-hidden="true" />
          Tiện ích vùng
          <span className="font-mono tabular-nums opacity-80">
            {regionalCount}
          </span>
        </button>
      </div>
    </div>
  );
}
