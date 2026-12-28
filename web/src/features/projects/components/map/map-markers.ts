import {
  formatCompactPricePill,
  resolveProjectCoordinates,
  type ProjectMapCoordinates,
} from "@/features/projects/location";
import type { ProjectSummary } from "@/features/projects/schemas";
import {
  upsertGeoJsonSource,
  upsertMapLayer,
} from "@/lib/mapbox/layer-engine";
import { getSurfaceLabelPaint } from "@/lib/mapbox/styles";
import type { MapSurfaceMode, MapboxMap } from "@/lib/mapbox/types";
import { cn } from "@/lib/utils";

export { getMapMotionDuration as getMotionDuration } from "@/lib/mapbox/camera";
export { resolveMapStyleUrl as getMapStyleUrl } from "@/lib/mapbox/styles";
export type { MapStyleMode } from "@/lib/mapbox/types";

export interface MappableProject {
  project: ProjectSummary;
  coords: ProjectMapCoordinates;
  displayCoords: [number, number];
  pricePill: string;
}

export type MapStatus = "loading" | "ready" | "error" | "unavailable";

export const PROJECT_NAMES_SOURCE_ID = "projects-locator-names-source";
export const PROJECT_NAMES_LABEL_LAYER_ID = "projects-locator-names-label";
export const PROJECT_NAME_MIN_ZOOM = 13.2;

export interface ProjectNameGeoJsonFeatureProperties {
  id: string;
  name: string;
  priority: number;
}

export interface ProjectNamesGeoJsonCollection {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    geometry: {
      type: "Point";
      coordinates: [number, number];
    };
    properties: ProjectNameGeoJsonFeatureProperties;
  }>;
}

const BASE_MARKER_CLASS =
  "tlc-map-marker relative inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border font-sans text-xs font-semibold tabular-nums transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2";

export function buildMappableProjects(
  projects: readonly ProjectSummary[],
): MappableProject[] {
  const seenLocations = new Map<string, number>();
  const result: MappableProject[] = [];

  for (const project of projects) {
    const coords = resolveProjectCoordinates({
      coordinates: project.coordinates,
      location: project.location,
    });
    if (!coords) continue;

    const coordKey = `${coords.lat.toFixed(4)}:${coords.lng.toFixed(4)}`;
    const overlapIndex = seenLocations.get(coordKey) ?? 0;
    seenLocations.set(coordKey, overlapIndex + 1);

    // Deterministic spiral offset keeps markers clickable when fallback coordinates overlap
    const angle = overlapIndex * 2.1;
    const radius = overlapIndex === 0 ? 0 : 0.0014 * Math.ceil(overlapIndex / 2);

    result.push({
      project,
      coords,
      displayCoords: [
        coords.lng + Math.cos(angle) * radius,
        coords.lat + Math.sin(angle) * radius,
      ],
      pricePill: formatCompactPricePill(project),
    });
  }

  return result;
}

export function buildProjectNamesGeoJsonCollection(
  items: readonly MappableProject[],
  options?: { hoveredId?: string | null; selectedId?: string | null },
): ProjectNamesGeoJsonCollection {
  return {
    type: "FeatureCollection",
    features: items.map((item) => {
      const priority =
        options?.selectedId === item.project.id
          ? 0
          : options?.hoveredId === item.project.id
            ? 1
            : item.project.featured
              ? 2
              : 3;
      return {
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: item.displayCoords,
        },
        properties: {
          id: item.project.id,
          name: item.project.name,
          priority,
        },
      };
    }),
  };
}

/**
 * Hybrid Semantic Zoom WebGL label layer placed below DOM price pill markers.
 * Shown at zoom >= 13.2 with collision avoidance prioritized by selection, hover, then featured status.
 */
export function syncProjectNameSymbolLayer(
  map: MapboxMap,
  data: ProjectNamesGeoJsonCollection,
  options: { surface: MapSurfaceMode; fromStyleLoad?: boolean },
): boolean {
  if (
    !upsertGeoJsonSource(
      map,
      PROJECT_NAMES_SOURCE_ID,
      data,
      options.fromStyleLoad ?? false,
    )
  ) {
    return false;
  }

  const labelPaint = getSurfaceLabelPaint(options.surface);

  upsertMapLayer(map, {
    id: PROJECT_NAMES_LABEL_LAYER_ID,
    type: "symbol",
    source: PROJECT_NAMES_SOURCE_ID,
    minzoom: PROJECT_NAME_MIN_ZOOM,
    layout: {
      "text-field": ["get", "name"],
      "text-size": 11.5,
      "text-anchor": "top",
      "text-offset": [0, 0.55],
      "text-max-width": 12,
      "text-allow-overlap": false,
      "text-optional": true,
      "symbol-sort-key": ["get", "priority"],
    },
    paint: {
      "text-color": labelPaint.textColor,
      "text-halo-color": labelPaint.haloColor,
      "text-halo-width": labelPaint.haloWidth,
    },
  });

  return true;
}

export function createMarkerDom(
  item: MappableProject,
  onHover: (id: string | null) => void,
  onSelect: (id: string) => void,
): { element: HTMLDivElement; button: HTMLButtonElement } {
  const wrapper = document.createElement("div");
  wrapper.className = "tlc-map-marker-wrap";

  const button = document.createElement("button");
  button.type = "button";
  button.setAttribute(
    "aria-label",
    `${item.project.name} — ${item.project.priceRange || item.pricePill}`,
  );
  button.dataset.productType = item.project.productType;

  const dot = document.createElement("span");
  dot.setAttribute("aria-hidden", "true");

  const label = document.createElement("span");
  label.className = "whitespace-nowrap leading-none";
  label.textContent = item.pricePill;

  button.appendChild(dot);
  button.appendChild(label);
  wrapper.appendChild(button);

  applyMarkerVisualState(
    wrapper,
    button,
    item.project.productType === "LOW_RISE",
    false,
    false,
  );

  button.addEventListener("mouseenter", () => onHover(item.project.id));
  button.addEventListener("mouseleave", () => onHover(null));
  button.addEventListener("focus", () => onHover(item.project.id));
  button.addEventListener("blur", () => onHover(null));
  button.addEventListener("click", (event) => {
    event.stopPropagation();
    onSelect(item.project.id);
  });

  return { element: wrapper, button };
}

export function applyMarkerVisualState(
  wrapper: HTMLDivElement,
  button: HTMLButtonElement,
  isLowRise: boolean,
  isHovered: boolean,
  isSelected: boolean,
): void {
  const active = isHovered || isSelected;
  wrapper.style.zIndex = isSelected ? "30" : isHovered ? "20" : "10";

  const stateClass = active
    ? isLowRise
      ? "border-tlc-bronze bg-tlc-bronze-tint px-2.5 py-1.5 text-tlc-ink shadow-md ring-1 ring-tlc-bronze/40 scale-[1.03] focus-visible:outline-tlc-bronze"
      : "border-tlc-pine bg-tlc-pine px-2.5 py-1.5 text-tlc-pine-on shadow-md ring-1 ring-tlc-pine/30 scale-[1.03] focus-visible:outline-tlc-pine"
    : cn(
        "bg-tlc-elevated px-2.5 py-1 text-tlc-ink shadow-sm hover:scale-[1.02] focus-visible:outline-tlc-pine",
        isLowRise
          ? "border-tlc-bronze-border hover:border-tlc-bronze"
          : "border-tlc-border hover:border-tlc-pine",
      );

  button.className = cn(BASE_MARKER_CLASS, stateClass);

  const dot = button.firstElementChild;
  if (dot instanceof HTMLElement) {
    dot.className = cn(
      "h-[5px] w-[5px] shrink-0 rounded-full",
      active && !isLowRise
        ? "bg-tlc-pine-on"
        : isLowRise
          ? "bg-tlc-brand-gold"
          : "bg-tlc-pine",
    );
  }
}
