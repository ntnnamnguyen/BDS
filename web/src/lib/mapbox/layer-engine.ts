import type { LayoutSpecification, PaintSpecification } from "mapbox-gl";

import type {
  MapDashedLineIds,
  MapDashedLinePaint,
  MapLayerInteractionHandlers,
  MapboxGeoJsonData,
  MapboxGeoJsonSource,
  MapboxLayerMouseEvent,
  MapboxMap,
  UpsertMapLayerSpec,
} from "@/lib/mapbox/types";

type PaintPropertyKey = keyof PaintSpecification;
type LayoutPropertyKey = keyof LayoutSpecification;

export function upsertGeoJsonSource(
  map: MapboxMap,
  sourceId: string,
  data: MapboxGeoJsonData,
  fromStyleLoad = false,
): boolean {
  const existing = map.getSource(sourceId);
  if (existing && "setData" in existing) {
    (existing as MapboxGeoJsonSource).setData(data);
    return true;
  }

  if (!fromStyleLoad && !map.isStyleLoaded()) {
    return false;
  }

  map.addSource(sourceId, { type: "geojson", data });
  return true;
}

export function upsertMapLayer(
  map: MapboxMap,
  spec: UpsertMapLayerSpec,
  beforeId?: string,
): boolean {
  if (!map.getLayer(spec.id)) {
    map.addLayer(spec, beforeId);
    return true;
  }

  if (spec.paint) {
    for (const [key, value] of Object.entries(spec.paint)) {
      if (value === undefined) continue;
      map.setPaintProperty(
        spec.id,
        key as PaintPropertyKey,
        value as PaintSpecification[PaintPropertyKey],
      );
    }
  }

  if (spec.layout) {
    for (const [key, value] of Object.entries(spec.layout)) {
      if (value === undefined) continue;
      map.setLayoutProperty(
        spec.id,
        key as LayoutPropertyKey,
        value as LayoutSpecification[LayoutPropertyKey],
      );
    }
  }

  if (spec.filter !== undefined) {
    map.setFilter(spec.id, spec.filter);
  }

  if (spec.minzoom !== undefined || spec.maxzoom !== undefined) {
    map.setLayerZoomRange(spec.id, spec.minzoom ?? 0, spec.maxzoom ?? 24);
  }

  return true;
}

export function syncDashedLineLayer(
  map: MapboxMap,
  ids: MapDashedLineIds,
  data: MapboxGeoJsonData,
  paint: MapDashedLinePaint,
  fromStyleLoad = false,
): boolean {
  if (!upsertGeoJsonSource(map, ids.sourceId, data, fromStyleLoad)) {
    return false;
  }

  if (ids.casingLayerId && paint.casingColor) {
    upsertMapLayer(map, {
      id: ids.casingLayerId,
      type: "line",
      source: ids.sourceId,
      layout: { "line-cap": "round", "line-join": "round" },
      paint: {
        "line-color": paint.casingColor,
        "line-width": paint.casingWidth ?? 4.5,
      },
    });
  }

  upsertMapLayer(map, {
    id: ids.lineLayerId,
    type: "line",
    source: ids.sourceId,
    layout: { "line-cap": "round", "line-join": "round" },
    paint: {
      "line-color": paint.lineColor,
      "line-width": paint.lineWidth ?? 2.5,
      "line-dasharray": paint.dashArray ?? [2, 2],
    },
  });

  return true;
}

export function bindLayerInteractions(
  map: MapboxMap,
  layerIds: string | readonly string[],
  handlers: MapLayerInteractionHandlers,
): () => void {
  const ids = typeof layerIds === "string" ? [layerIds] : layerIds;
  const cleanups: Array<() => void> = [];
  const activeCursor = handlers.cursor ?? "pointer";
  const hasPointerHandlers = Boolean(
    handlers.onClick || handlers.onMouseEnter || handlers.onMouseMove,
  );

  for (const layerId of ids) {
    if (handlers.onClick) {
      const listener = (event: MapboxLayerMouseEvent) => {
        handlers.onClick?.(event);
      };
      map.on("click", layerId, listener);
      cleanups.push(() => map.off("click", layerId, listener));
    }

    if (handlers.onMouseMove) {
      const listener = (event: MapboxLayerMouseEvent) => {
        handlers.onMouseMove?.(event);
      };
      map.on("mousemove", layerId, listener);
      cleanups.push(() => map.off("mousemove", layerId, listener));
    }

    if (handlers.onMouseEnter || hasPointerHandlers) {
      const listener = (event: MapboxLayerMouseEvent) => {
        if (hasPointerHandlers) {
          map.getCanvas().style.cursor = activeCursor;
        }
        handlers.onMouseEnter?.(event);
      };
      map.on("mouseenter", layerId, listener);
      cleanups.push(() => map.off("mouseenter", layerId, listener));
    }

    if (handlers.onMouseLeave || hasPointerHandlers) {
      const listener = (event: MapboxLayerMouseEvent) => {
        map.getCanvas().style.cursor = handlers.resetCursor
          ? handlers.resetCursor()
          : "";
        handlers.onMouseLeave?.(event);
      };
      map.on("mouseleave", layerId, listener);
      cleanups.push(() => map.off("mouseleave", layerId, listener));
    }
  }

  return () => {
    for (const cleanup of cleanups) cleanup();
  };
}
