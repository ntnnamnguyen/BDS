"use client";

import Link from "next/link";
import {
  Columns2,
  LayoutGrid,
  Map as MapIcon,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";

import { ProjectCard } from "@/features/projects/components/ProjectCard";
import { ProjectMapLocator } from "@/features/projects/components/ProjectMapLocator";
import {
  syncViewModeToUrl,
  useProjectsMapSync,
  type ProjectsViewMode,
} from "@/features/projects/components/useProjectsMapSync";
import { formatLegalDossierProgressLabel } from "@/features/projects/legal-dossier";
import type { MapBounds } from "@/features/projects/location";
import type { ProjectSummary } from "@/features/projects/schemas";
import { cn } from "@/lib/utils";

export type { ProjectsViewMode };

interface ProjectsExplorerInteractiveProps {
  projects: ProjectSummary[];
  visibleProjects?: ProjectSummary[];
  initialView?: ProjectsViewMode;
  viewMode?: ProjectsViewMode;
  onViewModeChange?: (mode: ProjectsViewMode) => void;
  hoveredProjectId?: string | null;
  onHoverProject?: (projectId: string | null) => void;
  selectedProjectId?: string | null;
  onSelectProject?: (projectId: string | null) => void;
  boundsFilter?: MapBounds | null;
  onApplyBoundsFilter?: (bounds: MapBounds) => void;
  onClearBoundsFilter?: () => void;
  showInlineSplitMap?: boolean;
  activeSearch?: string;
  hasFilters?: boolean;
  clearFiltersHref?: string;
  enableCompare?: boolean;
}

function ViewModeButton({
  active,
  icon: Icon,
  label,
  onClick,
  className,
}: {
  active: boolean;
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  className?: string;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      aria-pressed={active}
      className={cn(
        "inline-flex min-h-10 cursor-pointer items-center justify-center gap-1.5 rounded-[4px] border px-3 py-1.5 text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine lg:min-h-8",
        active
          ? "border-tlc-pine-border bg-tlc-pine-tint font-semibold text-tlc-pine"
          : "border-transparent bg-transparent text-tlc-body hover:text-tlc-ink",
        className,
      )}
    >
      <Icon className="h-3.5 w-3.5" aria-hidden="true" />
      <span>{label}</span>
    </button>
  );
}

export function ProjectsExplorerInteractive({
  projects,
  visibleProjects: controlledVisibleProjects,
  initialView = "split",
  viewMode: controlledViewMode,
  onViewModeChange,
  hoveredProjectId: controlledHoveredProjectId,
  onHoverProject,
  selectedProjectId: controlledSelectedProjectId,
  onSelectProject,
  boundsFilter: controlledBoundsFilter,
  onApplyBoundsFilter,
  onClearBoundsFilter,
  showInlineSplitMap = true,
  activeSearch,
  hasFilters = false,
  clearFiltersHref,
  enableCompare = true,
}: ProjectsExplorerInteractiveProps) {
  const [prevInitialView, setPrevInitialView] =
    useState<ProjectsViewMode>(initialView);
  const [internalViewMode, setInternalViewMode] =
    useState<ProjectsViewMode>(initialView);
  const [internalHoveredProjectId, setInternalHoveredProjectId] = useState<
    string | null
  >(null);
  const [internalSelectedProjectId, setInternalSelectedProjectId] = useState<
    string | null
  >(null);
  const [internalBoundsFilter, setInternalBoundsFilter] =
    useState<MapBounds | null>(null);

  if (initialView !== prevInitialView) {
    setPrevInitialView(initialView);
    setInternalViewMode(initialView);
  }

  const viewMode = controlledViewMode ?? internalViewMode;
  const hoveredProjectId =
    controlledHoveredProjectId !== undefined
      ? controlledHoveredProjectId
      : internalHoveredProjectId;
  const selectedProjectId =
    controlledSelectedProjectId !== undefined
      ? controlledSelectedProjectId
      : internalSelectedProjectId;
  const boundsFilter =
    controlledBoundsFilter !== undefined
      ? controlledBoundsFilter
      : internalBoundsFilter;

  const setHoveredProjectId = (id: string | null) => {
    if (controlledHoveredProjectId === undefined) {
      setInternalHoveredProjectId(id);
    }
    onHoverProject?.(id);
  };

  const applyBoundsFilter = (bounds: MapBounds) => {
    if (controlledBoundsFilter === undefined) {
      setInternalBoundsFilter(bounds);
    }
    onApplyBoundsFilter?.(bounds);
  };

  const clearBoundsFilter = () => {
    if (controlledBoundsFilter === undefined) {
      setInternalBoundsFilter(null);
    }
    onClearBoundsFilter?.();
  };

  const handleChangeViewMode = (nextMode: ProjectsViewMode) => {
    if (controlledViewMode === undefined) {
      setInternalViewMode(nextMode);
    }
    onViewModeChange?.(nextMode);
    syncViewModeToUrl(nextMode);
  };

  const { areaFocusViewport, visibleProjects: computedVisibleProjects } =
    useProjectsMapSync({
      projects,
      activeSearch,
      boundsFilter,
    });
  const visibleProjects = controlledVisibleProjects ?? computedVisibleProjects;

  const handleSelectFromMap = (projectId: string | null) => {
    if (controlledSelectedProjectId === undefined) {
      setInternalSelectedProjectId(projectId);
    }
    onSelectProject?.(projectId);
  };

  const resolvedClearFiltersHref =
    clearFiltersHref ??
    (viewMode !== "split" ? `/projects?view=${viewMode}` : "/projects");

  return (
    <div
      className={cn(
        viewMode === "map"
          ? "space-y-2.5 lg:space-y-6"
          : "space-y-3 sm:space-y-6",
      )}
    >
      <h2 className="sr-only">Kết quả danh mục dự án chung cư Hà Nội</h2>
      <div
        className={cn(
          "flex flex-col lg:flex-row lg:items-center lg:justify-between",
          viewMode === "map" ? "gap-2 lg:gap-3" : "gap-3",
        )}
      >
        <div
          className={cn(
            "flex flex-wrap items-center gap-2 text-xs text-tlc-muted",
            !boundsFilter && (hasFilters ? "hidden md:flex" : "hidden lg:flex"),
            viewMode === "map" && boundsFilter && "justify-between lg:justify-start",
          )}
        >
          <p>
            <strong className="font-semibold tabular-nums text-tlc-ink">
              {visibleProjects.length}
            </strong>{" "}
            {boundsFilter
              ? "hồ sơ trong vùng bản đồ"
              : hasFilters
                ? "hồ sơ phù hợp"
                : "hồ sơ đã kiểm chứng"}
          </p>
          {boundsFilter && (
            <button
              type="button"
              onClick={clearBoundsFilter}
              className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] border border-tlc-bronze-border bg-tlc-bronze-tint px-2 py-0.5 text-xs font-medium text-tlc-bronze hover:border-tlc-bronze"
            >
              <RotateCcw className="h-3 w-3" aria-hidden="true" />
              Bỏ giới hạn vùng
            </button>
          )}
        </div>

        {/* Mobile Switcher: Danh sách / Bản đồ */}
        <div
          role="group"
          aria-label="Chế độ xem danh mục trên thiết bị di động"
          className="grid w-full grid-cols-2 rounded-[4px] border border-tlc-border bg-tlc-surface p-0.5 lg:hidden"
        >
          <ViewModeButton
            active={viewMode !== "map"}
            icon={LayoutGrid}
            label="Danh sách"
            onClick={() => handleChangeViewMode("list")}
            className="w-full"
          />
          <ViewModeButton
            active={viewMode === "map"}
            icon={MapIcon}
            label={`Bản đồ (${visibleProjects.length})`}
            onClick={() => handleChangeViewMode("map")}
            className="w-full"
          />
        </div>

        {/* Desktop Switcher: Chia đôi / Danh sách / Bản đồ */}
        <div
          role="group"
          aria-label="Chế độ hiển thị bản đồ và danh sách"
          className="hidden rounded-[4px] border border-tlc-border bg-tlc-surface p-0.5 lg:inline-flex"
        >
          <ViewModeButton
            active={viewMode === "split"}
            icon={Columns2}
            label="Chia đôi"
            onClick={() => handleChangeViewMode("split")}
          />
          <ViewModeButton
            active={viewMode === "list"}
            icon={LayoutGrid}
            label="Danh sách"
            onClick={() => handleChangeViewMode("list")}
          />
          <ViewModeButton
            active={viewMode === "map"}
            icon={MapIcon}
            label="Bản đồ"
            onClick={() => handleChangeViewMode("map")}
          />
        </div>
      </div>

      {viewMode === "map" ? (
        <ProjectMapLocator
          projects={projects}
          visibleProjectCount={visibleProjects.length}
          mode="full"
          hoveredProjectId={hoveredProjectId}
          selectedProjectId={selectedProjectId}
          onHoverProject={setHoveredProjectId}
          onSelectProject={handleSelectFromMap}
          focusViewport={areaFocusViewport}
          activeBoundsFilter={boundsFilter}
          onApplyBoundsFilter={applyBoundsFilter}
          onClearBoundsFilter={clearBoundsFilter}
          hasActiveFilters={hasFilters}
          clearFiltersHref={resolvedClearFiltersHref}
          onClearAllFilters={clearBoundsFilter}
        />
      ) : (
        <div
          className={cn(
            showInlineSplitMap &&
              viewMode === "split" &&
              "grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start",
          )}
        >
          <div
            className={cn(
              "min-w-0",
              showInlineSplitMap && viewMode === "split" && "lg:col-span-7",
            )}
          >
            {visibleProjects.length > 0 ? (
              <div
                className={cn(
                  "grid grid-cols-1 gap-x-6 gap-y-4 sm:gap-y-7 md:grid-cols-2",
                  showInlineSplitMap && viewMode === "split"
                    ? "lg:gap-x-5"
                    : "lg:grid-cols-3 lg:gap-x-7",
                )}
              >
                {visibleProjects.map((project, index) => (
                  <ProjectCard
                    key={project.id}
                    projectId={project.id}
                    priority={index < 2}
                    title={project.name}
                    location={project.location || "Hà Nội"}
                    price={project.priceRange || "Đang cập nhật giá thực tế"}
                    image={project.thumbnailUrl || "/images/project-fallback.svg"}
                    images={project.previewImages}
                    tags={project.tags}
                    slug={project.slug}
                    productType={project.productType}
                    photoTakenAt={project.photoTakenAt}
                    salesStatus={project.salesStatus}
                    handoverTime={project.handoverTime}
                    legalSummaryLabel={formatLegalDossierProgressLabel(
                      project.legalDossier,
                    )}
                    legalDossier={project.legalDossier}
                    notSuitableFor={
                      project.analysis?.notSuitableFor[0] ??
                      project.analysis?.cons[0] ??
                      null
                    }
                    enableCompare={enableCompare}
                    isHighlighted={
                      hoveredProjectId === project.id ||
                      selectedProjectId === project.id
                    }
                    onHoverChange={(hovered) =>
                      setHoveredProjectId(hovered ? project.id : null)
                    }
                  />
                ))}
              </div>
            ) : (
              <div className="my-6 space-y-4 rounded-[4px] border border-tlc-border bg-tlc-surface px-6 py-16 text-center">
                <p className="font-heading text-xl font-medium text-tlc-ink">
                  {boundsFilter
                    ? "Không có dự án nào nằm trong vùng bản đồ vừa chọn."
                    : "Chưa có dự án phù hợp với tổ hợp tiêu chí đang chọn."}
                </p>
                <p className="mx-auto max-w-md text-sm text-tlc-muted">
                  {boundsFilter
                    ? "Hãy thu nhỏ bản đồ hoặc xóa giới hạn vùng để xem lại danh sách đầy đủ."
                    : "Hãy nới rộng tầm tài chính hoặc bỏ bớt điều kiện số mốc pháp lý để xem thêm hồ sơ dự án."}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {boundsFilter && (
                    <button
                      type="button"
                      onClick={clearBoundsFilter}
                      className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[4px] bg-tlc-pine px-4 text-xs font-medium text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
                    >
                      Xóa giới hạn vùng bản đồ
                    </button>
                  )}
                  {hasFilters && (
                    <Link
                      href={resolvedClearFiltersHref}
                      className="inline-flex h-10 items-center justify-center rounded-[4px] border border-tlc-border bg-tlc-elevated px-4 text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-surface"
                    >
                      Quay lại danh sách đầy đủ
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>

          {showInlineSplitMap && viewMode === "split" && (
            <div className="hidden lg:sticky lg:top-24 lg:col-span-5 lg:block">
              <ProjectMapLocator
                projects={projects}
                visibleProjectCount={visibleProjects.length}
                mode="split"
                hoveredProjectId={hoveredProjectId}
                selectedProjectId={selectedProjectId}
                onHoverProject={setHoveredProjectId}
                onSelectProject={handleSelectFromMap}
                focusViewport={areaFocusViewport}
                activeBoundsFilter={boundsFilter}
                onApplyBoundsFilter={applyBoundsFilter}
                onClearBoundsFilter={clearBoundsFilter}
                hasActiveFilters={hasFilters}
                clearFiltersHref={resolvedClearFiltersHref}
                onClearAllFilters={clearBoundsFilter}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
