"use client";

import { useEffect, useRef, type RefObject } from "react";

export type MapboxModule = typeof import("mapbox-gl").default;
export type MapboxMap = import("mapbox-gl").Map;

export const DEFAULT_MAP_MIN_ZOOM = 10;
export const DEFAULT_MAP_MAX_ZOOM = 18.5;

export type MapScrollZoomMode = boolean | "pinch-only";

export function getPublicMapboxToken(): string {
  const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim() ?? "";
  return token.startsWith("pk.") ? token : "";
}

interface UseMapboxMapOptions {
  containerRef: RefObject<HTMLDivElement | null>;
  enabled: boolean;
  token: string;
  styleUrl: string;
  center: [number, number];
  zoom: number;
  minZoom?: number;
  maxZoom?: number;
  scrollZoom?: MapScrollZoomMode;
  cooperativeGestures: boolean;
  ariaLabel: string;
  /** Re-initializes the Mapbox instance only when this key changes. */
  initKey: string;
  onMapCreated?: (map: MapboxMap, mapboxgl: MapboxModule) => void;
  onMapLoad?: (map: MapboxMap, mapboxgl: MapboxModule) => void;
  onMapError?: () => void;
  onCleanup?: () => void;
}

/**
 * Shared Mapbox GL lifecycle hook: lazy-loads `mapbox-gl`, initializes the map
 * with ResizeObserver + disposal guards, and syncs style changes without re-creating.
 */
export function useMapboxMap({
  containerRef,
  enabled,
  token,
  styleUrl,
  center,
  zoom,
  minZoom = DEFAULT_MAP_MIN_ZOOM,
  maxZoom = DEFAULT_MAP_MAX_ZOOM,
  scrollZoom = true,
  cooperativeGestures,
  ariaLabel,
  initKey,
  onMapCreated,
  onMapLoad,
  onMapError,
  onCleanup,
}: UseMapboxMapOptions) {
  const mapRef = useRef<MapboxMap | null>(null);
  const mapboxModuleRef = useRef<MapboxModule | null>(null);
  const activeStyleUrlRef = useRef<string>("");

  const latestConfigRef = useRef({
    styleUrl,
    center,
    zoom,
    minZoom,
    maxZoom,
    scrollZoom,
    cooperativeGestures,
    ariaLabel,
    onMapCreated,
    onMapLoad,
    onMapError,
    onCleanup,
  });

  useEffect(() => {
    latestConfigRef.current = {
      styleUrl,
      center,
      zoom,
      minZoom,
      maxZoom,
      scrollZoom,
      cooperativeGestures,
      ariaLabel,
      onMapCreated,
      onMapLoad,
      onMapError,
      onCleanup,
    };
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!enabled || !token || !container) return;

    const config = latestConfigRef.current;
    let disposed = false;
    let didLoad = false;
    let map: MapboxMap | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let removePinchWheelListener: (() => void) | null = null;

    async function init(): Promise<void> {
      try {
        if (import.meta.env.SSR || typeof window === "undefined") return;
        const [mapboxModule] = await Promise.all([
          import("mapbox-gl"),
          import("mapbox-gl/dist/mapbox-gl.css"),
        ]);
        const mapboxgl = mapboxModule.default;
        if (disposed || !container) return;

        mapboxModuleRef.current = mapboxgl;
        activeStyleUrlRef.current = config.styleUrl;

        map = new mapboxgl.Map({
          accessToken: token,
          attributionControl: true,
          center: config.center,
          container,
          cooperativeGestures: config.cooperativeGestures,
          dragRotate: false,
          maxZoom: config.maxZoom,
          minZoom: config.minZoom,
          pitchWithRotate: false,
          scrollZoom: config.scrollZoom === true,
          style: config.styleUrl,
          touchPitch: false,
          zoom: config.zoom,
        });

        if (disposed) {
          map.remove();
          map = null;
          return;
        }

        map.touchZoomRotate.disableRotation();
        map.keyboard.disableRotation();
        mapRef.current = map;
        map.getCanvas().setAttribute("aria-label", config.ariaLabel);
        latestConfigRef.current.onMapCreated?.(map, mapboxgl);

        if (config.scrollZoom === "pinch-only") {
          const activeMap = map;
          const handlePinchWheel = (event: WheelEvent) => {
            if (!event.ctrlKey && !event.metaKey) return;
            event.preventDefault();
            const rect = container.getBoundingClientRect();
            const nextZoom = Math.min(
              config.maxZoom,
              Math.max(config.minZoom, activeMap.getZoom() - event.deltaY * 0.01),
            );
            activeMap.jumpTo({
              zoom: nextZoom,
              around: activeMap.unproject([
                event.clientX - rect.left,
                event.clientY - rect.top,
              ]),
            });
          };
          container.addEventListener("wheel", handlePinchWheel, {
            passive: false,
          });
          removePinchWheelListener = () =>
            container.removeEventListener("wheel", handlePinchWheel);
        }

        map.once("load", () => {
          didLoad = true;
          if (!disposed && map) {
            latestConfigRef.current.onMapLoad?.(map, mapboxgl);
          }
        });

        map.on("error", (event) => {
          if (process.env.NODE_ENV === "development") {
            console.error("[Mapbox] Lỗi bản đồ:", event.error);
          }
          if (!disposed && !didLoad) {
            latestConfigRef.current.onMapError?.();
          }
        });

        if (typeof ResizeObserver !== "undefined") {
          resizeObserver = new ResizeObserver(() => map?.resize());
          resizeObserver.observe(container);
        }
      } catch (error) {
        if (process.env.NODE_ENV === "development") {
          console.error("[Mapbox] Không thể khởi tạo bản đồ:", error);
        }
        if (!disposed) {
          latestConfigRef.current.onMapError?.();
        }
      }
    }

    void init();

    return () => {
      disposed = true;
      removePinchWheelListener?.();
      resizeObserver?.disconnect();
      latestConfigRef.current.onCleanup?.();
      map?.remove();
      mapRef.current = null;
      activeStyleUrlRef.current = "";
    };
  }, [containerRef, enabled, token, initKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !enabled) return;
    if (activeStyleUrlRef.current && activeStyleUrlRef.current !== styleUrl) {
      activeStyleUrlRef.current = styleUrl;
      map.setStyle(styleUrl);
    }
  }, [enabled, styleUrl]);

  return { mapRef, mapboxModuleRef };
}
