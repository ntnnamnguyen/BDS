"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { Globe2, Layers, MapPin, Maximize2, Pencil, Plus } from "lucide-react";

import { MapboxCanvas } from "@/components/map/MapboxCanvas";
import { PoiStatusDot } from "@/features/pois/components/PoiStatusDot";
import { roundCoordinate6 } from "@/features/pois/coordinate-quality";
import {
  buildPoiGeoJsonCollection,
  PEER_POIS_CIRCLE_LAYER_ID,
  PEER_POIS_CORE_LAYER_ID,
  syncPoiCollectionLayers,
} from "@/features/pois/map-layers";
import type { PoiLandmark } from "@/features/pois/schemas";
import {
  POI_STATUS_META,
  resolvePoiCategoryColor,
} from "@/features/pois/visuals";
import { HANOI_DEFAULT_VIEWPORT } from "@/features/projects/location";
import { fitCoordinatesBounds } from "@/lib/mapbox/camera";
import { bindLayerInteractions } from "@/lib/mapbox/layer-engine";
import { DEFAULT_MAP_STYLE_MODE } from "@/lib/mapbox/styles";
import type {
  MapStyleMode,
  MapboxMap,
  MapboxModule,
  MapboxMouseEvent,
} from "@/lib/mapbox/types";
import {
  getPublicMapboxToken,
  useMapSurfaceTheme,
} from "@/lib/mapbox/use-mapbox-engine";

export interface PoiOverviewMapProps {
  pois: readonly PoiLandmark[];
  canWrite: boolean;
  onEditPoi: (poi: PoiLandmark) => void;
  onCreateAtCoords: (lat: number, lng: number) => void;
}

export function PoiOverviewMap({
  pois,
  canWrite,
  onEditPoi,
  onCreateAtCoords,
}: PoiOverviewMapProps) {
  const hasPublicToken = Boolean(getPublicMapboxToken());
  const [styleMode, setStyleMode] = useState<MapStyleMode>(
    DEFAULT_MAP_STYLE_MODE,
  );
  const { styleUrl, surface } = useMapSurfaceTheme(styleMode);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState(false);
  const [placeMode, setPlaceMode] = useState(false);
  const [selectedPoiId, setSelectedPoiId] = useState<string | null>(null);

  const mapRef = useRef<MapboxMap | null>(null);
  const mapboxRef = useRef<MapboxModule | null>(null);
  const cleanupFnsRef = useRef<Array<() => void>>([]);
  const placeModeRef = useRef(placeMode);
  const canWriteRef = useRef(canWrite);
  const onCreateAtCoordsRef = useRef(onCreateAtCoords);
  const surfaceRef = useRef(surface);

  useEffect(() => {
    placeModeRef.current = placeMode;
  }, [placeMode]);

  useEffect(() => {
    canWriteRef.current = canWrite;
  }, [canWrite]);

  useEffect(() => {
    onCreateAtCoordsRef.current = onCreateAtCoords;
  }, [onCreateAtCoords]);

  useEffect(() => {
    surfaceRef.current = surface;
  }, [surface]);

  const geoJson = useMemo(() => buildPoiGeoJsonCollection(pois), [pois]);
  const geoJsonRef = useRef(geoJson);
  useEffect(() => {
    geoJsonRef.current = geoJson;
  }, [geoJson]);

  const selectedPoi = useMemo(
    () => pois.find((poi) => poi.id === selectedPoiId) ?? null,
    [pois, selectedPoiId],
  );

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    syncPoiCollectionLayers(map, geoJson, { overviewMode: true, surface });
  }, [geoJson, mapReady, surface]);

  const handleFitAllPois = () => {
    const map = mapRef.current;
    if (!map || pois.length === 0) return;
    fitCoordinatesBounds(map, mapboxRef.current, pois, {
      padding: 48,
      maxZoom: 15.5,
      singlePointZoom: 15,
      duration: 550,
    });
  };

  const handleMapCreated = (map: MapboxMap, mapboxgl: MapboxModule) => {
    mapRef.current = map;
    mapboxRef.current = mapboxgl;
    map.addControl(
      new mapboxgl.NavigationControl({ showCompass: false }),
      "top-right",
    );

    const unbindPoiLayers = bindLayerInteractions(
      map,
      [PEER_POIS_CIRCLE_LAYER_ID, PEER_POIS_CORE_LAYER_ID],
      {
        onClick: (event) => {
          const id = event.features?.[0]?.properties?.id;
          if (typeof id === "string" && id) {
            setSelectedPoiId(id);
          }
        },
        resetCursor: () => (placeModeRef.current ? "crosshair" : ""),
      },
    );

    const handleMapClick = (event: MapboxMouseEvent) => {
      const hitLayers = [PEER_POIS_CIRCLE_LAYER_ID, PEER_POIS_CORE_LAYER_ID].filter(
        (layerId) => Boolean(map.getLayer(layerId)),
      );
      const hits =
        hitLayers.length > 0
          ? map.queryRenderedFeatures(event.point, { layers: hitLayers })
          : [];
      if (hits.length > 0) return;

      if (canWriteRef.current && placeModeRef.current) {
        setPlaceMode(false);
        onCreateAtCoordsRef.current(
          roundCoordinate6(event.lngLat.lat),
          roundCoordinate6(event.lngLat.lng),
        );
      } else {
        setSelectedPoiId(null);
      }
    };

    map.on("click", handleMapClick);
    cleanupFnsRef.current = [
      unbindPoiLayers,
      () => map.off("click", handleMapClick),
    ];
  };

  const handleStyleReady = (map: MapboxMap) => {
    setMapReady(true);
    syncPoiCollectionLayers(map, geoJsonRef.current, {
      overviewMode: true,
      fromStyleLoad: true,
      surface: surfaceRef.current,
    });
  };

  const handleCleanup = () => {
    for (const cleanup of cleanupFnsRef.current) cleanup();
    cleanupFnsRef.current = [];
    mapRef.current = null;
    mapboxRef.current = null;
    setMapReady(false);
  };

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    map.getCanvas().style.cursor = placeMode ? "crosshair" : "";
  }, [placeMode, mapReady]);

  if (!hasPublicToken || mapError) {
    return (
      <div className="rounded-xl border border-dashed border-slate-300 bg-white p-10 text-center text-sm text-slate-500">
        Chưa cấu hình{" "}
        <code className="font-mono">NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN</code> hợp
        lệ để hiển thị bản đồ tổng quan.
      </div>
    );
  }

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 shadow-xs">
        <div className="flex flex-wrap items-center gap-3 text-xs text-slate-600">
          <span className="inline-flex items-center gap-1.5">
            <PoiStatusDot status="OPERATIONAL" color="#475569" size={12} />
            Hiện hữu
          </span>
          <span className="inline-flex items-center gap-1.5">
            <PoiStatusDot
              status="UNDER_CONSTRUCTION"
              color="#475569"
              size={12}
            />
            Đang thi công
          </span>
          <span className="inline-flex items-center gap-1.5">
            <PoiStatusDot status="PLANNED" color="#475569" size={12} />
            Quy hoạch
          </span>
          <span className="text-slate-300">|</span>
          <span className="text-slate-500">
            Màu theo 6 nhóm · Chấm lớn hơn = Regional
          </span>
          <span className="font-mono text-slate-400">
            ({pois.length} điểm)
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {canWrite && (
            <button
              type="button"
              onClick={() => setPlaceMode((prev) => !prev)}
              className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                placeMode
                  ? "bg-amber-600 text-white"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              <Plus size={14} aria-hidden="true" />
              {placeMode
                ? "Đang bật: Click vùng trống để thêm POI"
                : "Chấm thêm trên bản đồ"}
            </button>
          )}
          <button
            type="button"
            onClick={handleFitAllPois}
            disabled={!mapReady || pois.length === 0}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <Maximize2 size={13} aria-hidden="true" />
            Khớp toàn bộ
          </button>
          <button
            type="button"
            onClick={() =>
              setStyleMode((prev) => (prev === "theme" ? "satellite" : "theme"))
            }
            aria-pressed={styleMode === "satellite"}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <Layers size={13} aria-hidden="true" />
            {styleMode === "satellite" ? "Vệ tinh" : "Bản đồ"}
          </button>
        </div>
      </div>

      <div
        className={`relative h-[540px] w-full overflow-hidden rounded-xl border border-slate-200 shadow-xs ${
          surface === "light" ? "bg-slate-100" : "bg-slate-900"
        }`}
      >
        <MapboxCanvas
          initKey="admin-poi-overview-map"
          styleUrl={styleUrl}
          center={[HANOI_DEFAULT_VIEWPORT.lng, HANOI_DEFAULT_VIEWPORT.lat]}
          zoom={HANOI_DEFAULT_VIEWPORT.zoom}
          minZoom={9}
          maxZoom={19}
          ariaLabel="Bản đồ tổng quan kho địa điểm POI"
          onMapCreated={handleMapCreated}
          onStyleReady={handleStyleReady}
          onMapError={() => setMapError(true)}
          onCleanup={handleCleanup}
          className="h-full w-full"
        >
          {selectedPoi && (
            <div className="absolute bottom-3 left-3 right-3 sm:right-auto sm:max-w-md z-10 rounded-lg border border-slate-200 bg-white/95 p-3 shadow-md backdrop-blur-xs">
              <div className="flex items-start justify-between gap-2">
                <div>
                  <div className="flex flex-wrap items-center gap-1.5">
                    <PoiStatusDot
                      status={selectedPoi.status}
                      color={resolvePoiCategoryColor(selectedPoi.category, false)}
                      size={12}
                    />
                    <span className="text-sm font-bold text-slate-900">
                      {selectedPoi.name}
                    </span>
                    {selectedPoi.status !== "OPERATIONAL" && (
                      <span
                        className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[10px] font-semibold ${POI_STATUS_META[selectedPoi.status].adminBadgeClass}`}
                      >
                        {POI_STATUS_META[selectedPoi.status].label}
                      </span>
                    )}
                    {selectedPoi.isRegional && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[10px] font-semibold text-amber-800">
                        <Globe2 size={10} aria-hidden="true" />
                        Regional
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs text-slate-600">
                    {selectedPoi.category}
                  </div>
                </div>
                {canWrite && (
                  <button
                    type="button"
                    onClick={() => onEditPoi(selectedPoi)}
                    className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-[#1F3A32] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#162B25] cursor-pointer"
                  >
                    <Pencil size={12} aria-hidden="true" />
                    Sửa POI
                  </button>
                )}
              </div>
              <div className="mt-1.5 flex items-center gap-1 font-mono text-[11px] text-slate-500">
                <MapPin size={12} aria-hidden="true" />
                {selectedPoi.lat.toFixed(6)}, {selectedPoi.lng.toFixed(6)}
              </div>
              {selectedPoi.address && (
                <div className="mt-1 text-xs text-slate-600">
                  {selectedPoi.address}
                </div>
              )}
            </div>
          )}
        </MapboxCanvas>
      </div>
    </div>
  );
}
