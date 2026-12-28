import type {
  MapStyleMode,
  MapSurfaceLabelPaint,
  MapSurfaceMode,
  MapboxStyleKey,
} from "@/lib/mapbox/types";

export type { MapboxStyleKey };

export const MAPBOX_STYLE_URLS = {
  "luxury-dark": "mapbox://styles/mapbox/dark-v11",
  "minimal-light": "mapbox://styles/mapbox/light-v11",
  satellite: "mapbox://styles/mapbox/satellite-streets-v12",
} as const satisfies Record<MapboxStyleKey, string>;

export const DEFAULT_MAP_STYLE_MODE: MapStyleMode = "theme";

const LIGHT_LABEL_PAINT: MapSurfaceLabelPaint = {
  textColor: "#161817",
  haloColor: "rgba(255, 255, 255, 0.94)",
  haloWidth: 1.6,
  cutColor: "#FFFFFF",
};

const DARK_LABEL_PAINT: MapSurfaceLabelPaint = {
  textColor: "#F3F2EE",
  haloColor: "rgba(16, 18, 17, 0.92)",
  haloWidth: 1.5,
  cutColor: "#101211",
};

export function resolveMapStyleKey(
  styleMode: MapStyleMode,
  isDark: boolean,
): MapboxStyleKey {
  if (styleMode === "satellite") {
    return "satellite";
  }
  return isDark ? "luxury-dark" : "minimal-light";
}

export function resolveMapStyleUrl(
  styleMode: MapStyleMode,
  isDark: boolean,
): string {
  return MAPBOX_STYLE_URLS[resolveMapStyleKey(styleMode, isDark)];
}

export function resolveMapSurface(
  styleKeyOrMode: MapboxStyleKey | MapStyleMode,
  isDark: boolean,
): MapSurfaceMode {
  if (styleKeyOrMode === "satellite") {
    return "satellite";
  }
  if (styleKeyOrMode === "luxury-dark") {
    return "dark";
  }
  if (styleKeyOrMode === "minimal-light") {
    return "light";
  }
  return isDark ? "dark" : "light";
}

export function getSurfaceLabelPaint(
  surface: MapSurfaceMode,
): MapSurfaceLabelPaint {
  return surface === "light" ? LIGHT_LABEL_PAINT : DARK_LABEL_PAINT;
}
