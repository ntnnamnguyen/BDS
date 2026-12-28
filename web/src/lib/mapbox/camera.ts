import type {
  MapCoordinates,
  MapboxMap,
  MapboxModule,
} from "@/lib/mapbox/types";

export const DEFAULT_MAP_MIN_ZOOM = 10;
export const DEFAULT_MAP_MAX_ZOOM = 18.5;

export function getMapMotionDuration(defaultMs: number): number {
  if (typeof window === "undefined") return defaultMs;
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  return reduced ? 0 : defaultMs;
}

export function computeStepZoom(
  currentZoom: number,
  delta: number,
  minZoom = DEFAULT_MAP_MIN_ZOOM,
  maxZoom = DEFAULT_MAP_MAX_ZOOM,
): number {
  if (!Number.isFinite(currentZoom) || !Number.isFinite(delta)) {
    return minZoom;
  }
  return Math.min(maxZoom, Math.max(minZoom, currentZoom + delta));
}

export interface FitCoordinatesBoundsOptions {
  padding?:
    | number
    | { top: number; right: number; bottom: number; left: number };
  maxZoom?: number;
  singlePointZoom?: number;
  duration?: number;
  animate?: boolean;
  method?: "flyTo" | "easeTo";
  useCameraFlyTo?: boolean;
  curve?: number;
  essential?: boolean;
  fallbackPoint?: [number, number] | MapCoordinates;
}

function toLngLatTuple(
  point: [number, number] | MapCoordinates,
): [number, number] {
  return Array.isArray(point) ? point : [point.lng, point.lat];
}

function hasDistinctPoints(coords: readonly [number, number][]): boolean {
  const first = coords[0];
  if (!first) return false;
  for (let index = 1; index < coords.length; index += 1) {
    const candidate = coords[index];
    if (!candidate) continue;
    if (
      Math.abs(first[0] - candidate[0]) > 1e-6 ||
      Math.abs(first[1] - candidate[1]) > 1e-6
    ) {
      return true;
    }
  }
  return false;
}

export function fitCoordinatesBounds(
  map: MapboxMap,
  mapboxgl: MapboxModule | null,
  points: ReadonlyArray<[number, number] | MapCoordinates>,
  options?: FitCoordinatesBoundsOptions,
): boolean {
  if (points.length === 0) return false;

  const coords = points.map(toLngLatTuple);
  const first = coords[0];
  if (!first) return false;

  const duration =
    options?.animate === false
      ? 0
      : getMapMotionDuration(options?.duration ?? 550);
  const essential = options?.essential ?? true;

  if (!mapboxgl || !hasDistinctPoints(coords)) {
    const target = options?.fallbackPoint
      ? toLngLatTuple(options.fallbackPoint)
      : first;
    const zoom = options?.singlePointZoom ?? Math.max(map.getZoom(), 15);
    if (options?.method === "easeTo") {
      map.easeTo({ center: target, zoom, duration, essential });
    } else {
      map.flyTo({ center: target, zoom, duration, essential });
    }
    return true;
  }

  const bounds = new mapboxgl.LngLatBounds();
  for (const coord of coords) {
    bounds.extend(coord);
  }

  const padding = options?.padding ?? 48;
  const maxZoom = options?.maxZoom ?? 15.5;

  if (options?.useCameraFlyTo) {
    const camera = map.cameraForBounds(bounds, { padding, maxZoom });
    if (camera && Number.isFinite(camera.zoom)) {
      map.flyTo({
        ...camera,
        curve: options.curve ?? 1.15,
        duration,
        essential,
      });
      return true;
    }
  }

  map.fitBounds(bounds, { padding, maxZoom, duration });
  return true;
}
