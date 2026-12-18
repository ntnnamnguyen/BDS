import type { ProjectSummary } from "@/features/projects/schemas";
import { isPlainRecord } from "@/lib/format";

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

export const MAPBOX_STYLE_URLS = {
  "luxury-dark": "mapbox://styles/mapbox/dark-v11",
  "minimal-light": "mapbox://styles/mapbox/light-v11",
  satellite: "mapbox://styles/mapbox/satellite-streets-v12",
} as const;

export type MapboxStyleKey = keyof typeof MAPBOX_STYLE_URLS;

export const TAY_HO_DEFAULT_VIEWPORT: MapViewport = {
  lat: 21.064,
  lng: 105.806,
  zoom: 12.6,
};

export const TAY_HO_AREA_VIEWPORTS: Record<string, MapViewport> = {
  "Starlake Tây Hồ Tây": { lat: 21.057, lng: 105.788, zoom: 14.2 },
  Ciputra: { lat: 21.077, lng: 105.804, zoom: 14.0 },
  "Ngoại Giao Đoàn": { lat: 21.066, lng: 105.796, zoom: 14.4 },
  "Quảng An": { lat: 21.062, lng: 105.824, zoom: 14.4 },
  "Phú Thượng": { lat: 21.079, lng: 105.808, zoom: 13.8 },
  "Tây Hồ": { lat: 21.066, lng: 105.815, zoom: 13.0 },
};

const FALLBACK_LOCATION_KEYWORDS: ReadonlyArray<{
  keywords: readonly string[];
  coords: { lat: number; lng: number };
}> = [
  { keywords: ["starlake", "tay ho tay"], coords: { lat: 21.057, lng: 105.788 } },
  { keywords: ["ciputra"], coords: { lat: 21.077, lng: 105.804 } },
  { keywords: ["ngoai giao doan"], coords: { lat: 21.066, lng: 105.796 } },
  { keywords: ["quang an", "xuan dieu"], coords: { lat: 21.058, lng: 105.825 } },
  { keywords: ["phu thuong", "vo chi cong"], coords: { lat: 21.073, lng: 105.812 } },
  { keywords: ["tay ho"], coords: { lat: 21.066, lng: 105.815 } },
  { keywords: ["hoan kiem"], coords: { lat: 21.0288, lng: 105.8525 } },
  { keywords: ["thanh xuan", "nguyen tuan"], coords: { lat: 20.9968, lng: 105.8034 } },
  { keywords: ["nam tu liem"], coords: { lat: 21.0181, lng: 105.7647 } },
  { keywords: ["ha noi"], coords: { lat: 21.0285, lng: 105.8542 } },
];

function normalizeText(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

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
): MapViewport | null {
  if (!locationText) return null;
  const normalized = normalizeText(locationText);
  if (!normalized) return null;

  for (const [area, viewport] of Object.entries(TAY_HO_AREA_VIEWPORTS)) {
    if (normalized.includes(normalizeText(area))) {
      return viewport;
    }
  }

  for (const entry of FALLBACK_LOCATION_KEYWORDS) {
    if (entry.keywords.some((kw) => normalized.includes(kw))) {
      return { ...entry.coords, zoom: 13.5 };
    }
  }

  return null;
}

export function resolveProjectCoordinates(input: {
  coordinates?: ProjectMapCoordinates | null;
  blocks?: unknown;
  location?: string | null;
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

  const fallback = inferAreaViewport(input.location);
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
}): string {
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

/** Resolves a known Tay Ho sub-area viewport when `search` matches an area chip. */
export function resolveAreaFocusViewport(
  search: string | undefined,
): MapViewport | null {
  const trimmed = search?.trim();
  if (!trimmed) return null;
  const needle = trimmed.toLocaleLowerCase("vi");
  const match = Object.entries(TAY_HO_AREA_VIEWPORTS).find(
    ([area]) => area.toLocaleLowerCase("vi") === needle,
  );
  return match ? match[1] : null;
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
