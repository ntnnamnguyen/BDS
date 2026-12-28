export type MapboxModule = typeof import("mapbox-gl").default;
export type MapboxMap = import("mapbox-gl").Map;
export type MapboxMarker = import("mapbox-gl").Marker;
export type MapboxPopup = import("mapbox-gl").Popup;
export type MapboxGeoJsonSource = import("mapbox-gl").GeoJSONSource;
export type MapboxGeoJsonData = Parameters<MapboxGeoJsonSource["setData"]>[0];
export type MapboxMouseEvent = import("mapbox-gl").MapMouseEvent;
export type MapboxGeoJsonFeature = import("mapbox-gl").GeoJSONFeature;
export type MapboxLayerMouseEvent = MapboxMouseEvent & {
  features?: MapboxGeoJsonFeature[];
};
export type MapboxExpression = import("mapbox-gl").ExpressionSpecification;
export type MapboxFilter = import("mapbox-gl").FilterSpecification;

export type MapSurfaceMode = "light" | "dark" | "satellite";
export type MapStyleMode = "theme" | "satellite";
export type MapboxStyleKey = "luxury-dark" | "minimal-light" | "satellite";
export type MapScrollZoomMode = boolean | "pinch-only";

export interface MapCoordinates {
  lat: number;
  lng: number;
}

export interface MapSurfaceLabelPaint {
  textColor: string;
  haloColor: string;
  haloWidth: number;
  cutColor: string;
}

export interface MapDashedLineIds {
  sourceId: string;
  lineLayerId: string;
  casingLayerId?: string;
}

export interface MapDashedLinePaint {
  lineColor: string;
  lineWidth?: number;
  dashArray?: [number, number];
  casingColor?: string;
  casingWidth?: number;
}

export interface MapLayerInteractionHandlers {
  onClick?: (event: MapboxLayerMouseEvent) => void;
  onMouseEnter?: (event: MapboxLayerMouseEvent) => void;
  onMouseMove?: (event: MapboxLayerMouseEvent) => void;
  onMouseLeave?: (event: MapboxLayerMouseEvent) => void;
  cursor?: string;
  resetCursor?: () => string;
}

export type UpsertMapLayerSpec =
  | import("mapbox-gl").CircleLayerSpecification
  | import("mapbox-gl").LineLayerSpecification
  | import("mapbox-gl").SymbolLayerSpecification;
