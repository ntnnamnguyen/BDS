import type { PoiLandmark } from "@/features/pois/schemas";
import {
  POI_CATEGORY_COLORS,
  type CanonicalPoiCategory,
  type PoiOperationalStatus,
} from "@/features/pois/visuals";
import {
  upsertGeoJsonSource,
  upsertMapLayer,
} from "@/lib/mapbox/layer-engine";
import { getSurfaceLabelPaint } from "@/lib/mapbox/styles";
import type {
  MapSurfaceMode,
  MapboxExpression,
  MapboxMap,
} from "@/lib/mapbox/types";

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

export const LOCATION_POIS_SOURCE_ID = "location-pois-source";
export const LOCATION_POIS_CIRCLE_LAYER_ID = "location-pois-circle";
export const LOCATION_POIS_CORE_LAYER_ID = "location-pois-bullseye-core";
export const LOCATION_POIS_LABEL_LAYER_ID = "location-pois-label";

export const LOCATION_POI_LABEL_ALL_MIN_ZOOM = 12.8;
export const LOCATION_POI_LABEL_DETAIL_MIN_ZOOM = 14.5;

export interface LocationPoiLayerInput {
  poiKey: string;
  name: string;
  category: CanonicalPoiCategory | string;
  status: PoiOperationalStatus;
  highlight: boolean;
  distanceLabel?: string | null;
  coordinates: { lat: number; lng: number } | null | undefined;
}

export interface LocationPoiGeoJsonFeatureProperties {
  poiKey: string;
  name: string;
  category: string;
  status: PoiOperationalStatus;
  highlight: boolean;
  visible: boolean;
  selected: boolean;
  hovered: boolean;
  sortKey: number;
  distanceLabel: string;
}

export interface LocationPoiGeoJsonCollection {
  type: "FeatureCollection";
  features: Array<{
    type: "Feature";
    geometry: {
      type: "Point";
      coordinates: [number, number];
    };
    properties: LocationPoiGeoJsonFeatureProperties;
  }>;
}

function buildCategoryColorExpression(surface: MapSurfaceMode): MapboxExpression {
  const paletteKey = surface === "light" ? "light" : "dark";
  return [
    "match",
    ["get", "category"],
    "Hạ tầng kết nối",
    POI_CATEGORY_COLORS["Hạ tầng kết nối"][paletteKey],
    "Giáo dục & Tiện ích",
    POI_CATEGORY_COLORS["Giáo dục & Tiện ích"][paletteKey],
    "Y tế & Sức khỏe",
    POI_CATEGORY_COLORS["Y tế & Sức khỏe"][paletteKey],
    "Mua sắm & Giải trí",
    POI_CATEGORY_COLORS["Mua sắm & Giải trí"][paletteKey],
    "Công viên & Cảnh quan",
    POI_CATEGORY_COLORS["Công viên & Cảnh quan"][paletteKey],
    "Trung tâm & Hành chính",
    POI_CATEGORY_COLORS["Trung tâm & Hành chính"][paletteKey],
    POI_CATEGORY_COLORS["Trung tâm & Hành chính"][paletteKey],
  ];
}

/** Builds a GeoJSON FeatureCollection for rendering Admin POI catalog markers on Mapbox layers. */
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
 * Idempotently attaches or updates the 2-channel Admin GeoJSON POI layers on a Mapbox map:
 * - Color = 6 POI categories (surface-aware light/dark/satellite palette)
 * - Shape = status (solid OPERATIONAL, bullseye UNDER_CONSTRUCTION, hollow PLANNED)
 */
export function syncPoiCollectionLayers(
  map: MapboxMap,
  data: PoiGeoJsonCollection,
  options: {
    overviewMode?: boolean;
    fromStyleLoad?: boolean;
    surface?: MapSurfaceMode;
  } = {},
): boolean {
  const surface = options.surface ?? "light";
  if (
    !upsertGeoJsonSource(
      map,
      PEER_POIS_SOURCE_ID,
      data,
      options.fromStyleLoad ?? false,
    )
  ) {
    return false;
  }

  const labelPaint = getSurfaceLabelPaint(surface);
  const categoryColorExpr = buildCategoryColorExpression(surface);
  const plannedFill =
    surface === "light"
      ? "rgba(255, 255, 255, 0.85)"
      : "rgba(16, 18, 17, 0.45)";
  const baseRadius: MapboxExpression | number = options.overviewMode
    ? ["case", ["boolean", ["get", "isRegional"], false], 9, 6.2]
    : 5.5;
  const coreRadius: MapboxExpression | number = options.overviewMode
    ? ["case", ["boolean", ["get", "isRegional"], false], 4.8, 3.2]
    : 2.9;

  upsertMapLayer(map, {
    id: PEER_POIS_CIRCLE_LAYER_ID,
    type: "circle",
    source: PEER_POIS_SOURCE_ID,
    paint: {
      "circle-radius": baseRadius,
      "circle-color": [
        "case",
        ["==", ["get", "status"], "PLANNED"],
        plannedFill,
        ["==", ["get", "status"], "UNDER_CONSTRUCTION"],
        labelPaint.cutColor,
        categoryColorExpr,
      ],
      "circle-stroke-width": [
        "case",
        ["==", ["get", "status"], "OPERATIONAL"],
        1.5,
        2.5,
      ],
      "circle-stroke-color": [
        "case",
        ["==", ["get", "status"], "OPERATIONAL"],
        labelPaint.cutColor,
        categoryColorExpr,
      ],
      "circle-opacity": options.overviewMode ? 0.95 : 0.85,
    },
  });

  upsertMapLayer(map, {
    id: PEER_POIS_CORE_LAYER_ID,
    type: "circle",
    source: PEER_POIS_SOURCE_ID,
    filter: ["==", ["get", "status"], "UNDER_CONSTRUCTION"],
    paint: {
      "circle-radius": coreRadius,
      "circle-color": categoryColorExpr,
    },
  });

  upsertMapLayer(map, {
    id: PEER_POIS_LABEL_LAYER_ID,
    type: "symbol",
    source: PEER_POIS_SOURCE_ID,
    minzoom: options.overviewMode ? 12.8 : 14,
    layout: {
      "text-field": ["get", "name"],
      "text-size": 11,
      "text-offset": [0, 1.35],
      "text-anchor": "top",
      "text-max-width": 11,
      "text-allow-overlap": false,
      "text-optional": true,
      "symbol-sort-key": [
        "case",
        ["boolean", ["get", "isRegional"], false],
        0,
        1,
      ],
    },
    paint: {
      "text-color": labelPaint.textColor,
      "text-halo-color": labelPaint.haloColor,
      "text-halo-width": labelPaint.haloWidth,
    },
  });

  return true;
}

/** Builds a GeoJSON FeatureCollection for Public Location POI WebGL layers and 3-tier Semantic Zoom. */
export function buildLocationPoiGeoJsonCollection(
  entries: readonly LocationPoiLayerInput[],
  options?: {
    visibleKeys?: ReadonlySet<string>;
    selectedPoiKey?: string | null;
    hoveredPoiKey?: string | null;
  },
): LocationPoiGeoJsonCollection {
  const features: LocationPoiGeoJsonCollection["features"] = [];

  for (const entry of entries) {
    if (!entry.coordinates) continue;
    const visible = options?.visibleKeys
      ? options.visibleKeys.has(entry.poiKey)
      : true;
    const selected = visible && options?.selectedPoiKey === entry.poiKey;
    const hovered = visible && options?.hoveredPoiKey === entry.poiKey;
    const sortKey = selected ? 0 : hovered ? 1 : entry.highlight ? 2 : 3;

    features.push({
      type: "Feature",
      geometry: {
        type: "Point",
        coordinates: [entry.coordinates.lng, entry.coordinates.lat],
      },
      properties: {
        poiKey: entry.poiKey,
        name: entry.name,
        category: entry.category,
        status: entry.status,
        highlight: entry.highlight,
        visible,
        selected,
        hovered,
        sortKey,
        distanceLabel: entry.distanceLabel?.trim() ?? "",
      },
    });
  }

  return {
    type: "FeatureCollection",
    features,
  };
}

/**
 * Idempotently syncs Public Location POI WebGL layers with 3-tier Semantic Zoom:
 * - zoom < 12.8: names shown only for selected, hovered, or highlight POIs
 * - 12.8 <= zoom < 14.5: names shown for all visible POIs
 * - zoom >= 14.5: `name · distanceLabel` when distanceLabel is available
 */
export function syncLocationPoiLayers(
  map: MapboxMap,
  data: LocationPoiGeoJsonCollection,
  options: {
    surface: MapSurfaceMode;
    fromStyleLoad?: boolean;
  },
): boolean {
  if (
    !upsertGeoJsonSource(
      map,
      LOCATION_POIS_SOURCE_ID,
      data,
      options.fromStyleLoad ?? false,
    )
  ) {
    return false;
  }

  const labelPaint = getSurfaceLabelPaint(options.surface);
  const categoryColorExpr = buildCategoryColorExpression(options.surface);
  const plannedFill =
    options.surface === "light"
      ? "rgba(255, 255, 255, 0.88)"
      : "rgba(16, 18, 17, 0.72)";
  const visibilityOpacity: MapboxExpression = [
    "case",
    ["boolean", ["get", "visible"], true],
    0.96,
    0.18,
  ];

  upsertMapLayer(map, {
    id: LOCATION_POIS_CIRCLE_LAYER_ID,
    type: "circle",
    source: LOCATION_POIS_SOURCE_ID,
    paint: {
      "circle-radius": [
        "case",
        ["boolean", ["get", "selected"], false],
        9.5,
        ["boolean", ["get", "hovered"], false],
        8.5,
        ["boolean", ["get", "highlight"], false],
        7.5,
        6,
      ],
      "circle-color": [
        "case",
        ["==", ["get", "status"], "PLANNED"],
        plannedFill,
        ["==", ["get", "status"], "UNDER_CONSTRUCTION"],
        labelPaint.cutColor,
        categoryColorExpr,
      ],
      "circle-stroke-width": [
        "case",
        ["boolean", ["get", "selected"], false],
        2.6,
        ["==", ["get", "status"], "OPERATIONAL"],
        1.5,
        2.2,
      ],
      "circle-stroke-color": [
        "case",
        ["==", ["get", "status"], "OPERATIONAL"],
        labelPaint.cutColor,
        categoryColorExpr,
      ],
      "circle-opacity": visibilityOpacity,
      "circle-stroke-opacity": visibilityOpacity,
    },
  });

  upsertMapLayer(map, {
    id: LOCATION_POIS_CORE_LAYER_ID,
    type: "circle",
    source: LOCATION_POIS_SOURCE_ID,
    filter: ["==", ["get", "status"], "UNDER_CONSTRUCTION"],
    paint: {
      "circle-radius": [
        "case",
        ["boolean", ["get", "selected"], false],
        4.8,
        ["boolean", ["get", "hovered"], false],
        4.2,
        ["boolean", ["get", "highlight"], false],
        3.7,
        3,
      ],
      "circle-color": categoryColorExpr,
      "circle-opacity": visibilityOpacity,
    },
  });

  const detailedLabelExpr: MapboxExpression = [
    "case",
    [">", ["length", ["get", "distanceLabel"]], 0],
    ["concat", ["get", "name"], " · ", ["get", "distanceLabel"]],
    ["get", "name"],
  ];
  const isActivePoiExpr: MapboxExpression = [
    "any",
    ["boolean", ["get", "selected"], false],
    ["boolean", ["get", "hovered"], false],
  ];

  upsertMapLayer(map, {
    id: LOCATION_POIS_LABEL_LAYER_ID,
    type: "symbol",
    source: LOCATION_POIS_SOURCE_ID,
    filter: ["==", ["get", "visible"], true],
    layout: {
      "text-field": [
        "step",
        ["zoom"],
        [
          "case",
          isActivePoiExpr,
          detailedLabelExpr,
          ["boolean", ["get", "highlight"], false],
          ["get", "name"],
          "",
        ],
        LOCATION_POI_LABEL_ALL_MIN_ZOOM,
        ["case", isActivePoiExpr, detailedLabelExpr, ["get", "name"]],
        LOCATION_POI_LABEL_DETAIL_MIN_ZOOM,
        detailedLabelExpr,
      ],
      "text-size": 11.5,
      "text-offset": [0, 1.15],
      "text-anchor": "top",
      "text-max-width": 12,
      "text-allow-overlap": false,
      "text-optional": true,
      "symbol-sort-key": ["get", "sortKey"],
    },
    paint: {
      "text-color": labelPaint.textColor,
      "text-halo-color": labelPaint.haloColor,
      "text-halo-width": labelPaint.haloWidth,
    },
  });

  return true;
}
