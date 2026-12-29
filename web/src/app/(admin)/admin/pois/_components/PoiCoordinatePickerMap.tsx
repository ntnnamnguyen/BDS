"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Compass,
  Crosshair,
  Layers,
  Loader2,
  MapPin,
  Search,
  ShieldAlert,
} from "lucide-react";
import { toast } from "sonner";

import { MapboxCanvas } from "@/components/map/MapboxCanvas";
import {
  searchPoiPlaceCandidatesAction,
  verifyPoiCoordinateAction,
} from "@/features/pois/actions";
import { roundCoordinate6 } from "@/features/pois/coordinate-quality";
import {
  buildPoiGeoJsonCollection,
  syncPoiCollectionLayers,
} from "@/features/pois/map-layers";
import type {
  MapboxPlaceCandidate,
  PoiCoordinateVerification,
  PoiLandmark,
} from "@/features/pois/schemas";
import { buildCrowFliesLineFeature } from "@/features/projects/location";
import { syncDashedLineLayer } from "@/lib/mapbox/layer-engine";
import { DEFAULT_MAP_STYLE_MODE } from "@/lib/mapbox/styles";
import type {
  MapDashedLineIds,
  MapDashedLinePaint,
  MapStyleMode,
  MapboxMap,
  MapboxMarker,
  MapboxModule,
  MapboxMouseEvent,
} from "@/lib/mapbox/types";
import {
  getPublicMapboxToken,
  useMapSurfaceTheme,
} from "@/lib/mapbox/use-mapbox-engine";

import { parseCoordinatePairInput } from "./poi-map-layers";

const SNAP_LINE_IDS: MapDashedLineIds = {
  sourceId: "poi-picker-snap-line-source",
  lineLayerId: "poi-picker-snap-line",
};

const SNAP_LINE_PAINT: MapDashedLinePaint = {
  lineColor: "#38BDF8",
  lineWidth: 3,
  dashArray: [2, 2],
};

function getStatusPinColor(verification: PoiCoordinateVerification | null): string {
  if (!verification) return "#183930";
  if (verification.status === "RED") return "#DC2626";
  if (verification.status === "YELLOW") return "#D97706";
  return "#15803D";
}

function buildSnapLineData(
  pinCoords: { lat: number; lng: number },
  verification: PoiCoordinateVerification | null,
) {
  const target =
    verification?.snappedLat != null && verification?.snappedLng != null
      ? { lat: verification.snappedLat, lng: verification.snappedLng }
      : null;
  return buildCrowFliesLineFeature(pinCoords, target);
}

export interface PoiCoordinatePickerMapProps {
  lat: number;
  lng: number;
  address: string;
  excludeId?: string;
  existingPois: readonly PoiLandmark[];
  onCoordinatesChange: (lat: number, lng: number) => void;
}

export function PoiCoordinatePickerMap({
  lat,
  lng,
  address,
  excludeId,
  existingPois,
  onCoordinatesChange,
}: PoiCoordinatePickerMapProps) {
  const hasPublicToken = Boolean(getPublicMapboxToken());

  const [styleMode, setStyleMode] = useState<MapStyleMode>(
    DEFAULT_MAP_STYLE_MODE,
  );
  const { styleUrl, surface } = useMapSurfaceTheme(styleMode);
  const [mapReady, setMapReady] = useState(false);
  const [mapError, setMapError] = useState(false);

  const [placeQuery, setPlaceQuery] = useState("");
  const [placeCandidates, setPlaceCandidates] = useState<
    MapboxPlaceCandidate[]
  >([]);
  const [isSearchingPlace, setIsSearchingPlace] = useState(false);

  const [pasteInput, setPasteInput] = useState("");
  const [isVerifying, setIsVerifying] = useState(false);
  const [verification, setVerification] =
    useState<PoiCoordinateVerification | null>(null);

  const mapRef = useRef<MapboxMap | null>(null);
  const mapboxRef = useRef<MapboxModule | null>(null);
  const dragMarkerRef = useRef<MapboxMarker | null>(null);
  const dragMarkerColorRef = useRef<string>("#183930");
  const snapMarkerRef = useRef<MapboxMarker | null>(null);
  const cleanupFnsRef = useRef<Array<() => void>>([]);
  const onCoordinatesChangeRef = useRef(onCoordinatesChange);
  const surfaceRef = useRef(surface);
  const latestStateRef = useRef({
    lat,
    lng,
    verification,
  });

  useEffect(() => {
    onCoordinatesChangeRef.current = onCoordinatesChange;
  }, [onCoordinatesChange]);

  useEffect(() => {
    surfaceRef.current = surface;
  }, [surface]);

  const peerGeoJson = useMemo(
    () => buildPoiGeoJsonCollection(existingPois, excludeId),
    [existingPois, excludeId],
  );
  const peerGeoJsonRef = useRef(peerGeoJson);

  useEffect(() => {
    peerGeoJsonRef.current = peerGeoJson;
  }, [peerGeoJson]);

  useEffect(() => {
    latestStateRef.current = { lat, lng, verification };
  }, [lat, lng, verification]);

  const recreateDragMarker = (
    map: MapboxMap,
    mapboxgl: MapboxModule,
    coords: { lat: number; lng: number },
    color: string,
  ) => {
    dragMarkerRef.current?.remove();
    dragMarkerColorRef.current = color;
    const marker = new mapboxgl.Marker({ color, draggable: true })
      .setLngLat([coords.lng, coords.lat])
      .addTo(map);
    marker.on("dragend", () => {
      const next = marker.getLngLat();
      setVerification(null);
      onCoordinatesChangeRef.current(
        roundCoordinate6(next.lat),
        roundCoordinate6(next.lng),
      );
    });
    dragMarkerRef.current = marker;
  };

  const syncSnapMarker = (
    map: MapboxMap,
    mapboxgl: MapboxModule,
    nextVerification: PoiCoordinateVerification | null,
  ) => {
    snapMarkerRef.current?.remove();
    snapMarkerRef.current = null;
    if (
      nextVerification?.snappedLat == null ||
      nextVerification?.snappedLng == null
    ) {
      return;
    }

    const el = document.createElement("div");
    el.style.width = "13px";
    el.style.height = "13px";
    el.style.borderRadius = "9999px";
    el.style.background = "#38BDF8";
    el.style.border = "2px solid #0F172A";
    el.title = `Mapbox Snap: ${nextVerification.waypointName || "Mặt đường"} (${nextVerification.snapDistanceMeters ?? "?"}m)`;

    snapMarkerRef.current = new mapboxgl.Marker({ element: el })
      .setLngLat([nextVerification.snappedLng, nextVerification.snappedLat])
      .addTo(map);
  };

  useEffect(() => {
    const map = mapRef.current;
    const mapboxgl = mapboxRef.current;
    if (!map || !mapboxgl || !mapReady) return;

    const validLat = Number.isFinite(lat) ? lat : 21.0288;
    const validLng = Number.isFinite(lng) ? lng : 105.8525;
    const targetColor = getStatusPinColor(verification);

    if (!dragMarkerRef.current || dragMarkerColorRef.current !== targetColor) {
      recreateDragMarker(
        map,
        mapboxgl,
        { lat: validLat, lng: validLng },
        targetColor,
      );
    } else {
      dragMarkerRef.current.setLngLat([validLng, validLat]);
    }

    syncSnapMarker(map, mapboxgl, verification);
    syncDashedLineLayer(
      map,
      SNAP_LINE_IDS,
      buildSnapLineData({ lat: validLat, lng: validLng }, verification),
      SNAP_LINE_PAINT,
    );
  }, [lat, lng, verification, mapReady]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !mapReady) return;
    syncPoiCollectionLayers(map, peerGeoJson, { surface });
  }, [peerGeoJson, mapReady, surface]);

  const handleMapCreated = (map: MapboxMap, mapboxgl: MapboxModule) => {
    mapRef.current = map;
    mapboxRef.current = mapboxgl;
    map.addControl(
      new mapboxgl.NavigationControl({ showCompass: false }),
      "top-right",
    );

    const handleMapClick = (event: MapboxMouseEvent) => {
      const nextLat = roundCoordinate6(event.lngLat.lat);
      const nextLng = roundCoordinate6(event.lngLat.lng);
      setVerification(null);
      onCoordinatesChangeRef.current(nextLat, nextLng);
    };

    map.on("click", handleMapClick);
    cleanupFnsRef.current = [() => map.off("click", handleMapClick)];
  };

  const handleStyleReady = (map: MapboxMap, mapboxgl: MapboxModule) => {
    setMapReady(true);
    const current = latestStateRef.current;
    syncPoiCollectionLayers(map, peerGeoJsonRef.current, {
      fromStyleLoad: true,
      surface: surfaceRef.current,
    });
    syncDashedLineLayer(
      map,
      SNAP_LINE_IDS,
      buildSnapLineData(
        { lat: current.lat, lng: current.lng },
        current.verification,
      ),
      SNAP_LINE_PAINT,
      true,
    );
    recreateDragMarker(
      map,
      mapboxgl,
      { lat: current.lat, lng: current.lng },
      getStatusPinColor(current.verification),
    );
    syncSnapMarker(map, mapboxgl, current.verification);
  };

  const handleCleanup = () => {
    for (const cleanup of cleanupFnsRef.current) cleanup();
    cleanupFnsRef.current = [];
    dragMarkerRef.current?.remove();
    dragMarkerRef.current = null;
    snapMarkerRef.current?.remove();
    snapMarkerRef.current = null;
    mapRef.current = null;
    mapboxRef.current = null;
    setMapReady(false);
  };

  const flyToCoords = (targetLat: number, targetLng: number, zoom = 16.5) => {
    mapRef.current?.flyTo({
      center: [targetLng, targetLat],
      zoom,
      essential: true,
    });
  };

  const handleApplyPaste = () => {
    const parsed = parseCoordinatePairInput(pasteInput);
    if (!parsed) {
      toast.error("Định dạng không hợp lệ. Ví dụ: 21.028812, 105.852534");
      return;
    }
    setVerification(null);
    onCoordinatesChange(parsed.lat, parsed.lng);
    setPasteInput("");
    flyToCoords(parsed.lat, parsed.lng, 16.8);
    toast.success("Đã áp dụng tọa độ mới lên bản đồ.");
  };

  const handleSearchPlace = async () => {
    const query = placeQuery.trim();
    if (query.length < 2) {
      toast.info("Nhập ít nhất 2 ký tự để tìm khu vực.");
      return;
    }
    setIsSearchingPlace(true);
    try {
      const result = await searchPoiPlaceCandidatesAction({ query });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      setPlaceCandidates(result.data);
      if (result.data.length === 0) {
        toast.info("Không tìm thấy vị trí phù hợp trên Mapbox.");
      } else {
        const first = result.data[0]!;
        flyToCoords(first.lat, first.lng, 15.8);
      }
    } finally {
      setIsSearchingPlace(false);
    }
  };

  const handleVerifySnap = async () => {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
      toast.error("Vui lòng nhập tọa độ Lat/Lng hợp lệ trước khi kiểm tra.");
      return;
    }
    setIsVerifying(true);
    try {
      const result = await verifyPoiCoordinateAction({
        lat,
        lng,
        excludeId,
        address: address.trim() || null,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      setVerification(result.data);
      if (mapRef.current && mapboxRef.current) {
        recreateDragMarker(
          mapRef.current,
          mapboxRef.current,
          { lat, lng },
          getStatusPinColor(result.data),
        );
      }
    } finally {
      setIsVerifying(false);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="text-xs font-bold uppercase tracking-wider text-slate-600">
          Bản đồ chọn ghim &amp; kiểm định Snap
        </div>
        <div className="flex items-center gap-1.5">
          <button
            type="button"
            onClick={() => flyToCoords(lat, lng, 16.8)}
            disabled={!hasPublicToken || !mapReady}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <Crosshair size={12} aria-hidden="true" />
            Về ghim
          </button>
          <button
            type="button"
            onClick={() =>
              setStyleMode((prev) => (prev === "theme" ? "satellite" : "theme"))
            }
            disabled={!hasPublicToken}
            aria-pressed={styleMode === "satellite"}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            <Layers size={12} aria-hidden="true" />
            {styleMode === "satellite" ? "Vệ tinh" : "Bản đồ"}
          </button>
        </div>
      </div>

      {/* Tìm nhanh địa danh để pan bản đồ */}
      <div className="space-y-1.5">
        <div className="flex gap-1.5">
          <div className="relative flex-1">
            <Search
              size={14}
              aria-hidden="true"
              className="pointer-events-none absolute left-2.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="text"
              value={placeQuery}
              onChange={(event) => setPlaceQuery(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  void handleSearchPlace();
                }
              }}
              placeholder="Nhảy nhanh tới đường, khu đô thị, dự án..."
              className="w-full rounded-lg border border-slate-300 bg-white py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1F3A32] focus:outline-none"
            />
          </div>
          <button
            type="button"
            onClick={() => void handleSearchPlace()}
            disabled={isSearchingPlace}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
          >
            {isSearchingPlace ? (
              <Loader2 size={13} className="animate-spin" aria-hidden="true" />
            ) : (
              <Compass size={13} aria-hidden="true" />
            )}
            Tìm vị trí
          </button>
        </div>

        {placeCandidates.length > 0 && (
          <div className="flex flex-wrap gap-1">
            {placeCandidates.map((cand) => (
              <button
                key={cand.id}
                type="button"
                onClick={() => flyToCoords(cand.lat, cand.lng, 16.2)}
                className="max-w-full truncate rounded border border-slate-200 bg-slate-50 px-2 py-0.5 text-[11px] text-slate-700 hover:bg-slate-100 cursor-pointer"
                title={cand.placeName}
              >
                {cand.placeName}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Khung bản đồ Mapbox */}
      {hasPublicToken && !mapError ? (
        <div
          className={`relative h-[280px] sm:h-[320px] w-full overflow-hidden rounded-lg border border-slate-300 ${
            surface === "light" ? "bg-slate-100" : "bg-slate-900"
          }`}
        >
          <MapboxCanvas
            initKey="admin-poi-coordinate-picker"
            styleUrl={styleUrl}
            center={[lng, lat]}
            zoom={16.2}
            minZoom={9}
            maxZoom={19}
            ariaLabel="Bản đồ chọn tọa độ POI"
            onMapCreated={handleMapCreated}
            onStyleReady={handleStyleReady}
            onMapError={() => setMapError(true)}
            onCleanup={handleCleanup}
            className="h-full w-full"
          >
            <div className="pointer-events-none absolute bottom-2 left-2 rounded bg-slate-950/80 px-2 py-1 text-[11px] text-slate-100">
              Click bản đồ hoặc kéo ghim để đặt đúng cổng vào ô tô
            </div>
          </MapboxCanvas>
        </div>
      ) : (
        <div className="flex h-[160px] items-center justify-center rounded-lg border border-dashed border-slate-300 bg-slate-50 p-4 text-center text-xs text-slate-500">
          Chưa cấu hình{" "}
          <code className="mx-1 font-mono">NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN</code>{" "}
          hợp lệ để hiển thị nền bản đồ. Bạn vẫn có thể dán tọa độ và kiểm tra
          bằng ô bên dưới.
        </div>
      )}

      {/* Dán tọa độ Google Maps & Kiểm tra Snap */}
      <div className="flex flex-wrap items-center gap-1.5">
        <input
          type="text"
          value={pasteInput}
          onChange={(event) => setPasteInput(event.target.value)}
          placeholder="Dán lat, lng từ Google Maps (VD: 21.0288, 105.8525)"
          className="min-w-[200px] flex-1 rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 font-mono text-xs text-slate-900 placeholder:font-sans placeholder:text-slate-400 focus:border-[#1F3A32] focus:outline-none"
        />
        <button
          type="button"
          onClick={handleApplyPaste}
          className="rounded-lg border border-slate-300 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          Áp dụng
        </button>
        <button
          type="button"
          onClick={() => void handleVerifySnap()}
          disabled={isVerifying}
          className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F3A32] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#162B25] disabled:opacity-50 cursor-pointer"
        >
          {isVerifying ? (
            <Loader2 size={13} className="animate-spin" aria-hidden="true" />
          ) : (
            <MapPin size={13} aria-hidden="true" />
          )}
          Kiểm tra Snap
        </button>
      </div>

      {/* Kết quả kiểm định */}
      {verification && (
        <div
          className={`rounded-lg border p-3 text-xs space-y-2 ${
            verification.status === "RED"
              ? "border-red-200 bg-red-50/70"
              : verification.status === "YELLOW"
                ? "border-amber-200 bg-amber-50/70"
                : "border-emerald-200 bg-emerald-50/70"
          }`}
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="inline-flex items-center gap-1.5 font-bold text-slate-900">
              {verification.status === "GREEN" && (
                <CheckCircle2
                  size={14}
                  className="text-emerald-700"
                  aria-hidden="true"
                />
              )}
              {verification.status === "YELLOW" && (
                <AlertTriangle
                  size={14}
                  className="text-amber-700"
                  aria-hidden="true"
                />
              )}
              {verification.status === "RED" && (
                <ShieldAlert
                  size={14}
                  className="text-red-700"
                  aria-hidden="true"
                />
              )}
              Kiểm định: {verification.status}
            </span>
            <span className="font-mono text-[11px] text-slate-600">
              {verification.routingSource === "mapbox"
                ? "Mapbox Matrix live"
                : "Ước tính nội bộ"}
            </span>
          </div>

          <div className="grid grid-cols-2 gap-x-3 gap-y-1 text-[11px] text-slate-700">
            <div>
              Snap mặt đường:{" "}
              <strong className="font-mono tabular-nums">
                {verification.snapDistanceMeters != null
                  ? `${verification.snapDistanceMeters} m`
                  : "—"}
              </strong>
            </div>
            <div>
              Đường snap:{" "}
              <strong>{verification.waypointName || "—"}</strong>
            </div>
            <div>
              POI gần nhất:{" "}
              <strong>
                {verification.nearestPeer
                  ? `${verification.nearestPeer.name} (${verification.nearestPeer.distanceMeters}m)`
                  : "—"}
              </strong>
            </div>
            <div>
              Detour tối đa:{" "}
              <strong className="font-mono tabular-nums">
                {verification.maxDetourRatio ?? "—"}
              </strong>
            </div>
          </div>

          {verification.flags.length > 0 && (
            <ul className="space-y-1 border-t border-slate-200/70 pt-1.5 text-[11px]">
              {verification.flags.map((flag) => (
                <li
                  key={flag.code}
                  className={
                    flag.level === "RED"
                      ? "font-medium text-red-700"
                      : "text-amber-800"
                  }
                >
                  • [{flag.level}] {flag.message}
                </li>
              ))}
            </ul>
          )}

          {verification.anchorMetrics.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-0.5 text-[11px]">
              {verification.anchorMetrics.map((anchor) => (
                <span
                  key={anchor.anchorSlug}
                  className="rounded border border-slate-200 bg-white px-2 py-0.5 font-mono tabular-nums text-slate-700"
                >
                  {anchor.anchorName}:{" "}
                  {anchor.durationMinutes != null
                    ? `${anchor.durationMinutes}p`
                    : "NULL"}
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
