"use client";

import Link from "next/link";
import {
  ArrowRight,
  Compass,
  Expand,
  Layers,
  LoaderCircle,
  MapPin,
  Minus,
  Plus,
  RotateCcw,
  Search,
  X,
} from "lucide-react";

import type {
  MappableProject,
  MapStatus,
  MapStyleMode,
} from "@/features/projects/components/map/map-markers";
import type { MapBounds } from "@/features/projects/location";
import { cn } from "@/lib/utils";

interface ClearFiltersActionProps {
  clearFiltersHref?: string;
  onClearAllFilters?: () => void;
  label: string;
  className: string;
  icon?: "x" | "reset";
}

function ClearFiltersAction({
  clearFiltersHref,
  onClearAllFilters,
  label,
  className,
  icon = "x",
}: ClearFiltersActionProps) {
  const Icon = icon === "reset" ? RotateCcw : X;

  if (clearFiltersHref) {
    return (
      <Link href={clearFiltersHref} onClick={onClearAllFilters} className={className}>
        <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </Link>
    );
  }

  if (onClearAllFilters) {
    return (
      <button type="button" onClick={onClearAllFilters} className={className}>
        <Icon className="h-3 w-3 shrink-0" aria-hidden="true" />
        <span>{label}</span>
      </button>
    );
  }

  return null;
}

interface MapToolbarProps {
  projectCount: number;
  mapStatus: MapStatus;
  styleMode: MapStyleMode;
  onToggleStyle: () => void;
  onFitAll: () => void;
  onZoomIn: () => void;
  onZoomOut: () => void;
  expandMapHref?: string;
  hideExpandButton?: boolean;
  hideCountBadge?: boolean;
  hideMobileZoom?: boolean;
  showSearchInBounds: boolean;
  onSearchInBounds?: () => void;
  hasActiveBounds: boolean;
  onClearBounds?: () => void;
  hasActiveFilters?: boolean;
  clearFiltersHref?: string;
  onClearAllFilters?: () => void;
}

export function MapControlsAndLegend({
  projectCount,
  mapStatus,
  styleMode,
  onToggleStyle,
  onFitAll,
  onZoomIn,
  onZoomOut,
  expandMapHref,
  hideExpandButton = false,
  hideCountBadge = false,
  hideMobileZoom = false,
  showSearchInBounds,
  onSearchInBounds,
  hasActiveBounds,
  onClearBounds,
  hasActiveFilters = false,
  clearFiltersHref,
  onClearAllFilters,
}: MapToolbarProps) {
  if (mapStatus !== "ready") {
    return null;
  }

  const showExpandButton = Boolean(expandMapHref) && !hideExpandButton;
  const canClearFilters =
    hasActiveFilters && Boolean(clearFiltersHref || onClearAllFilters);
  const hasTopLeftBar = !hideCountBadge || canClearFilters;

  return (
    <>
      {hasTopLeftBar && (
        <div
          className={cn(
            "pointer-events-none absolute top-3 left-3 z-10 flex flex-wrap items-center gap-1.5 sm:max-w-[calc(100%-15rem)]",
            showExpandButton
              ? "max-w-[calc(100%-8.5rem)]"
              : "max-w-[calc(100%-6.5rem)]",
          )}
        >
          {!hideCountBadge && (
            <div className="pointer-events-auto inline-flex max-w-full items-center gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-elevated/95 px-2.5 py-1.5 text-xs font-medium text-tlc-ink shadow-sm backdrop-blur-sm sm:px-3">
              <MapPin
                className="h-3.5 w-3.5 shrink-0 text-tlc-pine"
                aria-hidden="true"
              />
              <span className="truncate tabular-nums">
                {projectCount} dự án
                <span className="hidden sm:inline"> trên bản đồ</span>
              </span>
            </div>
          )}

          {canClearFilters && (
            <ClearFiltersAction
              clearFiltersHref={clearFiltersHref}
              onClearAllFilters={onClearAllFilters}
              label="Bỏ lọc"
              className="pointer-events-auto inline-flex shrink-0 cursor-pointer items-center gap-1 rounded-[4px] border border-tlc-bronze-border bg-tlc-elevated/95 px-2.5 py-1.5 text-xs font-medium text-tlc-bronze shadow-sm backdrop-blur-sm transition-colors hover:border-tlc-bronze hover:bg-tlc-bronze-tint"
            />
          )}
        </div>
      )}

      {((showSearchInBounds && onSearchInBounds) ||
        (hasActiveBounds && onClearBounds)) && (
        <div
          className={cn(
            "pointer-events-none absolute left-3 right-13 z-10 flex flex-nowrap items-center gap-1 overflow-x-auto sm:right-16 sm:flex-wrap sm:gap-1.5 sm:overflow-visible",
            hasTopLeftBar ? "top-12 sm:top-13" : "top-3",
          )}
        >
          {showSearchInBounds && onSearchInBounds && (
            <button
              type="button"
              onClick={onSearchInBounds}
              className="pointer-events-auto inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-[4px] border border-tlc-pine-border bg-tlc-pine-tint/95 px-2.5 py-1 text-[12px] font-medium text-tlc-pine shadow-sm backdrop-blur-sm transition-colors hover:border-tlc-pine hover:bg-tlc-pine hover:text-tlc-pine-on focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine sm:gap-1.5 sm:px-3 sm:py-1.5 sm:text-xs"
            >
              <Search className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Tìm trong vùng này</span>
            </button>
          )}

          {hasActiveBounds && onClearBounds && (
            <button
              type="button"
              onClick={onClearBounds}
              className="pointer-events-auto inline-flex shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-[4px] border border-tlc-bronze-border bg-tlc-bronze-tint px-2 py-1 text-[12px] font-medium text-tlc-bronze shadow-sm transition-colors hover:border-tlc-bronze sm:px-2.5 sm:py-1.5 sm:text-xs"
            >
              <X className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Xóa vùng lọc</span>
            </button>
          )}
        </div>
      )}

      <div className="absolute top-3 right-3 z-10 flex flex-col items-end gap-2">
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={onToggleStyle}
            aria-pressed={styleMode === "satellite"}
            title="Chuyển nền bản đồ tiêu chuẩn / vệ tinh"
            className={cn(
              "inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[4px] border px-2.5 text-xs font-medium shadow-sm backdrop-blur-sm transition-colors",
              styleMode === "satellite"
                ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                : "border-tlc-border bg-tlc-elevated/95 text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine",
            )}
          >
            <Layers className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">
              {styleMode === "satellite" ? "Vệ tinh" : "Bản đồ"}
            </span>
          </button>

          <button
            type="button"
            onClick={onFitAll}
            title="Thu gọn xem toàn bộ dự án"
            aria-label="Thu gọn xem toàn bộ dự án"
            className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-[4px] border border-tlc-border bg-tlc-elevated/95 px-2.5 text-xs font-medium text-tlc-ink shadow-sm backdrop-blur-sm transition-colors hover:border-tlc-pine hover:text-tlc-pine"
          >
            <Compass className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">Toàn khu</span>
          </button>

          {showExpandButton && expandMapHref && (
            <Link
              href={expandMapHref}
              title="Mở bản đồ toàn màn hình ở danh mục dự án"
              className="inline-flex h-8 items-center gap-1 rounded-[4px] border border-tlc-pine-border bg-tlc-elevated/95 px-2.5 text-xs font-medium text-tlc-pine shadow-sm backdrop-blur-sm transition-colors hover:bg-tlc-pine hover:text-tlc-pine-on"
            >
              <Expand className="h-3.5 w-3.5" aria-hidden="true" />
              <span className="hidden md:inline">Mở rộng</span>
            </Link>
          )}
        </div>

        <div
          className={cn(
            "flex-col overflow-hidden rounded-[4px] border border-tlc-border bg-tlc-elevated/95 shadow-sm backdrop-blur-sm",
            hideMobileZoom ? "hidden sm:flex" : "flex",
          )}
        >
          <button
            type="button"
            onClick={onZoomIn}
            aria-label="Phóng to bản đồ"
            className="flex h-8 w-8 cursor-pointer items-center justify-center border-b border-tlc-border text-tlc-ink transition-colors hover:bg-tlc-surface hover:text-tlc-pine"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onZoomOut}
            aria-label="Thu nhỏ bản đồ"
            className="flex h-8 w-8 cursor-pointer items-center justify-center text-tlc-ink transition-colors hover:bg-tlc-surface hover:text-tlc-pine"
          >
            <Minus className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      <div className="pointer-events-none absolute right-3 bottom-8 z-10 hidden items-center gap-3 rounded-[4px] border border-tlc-border bg-tlc-elevated/92 px-2.5 py-1 text-[11px] font-normal text-tlc-body shadow-sm backdrop-blur-sm sm:inline-flex">
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-tlc-pine" />
          Căn hộ
        </span>
        <span className="inline-flex items-center gap-1.5">
          <span className="h-1.5 w-1.5 rounded-full bg-tlc-brand-gold" />
          Thấp tầng
        </span>
      </div>
    </>
  );
}

export function MapStateOverlays({
  mapStatus,
  mappableProjects,
  visibleProjectCount,
  activeBoundsFilter,
  onClearBounds,
  hasActiveFilters = false,
  clearFiltersHref,
  onClearAllFilters,
}: {
  mapStatus: MapStatus;
  mappableProjects: readonly MappableProject[];
  visibleProjectCount?: number;
  activeBoundsFilter?: MapBounds | null;
  onClearBounds?: () => void;
  hasActiveFilters?: boolean;
  clearFiltersHref?: string;
  onClearAllFilters?: () => void;
}) {
  if (mapStatus === "ready" && mappableProjects.length === 0) {
    const canClearFilters =
      hasActiveFilters && Boolean(clearFiltersHref || onClearAllFilters);

    return (
      <div className="absolute inset-0 z-20 flex items-center justify-center bg-tlc-canvas/75 p-6 text-center backdrop-blur-[2px]">
        <div className="max-w-xs space-y-2 rounded-[4px] border border-tlc-border bg-tlc-elevated p-4 shadow-sm">
          <p className="font-heading text-sm font-medium text-tlc-ink">
            Không có dự án khớp tiêu chí trong vùng này
          </p>
          <p className="text-xs text-tlc-muted">
            Thử nới lỏng bộ lọc ngân sách, loại hình hoặc xóa giới hạn vùng bản
            đồ.
          </p>
          {(canClearFilters || (activeBoundsFilter && onClearBounds)) && (
            <div className="flex flex-wrap items-center justify-center gap-2 pt-1">
              {canClearFilters && (
                <ClearFiltersAction
                  clearFiltersHref={clearFiltersHref}
                  onClearAllFilters={onClearAllFilters}
                  label="Xóa tất cả bộ lọc"
                  icon="reset"
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[4px] bg-tlc-pine px-3 text-xs font-medium text-tlc-pine-on hover:bg-tlc-pine-hover"
                />
              )}
              {activeBoundsFilter && onClearBounds && (
                <button
                  type="button"
                  onClick={onClearBounds}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-surface px-3 text-xs font-medium text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine"
                >
                  <RotateCcw className="h-3 w-3" aria-hidden="true" />
                  Khôi phục toàn khu
                </button>
              )}
            </div>
          )}
        </div>
      </div>
    );
  }

  if (
    mapStatus === "ready" &&
    activeBoundsFilter &&
    visibleProjectCount === 0
  ) {
    return (
      <div className="pointer-events-none absolute inset-x-3 bottom-4 z-20 flex justify-center">
        <div className="pointer-events-auto flex flex-wrap items-center justify-center gap-2.5 rounded-[4px] border border-tlc-border bg-tlc-elevated/95 px-3.5 py-2.5 text-center shadow-sm backdrop-blur-sm">
          <p className="text-xs font-normal text-tlc-ink">
            Không có dự án trong vùng đang lọc · Kéo/thu nhỏ bản đồ hoặc:
          </p>
          {onClearBounds && (
            <button
              type="button"
              onClick={onClearBounds}
              className="inline-flex h-7 cursor-pointer items-center gap-1.5 rounded-[4px] bg-tlc-pine px-2.5 text-xs font-medium text-tlc-pine-on hover:bg-tlc-pine-hover"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Khôi phục toàn khu
            </button>
          )}
        </div>
      </div>
    );
  }

  if (mapStatus === "loading") {
    return (
      <div className="absolute inset-0 z-20 flex items-center justify-center bg-tlc-surface/80 backdrop-blur-[2px]">
        <div className="flex items-center gap-2 rounded-[4px] border border-tlc-border bg-tlc-elevated px-4 py-2 text-xs font-medium text-tlc-ink shadow-sm">
          <LoaderCircle
            className="h-4 w-4 animate-spin text-tlc-pine"
            aria-hidden="true"
          />
          <span>Đang tải bản đồ phân bổ dự án...</span>
        </div>
      </div>
    );
  }

  if (mapStatus === "unavailable" || mapStatus === "error") {
    return (
      <div className="absolute inset-0 z-20 flex flex-col justify-between overflow-y-auto bg-tlc-surface p-4 sm:p-5">
        <div className="space-y-1.5">
          <p className="inline-flex items-center gap-1.5 text-xs font-medium text-tlc-pine">
            <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
            Bản đồ phân bổ dự án Hà Nội
          </p>
          <p className="text-xs text-tlc-muted">
            {mapStatus === "error"
              ? "Không thể tải lớp nền Mapbox từ trình duyệt. Bạn vẫn có thể chọn nhanh dự án theo danh sách tọa độ bên dưới:"
              : "Chưa cấu hình NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN hợp lệ (pk.*). Danh sách vị trí dự án:"}
          </p>
        </div>

        <div className="my-3 grid grid-cols-1 gap-2 sm:grid-cols-2">
          {mappableProjects.slice(0, 6).map(({ project, pricePill }) => (
            <Link
              key={project.id}
              href={`/projects/${project.slug}`}
              className="flex items-center justify-between gap-2 rounded-[4px] border border-tlc-border bg-tlc-elevated p-2.5 text-left transition-colors hover:border-tlc-pine"
            >
              <div className="min-w-0">
                <p className="truncate font-heading text-xs font-medium text-tlc-ink">
                  {project.name}
                </p>
                <p className="truncate text-[11px] text-tlc-muted">
                  {project.location || "Hà Nội"}
                </p>
              </div>
              <span className="metric-value shrink-0 rounded-[4px] border border-tlc-border bg-tlc-surface px-2 py-0.5 text-[11px] font-semibold text-tlc-ink">
                {pricePill}
              </span>
            </Link>
          ))}
        </div>

        <div className="text-right">
          <Link
            href="/projects"
            className="inline-flex items-center gap-1 text-xs font-medium text-tlc-pine hover:underline"
          >
            Xem toàn bộ danh mục dự án
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </div>
      </div>
    );
  }

  return null;
}
