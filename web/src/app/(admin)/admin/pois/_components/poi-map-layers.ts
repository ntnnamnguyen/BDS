import { roundCoordinate6 } from "@/features/pois/coordinate-quality";
import {
  bulkImportPoisInputSchema,
  type BulkImportPoisInput,
  type PoiLandmark,
} from "@/features/pois/schemas";
import {
  inferPoiStatusFromNote,
  POI_CATEGORY_COLORS,
  POI_OPERATIONAL_STATUSES,
  type PoiOperationalStatus,
} from "@/features/pois/visuals";
import type { MapboxMap } from "@/features/projects/components/map/useMapboxMap";

export interface PoiGeoJsonFeatureProperties {
  id: string;
  name: string;
  slug: string;
  category: string;
  status: PoiOperationalStatus;
  isRegional: boolean;
}

export interface PoiGeoJsonCollection {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    geometry: {
      type: "Point";
      coordinates: [number, number];
    };
    properties: PoiGeoJsonFeatureProperties;
  }>;
}

export const PEER_POIS_SOURCE_ID = "admin-poi-peers-source";
export const PEER_POIS_CIRCLE_LAYER_ID = "admin-poi-peers-circle";
export const PEER_POIS_CORE_LAYER_ID = "admin-poi-peers-bullseye-core";
export const PEER_POIS_LABEL_LAYER_ID = "admin-poi-peers-label";

function buildCategoryColorExpression() {
  return [
    "match",
    ["get", "category"],
    "Hạ tầng kết nối",
    POI_CATEGORY_COLORS["Hạ tầng kết nối"].dark,
    "Giáo dục & Tiện ích",
    POI_CATEGORY_COLORS["Giáo dục & Tiện ích"].dark,
    "Y tế & Sức khỏe",
    POI_CATEGORY_COLORS["Y tế & Sức khỏe"].dark,
    "Mua sắm & Giải trí",
    POI_CATEGORY_COLORS["Mua sắm & Giải trí"].dark,
    "Công viên & Cảnh quan",
    POI_CATEGORY_COLORS["Công viên & Cảnh quan"].dark,
    "Trung tâm & Hành chính",
    POI_CATEGORY_COLORS["Trung tâm & Hành chính"].dark,
    POI_CATEGORY_COLORS["Trung tâm & Hành chính"].dark,
  ];
}

/** Builds a GeoJSON FeatureCollection for rendering POI catalog markers on Mapbox layers. */
export function buildPoiGeoJsonCollection(
  pois: readonly PoiLandmark[],
  excludeId?: string,
): PoiGeoJsonCollection {
  return {
    type: "FeatureCollection",
    features: pois
      .filter((poi) => !excludeId || poi.id !== excludeId)
      .map((poi) => ({
        type: "Feature",
        geometry: {
          type: "Point",
          coordinates: [poi.lng, poi.lat],
        },
        properties: {
          id: poi.id,
          name: poi.name,
          slug: poi.slug,
          category: poi.category,
          status: poi.status,
          isRegional: poi.isRegional,
        },
      })),
  };
}

/**
 * Idempotently attaches or updates the 2-channel GeoJSON POI layers on a Mapbox map:
 * - Color = 6 POI categories
 * - Shape = status (● solid OPERATIONAL, ◎ bullseye UNDER_CONSTRUCTION, ○ hollow PLANNED)
 */
export function syncPoiCollectionLayers(
  map: MapboxMap,
  data: PoiGeoJsonCollection,
  options: {
    overviewMode?: boolean;
    fromStyleLoad?: boolean;
  } = {},
) {
  const existingSource = map.getSource(PEER_POIS_SOURCE_ID);
  if (existingSource && "setData" in existingSource) {
    (existingSource as import("mapbox-gl").GeoJSONSource).setData(data);
    return;
  }

  if (!options.fromStyleLoad && !map.isStyleLoaded()) {
    return;
  }

  const categoryColorExpr = buildCategoryColorExpression();
  const baseRadius = options.overviewMode
    ? ["case", ["boolean", ["get", "isRegional"], false], 9, 6.2]
    : 5.5;

  map.addSource(PEER_POIS_SOURCE_ID, {
    type: "geojson",
    data,
  });

  map.addLayer({
    id: PEER_POIS_CIRCLE_LAYER_ID,
    type: "circle",
    source: PEER_POIS_SOURCE_ID,
    paint: {
      "circle-radius": baseRadius as unknown as number,
      "circle-color": [
        "case",
        ["==", ["get", "status"], "PLANNED"],
        "rgba(255, 255, 255, 0.25)",
        ["==", ["get", "status"], "UNDER_CONSTRUCTION"],
        "#FFFFFF",
        categoryColorExpr,
      ] as unknown as string,
      "circle-stroke-width": [
        "case",
        ["==", ["get", "status"], "OPERATIONAL"],
        1.5,
        2.5,
      ] as unknown as number,
      "circle-stroke-color": [
        "case",
        ["==", ["get", "status"], "OPERATIONAL"],
        "#FFFFFF",
        categoryColorExpr,
      ] as unknown as string,
      "circle-opacity": options.overviewMode ? 0.95 : 0.85,
    },
  });

  map.addLayer({
    id: PEER_POIS_CORE_LAYER_ID,
    type: "circle",
    source: PEER_POIS_SOURCE_ID,
    filter: ["==", ["get", "status"], "UNDER_CONSTRUCTION"],
    paint: {
      "circle-radius": (options.overviewMode
        ? ["case", ["boolean", ["get", "isRegional"], false], 4.8, 3.2]
        : 2.9) as unknown as number,
      "circle-color": categoryColorExpr as unknown as string,
    },
  });

  map.addLayer({
    id: PEER_POIS_LABEL_LAYER_ID,
    type: "symbol",
    source: PEER_POIS_SOURCE_ID,
    minzoom: options.overviewMode ? 12.8 : 14,
    layout: {
      "text-field": ["get", "name"],
      "text-size": 11,
      "text-offset": [0, 1.35],
      "text-anchor": "top",
    },
    paint: {
      "text-color": "#FFFFFF",
      "text-halo-color": "#101211",
      "text-halo-width": 1.4,
    },
  });
}

/** Parses a pasted "lat, lng" pair (e.g. copied from Google Maps) into rounded 6-decimal coords. */
export function parseCoordinatePairInput(
  raw: string,
): { lat: number; lng: number } | null {
  const match = raw
    .trim()
    .match(/(-?\d+(?:\.\d+)?)\s*[,\s]\s*(-?\d+(?:\.\d+)?)/);
  if (!match) return null;

  const lat = Number(match[1]);
  const lng = Number(match[2]);
  if (
    !Number.isFinite(lat) ||
    !Number.isFinite(lng) ||
    lat < -90 ||
    lat > 90 ||
    lng < -180 ||
    lng > 180
  ) {
    return null;
  }

  return {
    lat: roundCoordinate6(lat),
    lng: roundCoordinate6(lng),
  };
}

/** Normalizes either an array export or `{ pois: [...] }` pipeline master JSON into validated import items. */
export function parseBulkPoiImportJson(rawText: string): {
  items: BulkImportPoisInput | null;
  error: string | null;
} {
  let parsedJson: unknown;
  try {
    parsedJson = JSON.parse(rawText);
  } catch {
    return { items: null, error: "Nội dung JSON không hợp lệ (lỗi cú pháp)." };
  }

  const rawArray = Array.isArray(parsedJson)
    ? parsedJson
    : typeof parsedJson === "object" &&
        parsedJson !== null &&
        Array.isArray((parsedJson as { pois?: unknown }).pois)
      ? (parsedJson as { pois: unknown[] }).pois
      : null;

  if (!rawArray) {
    return {
      items: null,
      error: 'JSON phải là mảng POI `[...]` hoặc object `{ "pois": [...] }`.',
    };
  }

  const validStatusSet = new Set<string>(POI_OPERATIONAL_STATUSES);

  const normalized = rawArray.map((entry) => {
    if (typeof entry !== "object" || entry === null) return entry;
    const record = entry as Record<string, unknown>;
    const note = typeof record.note === "string" ? record.note : null;
    const explicitStatus =
      typeof record.status === "string" && validStatusSet.has(record.status)
        ? record.status
        : inferPoiStatusFromNote(note);

    return {
      name: record.name,
      slug:
        typeof record.slug === "string" && record.slug.trim()
          ? record.slug.trim()
          : undefined,
      category: record.category,
      status: explicitStatus,
      address: typeof record.address === "string" ? record.address : null,
      lat: typeof record.lat === "string" ? Number(record.lat) : record.lat,
      lng: typeof record.lng === "string" ? Number(record.lng) : record.lng,
      note,
      isRegional:
        typeof record.isRegional === "boolean"
          ? record.isRegional
          : typeof record.is_regional === "boolean"
            ? record.is_regional
            : false,
    };
  });

  const validated = bulkImportPoisInputSchema.safeParse(normalized);
  if (!validated.success) {
    const firstIssue = validated.error.issues[0];
    const pathLabel = firstIssue?.path?.length
      ? `[${firstIssue.path.join(".")}] `
      : "";
    return {
      items: null,
      error: `${pathLabel}${firstIssue?.message || "Dữ liệu POI không hợp lệ."}`,
    };
  }

  return { items: validated.data, error: null };
}
