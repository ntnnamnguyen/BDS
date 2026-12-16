"use client";

import Link from "next/link";
import {
  Columns2,
  LayoutGrid,
  Map as MapIcon,
  RotateCcw,
  type LucideIcon,
} from "lucide-react";
import { useMemo, useRef, useState } from "react";

import { ProjectCard } from "@/features/projects/components/ProjectCard";
import { buildMappableProjects } from "@/features/projects/components/map/map-markers";
import { ProjectMapLocator } from "@/features/projects/components/ProjectMapLocator";
import { formatLegalDossierProgressLabel } from "@/features/projects/legal-dossier";
import {
  isCoordinateInBounds,
  TAY_HO_AREA_VIEWPORTS,
  type MapBounds,
} from "@/features/projects/location";
import type { ProjectSummary } from "@/features/projects/schemas";
import { cn } from "@/lib/utils";

export type ProjectsViewMode = "split" | "list" | "map";

interface ProjectsExplorerInteractiveProps {
  projects: ProjectSummary[];
  initialView?: ProjectsViewMode;
  activeSearch?: string;
  hasFilters?: boolean;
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
        "inline-flex cursor-pointer items-center justify-center gap-1.5 rounded-[6px] px-3 py-1.5 text-xs font-semibold transition-colors",
        active
          ? "bg-tlc-pine text-tlc-pine-on"
          : "text-tlc-body hover:text-tlc-ink",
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
  initialView = "split",
  activeSearch,
  hasFilters = false,
  enableCompare = true,
}: ProjectsExplorerInteractiveProps) {
  const [viewMode, setViewMode] = useState<ProjectsViewMode>(initialView);
  const [hoveredProjectId, setHoveredProjectId] = useState<string | null>(null);
  const [selectedProjectId, setSelectedProjectId] = useState<string | null>(
    null,
  );
  const [boundsFilter, setBoundsFilter] = useState<MapBounds | null>(null);
  const listSectionRef = useRef<HTMLDivElement>(null);

  const handleChangeViewMode = (nextMode: ProjectsViewMode) => {
    setViewMode(nextMode);
    if (typeof window === "undefined") return;
    const url = new URL(window.location.href);
    if (nextMode === "split") {
      url.searchParams.delete("view");
    } else {
      url.searchParams.set("view", nextMode);
    }
    window.history.replaceState(
      null,
      "",
      `${url.pathname}${url.search}${url.hash}`,
    );
  };

  const areaFocusViewport = useMemo(() => {
    if (!activeSearch) return null;
    const matchEntry = Object.entries(TAY_HO_AREA_VIEWPORTS).find(
      ([area]) =>
        area.toLocaleLowerCase("vi") === activeSearch.toLocaleLowerCase("vi"),
    );
    return matchEntry ? matchEntry[1] : null;
  }, [activeSearch]);

  const displayCoordsById = useMemo(() => {
    const mappable = buildMappableProjects(projects);
    return new Map(
      mappable.map((item) => [
        item.project.id,
        { lat: item.displayCoords[1], lng: item.displayCoords[0] },
      ]),
    );
  }, [projects]);

  const visibleProjects = useMemo(() => {
    if (!boundsFilter) return projects;
    return projects.filter((project) => {
      const displayCoord = displayCoordsById.get(project.id);
      if (!displayCoord) return false;
      return isCoordinateInBounds(displayCoord, boundsFilter);
    });
  }, [projects, boundsFilter, displayCoordsById]);

  const handleSelectFromMap = (projectId: string | null) => {
    setSelectedProjectId(projectId);
    if (!projectId || viewMode !== "split" || !listSectionRef.current) return;

    const cardEl = listSectionRef.current.querySelector<HTMLElement>(
      `[data-project-id="${CSS.escape(projectId)}"]`,
    );
    if (!cardEl) return;

    const rect = cardEl.getBoundingClientRect();
    const outOfView = rect.top < 96 || rect.bottom > window.innerHeight - 40;
    if (outOfView) {
      cardEl.scrollIntoView({ behavior: "smooth", block: "nearest" });
    }
  };

  return (
    <div
      className={cn(
        viewMode === "map"
          ? "space-y-2.5 lg:space-y-6"
          : "space-y-4 sm:space-y-6",
      )}
    >
      <div
        className={cn(
          "flex flex-col lg:flex-row lg:items-center lg:justify-between",
          viewMode === "map" ? "gap-2 lg:gap-3" : "gap-3",
        )}
      >
        <div
          className={cn(
            "flex flex-wrap items-center gap-2 text-xs text-tlc-muted",
            (viewMode === "map" || !hasFilters || boundsFilter === null) &&
              !boundsFilter &&
              "hidden lg:flex",
            viewMode === "map" && boundsFilter && "justify-between lg:justify-start",
          )}
        >
          <p>
            Hiển thị{" "}
            <strong className="tabular-nums text-tlc-ink">
              {visibleProjects.length}
            </strong>{" "}
            hồ sơ dự án
            {boundsFilter ? " trong vùng bản đồ đang chọn" : ""}.
          </p>
          {boundsFilter && (
            <button
              type="button"
              onClick={() => setBoundsFilter(null)}
              className="inline-flex cursor-pointer items-center gap-1 rounded-[6px] border border-tlc-bronze-border bg-tlc-bronze-tint px-2 py-0.5 text-[11px] font-semibold text-tlc-bronze hover:border-tlc-bronze"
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
          className="grid w-full grid-cols-2 rounded-[8px] border border-tlc-border bg-tlc-surface p-0.5 lg:hidden"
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
          className="hidden rounded-[8px] border border-tlc-border bg-tlc-surface p-0.5 lg:inline-flex"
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
          onApplyBoundsFilter={setBoundsFilter}
          onClearBoundsFilter={() => setBoundsFilter(null)}
        />
      ) : (
        <div
          className={cn(
            viewMode === "split" &&
              "grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start",
          )}
        >
          <div
            ref={listSectionRef}
            className={cn("min-w-0", viewMode === "split" && "lg:col-span-7")}
          >
            {visibleProjects.length > 0 ? (
              <div
                className={cn(
                  "grid grid-cols-1 gap-x-6 gap-y-4 sm:gap-y-7 md:grid-cols-2",
                  viewMode === "list"
                    ? "lg:grid-cols-3 lg:gap-x-7"
                    : "lg:gap-x-5",
                )}
              >
                {visibleProjects.map((project) => (
                  <ProjectCard
                    key={project.id}
                    projectId={project.id}
                    title={project.name}
                    location={project.location || "Hà Nội"}
                    price={project.priceRange || "Đang cập nhật giá thực tế"}
                    image={project.thumbnailUrl || "/images/project-fallback.svg"}
                    slug={project.slug}
                    productType={project.productType}
                    photoTakenAt={project.photoTakenAt}
                    salesStatus={project.salesStatus}
                    expectedYield={project.expectedYield}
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
              <div className="my-6 space-y-4 rounded-[10px] border border-tlc-border bg-tlc-surface px-6 py-16 text-center">
                <p className="font-heading text-xl font-semibold text-tlc-ink">
                  {boundsFilter
                    ? "Không có dự án nào nằm trong vùng bản đồ vừa chọn."
                    : "Chưa có dự án phù hợp với tổ hợp tiêu chí đang chọn."}
                </p>
                <p className="mx-auto max-w-md text-sm text-tlc-muted">
                  {boundsFilter
                    ? "Hãy thu nhỏ bản đồ hoặc xóa giới hạn vùng để xem lại danh sách đầy đủ."
                    : "Hãy nới rộng tầm tài chính hoặc bỏ bớt điều kiện số mốc pháp lý để xem thêm hồ sơ thực địa."}
                </p>
                <div className="flex flex-wrap items-center justify-center gap-2">
                  {boundsFilter && (
                    <button
                      type="button"
                      onClick={() => setBoundsFilter(null)}
                      className="inline-flex h-10 cursor-pointer items-center justify-center rounded-[6px] bg-tlc-pine px-4 text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
                    >
                      Xóa giới hạn vùng bản đồ
                    </button>
                  )}
                  {hasFilters && (
                    <Link
                      href="/projects"
                      className="inline-flex h-10 items-center justify-center rounded-[6px] border border-tlc-border bg-tlc-canvas px-4 text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                    >
                      Quay lại danh sách đầy đủ
                    </Link>
                  )}
                </div>
              </div>
            )}
          </div>

          {viewMode === "split" && (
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
                onApplyBoundsFilter={setBoundsFilter}
                onClearBoundsFilter={() => setBoundsFilter(null)}
              />
            </div>
          )}
        </div>
      )}
    </div>
  );
}
