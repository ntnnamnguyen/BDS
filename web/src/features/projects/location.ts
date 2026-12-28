import {
  findHanoiAreaByKeyOrLabel,
  HANOI_AREA_VIEWPORTS,
  HANOI_AREAS,
  HANOI_DEFAULT_VIEWPORT,
  matchesHanoiAreaText,
  normalizeAreaTextKey,
} from "@/features/projects/areas";
import { resolveProjectPriceDisplay } from "@/features/projects/price-display";
import type {
  ProjectProductType,
  ProjectSummary,
} from "@/features/projects/schemas";
import { isPlainRecord, normalizeVietnameseText } from "@/lib/format";
export { MAPBOX_STYLE_URLS, type MapboxStyleKey } from "@/lib/mapbox/styles";

export { HANOI_AREA_VIEWPORTS, HANOI_DEFAULT_VIEWPORT };

export interface ProjectMapCoordinates {
  lat: number;
  lng: number;
  address?: string | null;
  approximate?: boolean;
}

export interface MapViewport {
  lat: number;
  lng: number;
  zoom: number;
}

export interface MapBounds {
  north: number;
  south: number;
  east: number;
  west: number;
}

/** Backward-compatible alias centered on Hanoi-wide default viewport. */
export const TAY_HO_DEFAULT_VIEWPORT: MapViewport = HANOI_DEFAULT_VIEWPORT;

/** Backward-compatible alias covering all 18 Hanoi area viewports. */
export const TAY_HO_AREA_VIEWPORTS: Record<string, MapViewport> = {
  ...HANOI_AREA_VIEWPORTS,
};

// Prefer narrower sub-areas (`starlake`, `ciputra`, `ngoai_giao_doan`) before broad `tay_ho`.
const ORDERED_INFER_AREAS = [
  ...HANOI_AREAS.filter((area) => area.key !== "tay_ho"),
  ...HANOI_AREAS.filter((area) => area.key === "tay_ho"),
];

export function boundedCoord(
  value: unknown,
  min: number,
  max: number,
): number | null {
  return typeof value === "number" &&
    Number.isFinite(value) &&
    value >= min &&
    value <= max
    ? value
    : null;
}

export function unwrapBlockData(input: unknown): Record<string, unknown> | null {
  if (!isPlainRecord(input)) return null;
  return isPlainRecord(input.data) ? input.data : input;
}

export function extractCoordinatesFromBlocks(
  blocks: unknown,
): ProjectMapCoordinates | null {
  if (!Array.isArray(blocks)) return null;

  for (const block of blocks) {
    if (!isPlainRecord(block)) continue;
    if (block.type !== "LOCATION" && block.type !== "LOCATION_MAP") continue;

    const unwrapped = unwrapBlockData(block.data);
    if (!unwrapped) continue;
    const mapConfig = isPlainRecord(unwrapped.mapConfig) ? unwrapped.mapConfig : null;
    if (!mapConfig) continue;

    const lat = boundedCoord(mapConfig.lat, -90, 90);
    const lng = boundedCoord(mapConfig.lng, -180, 180);
    if (lat === null || lng === null) continue;

    const address =
      typeof mapConfig.address === "string" && mapConfig.address.trim()
        ? mapConfig.address.trim()
        : null;

    return {
      lat,
      lng,
      ...(address ? { address } : {}),
      approximate: false,
    };
  }

  return null;
}

export function inferAreaViewport(
  locationText: string | null | undefined,
  areaKey?: string | null,
): MapViewport | null {
  const byKey = findHanoiAreaByKeyOrLabel(areaKey);
  if (byKey) return byKey.viewport;

  if (!locationText) return null;
  const normalized = normalizeVietnameseText(locationText);
  if (!normalized) return null;

  for (const area of ORDERED_INFER_AREAS) {
    if (
      matchesHanoiAreaText(area, {
        location: normalized,
        includeLabel: true,
      })
    ) {
      return area.viewport;
    }
  }

  if (normalizeAreaTextKey(normalized).includes("ha noi")) {
    return { lat: 21.0285, lng: 105.8542, zoom: 12.0 };
  }

  return null;
}

export function resolveProjectCoordinates(input: {
  coordinates?: ProjectMapCoordinates | null;
  blocks?: unknown;
  location?: string | null;
  areaKey?: string | null;
}): ProjectMapCoordinates | null {
  if (
    input.coordinates &&
    boundedCoord(input.coordinates.lat, -90, 90) !== null &&
    boundedCoord(input.coordinates.lng, -180, 180) !== null
  ) {
    return {
      lat: input.coordinates.lat,
      lng: input.coordinates.lng,
      ...(input.coordinates.address
        ? { address: input.coordinates.address }
        : {}),
      approximate: input.coordinates.approximate ?? false,
    };
  }

  const fromBlocks = extractCoordinatesFromBlocks(input.blocks);
  if (fromBlocks) return fromBlocks;

  const fallback = inferAreaViewport(input.location, input.areaKey);
  if (!fallback) return null;

  return {
    lat: fallback.lat,
    lng: fallback.lng,
    ...(input.location?.trim() ? { address: input.location.trim() } : {}),
    approximate: true,
  };
}

function formatBillionValue(value: number): string {
  const rounded = Number.isInteger(value)
    ? String(value)
    : value.toFixed(1).replace(/\.0$/, "").replace(".", ",");
  return rounded;
}

export function formatCompactPricePill(project: {
  minPriceBillion?: number | null;
  maxPriceBillion?: number | null;
  priceRange?: string | null;
  productType?: ProjectProductType | null;
}): string {
  if (project.productType !== "LOW_RISE" && project.priceRange?.trim()) {
    const display = resolveProjectPriceDisplay({
      priceRange: project.priceRange,
      productType: project.productType ?? "APARTMENT",
    });
    if (display.isPerSqmPrimary) {
      return display.primary
        .replace(/\s*([–-])\s*/g, "–")
        .replace(/\s+/g, " ")
        .trim();
    }
  }

  const low = project.minPriceBillion;
  const high = project.maxPriceBillion;

  if (typeof low === "number" && typeof high === "number") {
    if (Math.abs(low - high) < 0.05) {
      return `${formatBillionValue(low)} tỷ`;
    }
    return `${formatBillionValue(low)}–${formatBillionValue(high)} tỷ`;
  }
  if (typeof low === "number") {
    return `Từ ${formatBillionValue(low)} tỷ`;
  }
  if (typeof high === "number") {
    return `Đến ${formatBillionValue(high)} tỷ`;
  }
  if (project.priceRange?.trim()) {
    const shortPart = project.priceRange.split("(")[0]?.trim();
    if (shortPart && shortPart.length <= 18) return shortPart;
  }
  return "Xem giá";
}

export function isCoordinateInBounds(
  coord: { lat: number; lng: number } | null | undefined,
  bounds: MapBounds | null | undefined,
): boolean {
  if (!coord || !bounds) return true;
  return (
    coord.lat >= bounds.south &&
    coord.lat <= bounds.north &&
    coord.lng >= bounds.west &&
    coord.lng <= bounds.east
  );
}

/** Resolves a canonical Hanoi area viewport when `search` matches a key, label, or shortLabel. */
export function resolveAreaFocusViewport(
  search: string | undefined,
): MapViewport | null {
  const matched = findHanoiAreaByKeyOrLabel(search);
  return matched ? matched.viewport : null;
}

/** Filters projects whose display coordinates fall inside the active map bounds. */
export function filterProjectsInBounds(
  projects: readonly ProjectSummary[],
  displayCoordsById: ReadonlyMap<string, { lat: number; lng: number }>,
  bounds: MapBounds | null,
): ProjectSummary[] {
  if (!bounds) return [...projects];
  return projects.filter((project) => {
    const displayCoord = displayCoordsById.get(project.id);
    return Boolean(displayCoord && isCoordinateInBounds(displayCoord, bounds));
  });
}

export interface CrowFliesLineFeatureCollection {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    properties: Record<string, never>;
    geometry: {
      type: "LineString";
      coordinates: [[number, number], [number, number]];
    };
  }>;
}

const EARTH_RADIUS_METERS = 6_371_000;

/** Returns true when two coordinates are separated enough to form a non-degenerate map bounds. */
export function areCoordinatesDistinct(
  a: { lat: number; lng: number } | null | undefined,
  b: { lat: number; lng: number } | null | undefined,
): boolean {
  if (!a || !b) return false;
  return Math.abs(a.lat - b.lat) > 1e-6 || Math.abs(a.lng - b.lng) > 1e-6;
}

/** Computes Haversine crow-flies distance in meters between two WGS84 coordinates. */
export function calculateCrowFliesMeters(
  from: { lat: number; lng: number },
  to: { lat: number; lng: number },
): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(to.lat - from.lat);
  const dLng = toRad(to.lng - from.lng);
  const lat1 = toRad(from.lat);
  const lat2 = toRad(to.lat);

  const sinLat = Math.sin(dLat / 2);
  const sinLng = Math.sin(dLng / 2);
  const h =
    sinLat * sinLat + Math.cos(lat1) * Math.cos(lat2) * sinLng * sinLng;
  return Math.round(
    2 * EARTH_RADIUS_METERS * Math.atan2(Math.sqrt(h), Math.sqrt(1 - h)),
  );
}

/** Formats crow-flies distance concisely in Vietnamese units (`m` or `km`). */
export function formatCrowFliesDistance(meters: number): string {
  if (!Number.isFinite(meters) || meters <= 0) return "0 m";
  if (meters < 1000) {
    const rounded = Math.max(10, Math.round(meters / 10) * 10);
    return `${rounded} m`;
  }
  const km = meters / 1000;
  const formatted =
    km >= 10
      ? String(Math.round(km))
      : km.toFixed(1).replace(/\.0$/, "").replace(".", ",");
  return `${formatted} km`;
}

/** Builds a GeoJSON LineString FeatureCollection for the crow-flies path between two points. */
export function buildCrowFliesLineFeature(
  from: { lat: number; lng: number } | null | undefined,
  to: { lat: number; lng: number } | null | undefined,
): CrowFliesLineFeatureCollection {
  if (!areCoordinatesDistinct(from, to) || !from || !to) {
    return { type: "FeatureCollection", features: [] };
  }

  return {
    type: "FeatureCollection",
    features: [
      {
        type: "Feature",
        properties: {},
        geometry: {
          type: "LineString",
          coordinates: [
            [from.lng, from.lat],
            [to.lng, to.lat],
          ],
        },
      },
    ],
  };
}
