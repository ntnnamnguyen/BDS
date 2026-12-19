import {
  formatCompactPricePill,
  MAPBOX_STYLE_URLS,
  resolveProjectCoordinates,
  type ProjectMapCoordinates,
} from "@/features/projects/location";
import type { ProjectSummary } from "@/features/projects/schemas";
import { cn } from "@/lib/utils";

export interface MappableProject {
  project: ProjectSummary;
  coords: ProjectMapCoordinates;
  displayCoords: [number, number];
  pricePill: string;
}

export type MapStatus = "loading" | "ready" | "error" | "unavailable";
export type MapStyleMode = "theme" | "satellite";

const BASE_MARKER_CLASS =
  "tlc-map-marker relative inline-flex cursor-pointer items-center gap-1.5 rounded-[4px] border font-sans text-xs font-semibold tabular-nums transition-all duration-150 focus-visible:outline-2 focus-visible:outline-offset-2";

export function getMapStyleUrl(
  styleMode: MapStyleMode,
  isDark: boolean,
): string {
  if (styleMode === "satellite") {
    return MAPBOX_STYLE_URLS.satellite;
  }
  return isDark
    ? MAPBOX_STYLE_URLS["luxury-dark"]
    : MAPBOX_STYLE_URLS["minimal-light"];
}

export function getMotionDuration(defaultMs: number): number {
  if (typeof window === "undefined") return defaultMs;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return reduced ? 0 : defaultMs;
}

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
