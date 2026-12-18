"use client";

import { useMemo, type RefObject } from "react";

import { buildMappableProjects } from "@/features/projects/components/map/map-markers";
import {
  filterProjectsInBounds,
  resolveAreaFocusViewport,
  type MapBounds,
} from "@/features/projects/location";
import type { ProjectSummary } from "@/features/projects/schemas";

export type ProjectsViewMode = "split" | "list" | "map";

/** Computes map focus viewport, display coordinates, and bounds-filtered projects. */
export function useProjectsMapSync({
  projects,
  activeSearch,
  boundsFilter,
}: {
  projects: readonly ProjectSummary[];
  activeSearch?: string;
  boundsFilter: MapBounds | null;
}) {
  const areaFocusViewport = useMemo(
    () => resolveAreaFocusViewport(activeSearch),
    [activeSearch],
  );

  const displayCoordsById = useMemo(() => {
    const mappable = buildMappableProjects(projects);
    return new Map(
      mappable.map((item) => [
        item.project.id,
        { lat: item.displayCoords[1], lng: item.displayCoords[0] },
      ]),
    );
  }, [projects]);

  const visibleProjects = useMemo(
    () => filterProjectsInBounds(projects, displayCoordsById, boundsFilter),
    [projects, displayCoordsById, boundsFilter],
  );

  return { areaFocusViewport, visibleProjects };
}

/** Scrolls the corresponding project card into view when selected from the split map. */
export function scrollProjectCardIntoView(
  listSectionRef: RefObject<HTMLDivElement | null>,
  projectId: string | null,
  viewMode: ProjectsViewMode,
): void {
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
}

/** Updates `?view=` in browser history without triggering a full server navigation. */
export function syncViewModeToUrl(nextMode: ProjectsViewMode): void {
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
}
