"use client";

import { useTheme } from "next-themes";
import {
  useEffect,
  useRef,
  useSyncExternalStore,
  type RefObject,
} from "react";

import {
  DEFAULT_MAP_MAX_ZOOM,
  DEFAULT_MAP_MIN_ZOOM,
} from "@/lib/mapbox/camera";
import {
  resolveMapStyleKey,
  resolveMapStyleUrl,
  resolveMapSurface,
} from "@/lib/mapbox/styles";
import type {
  MapScrollZoomMode,
  MapStyleMode,
  MapSurfaceMode,
  MapboxMap,
  MapboxModule,
  MapboxStyleKey,
} from "@/lib/mapbox/types";
import { useHasMounted } from "@/lib/use-has-mounted";

export function getPublicMapboxToken(): string {
  const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim() ?? "";
  return token.startsWith("pk.") ? token : "";
}

function readDocumentDarkState(): boolean {
  if (typeof document === "undefined") return false;
  const root = document.documentElement;
  return (
    root.classList.contains("dark") ||
    root.getAttribute("data-theme") === "dark"
  );
}

function subscribeDocumentTheme(callback: () => void): () => void {
  if (typeof document === "undefined" || typeof MutationObserver === "undefined") {
    return () => {};
  }
  const observer = new MutationObserver(callback);
  observer.observe(document.documentElement, {
    attributes: true,
    attributeFilter: ["class", "data-theme"],
  });
  return () => observer.disconnect();
}

export function useMapSurfaceTheme(styleMode: MapStyleMode): {
  isDarkTheme: boolean;
  styleKey: MapboxStyleKey;
  styleUrl: string;
  surface: MapSurfaceMode;
} {
  const { resolvedTheme } = useTheme();
  const hasMounted = useHasMounted();
  const domIsDark = useSyncExternalStore(
    subscribeDocumentTheme,
    readDocumentDarkState,
    () => false,
  );
  const isDarkTheme = hasMounted
    ? resolvedTheme === "dark" || (resolvedTheme === undefined && domIsDark)
    : false;

  return {
    isDarkTheme,
    styleKey: resolveMapStyleKey(styleMode, isDarkTheme),
    styleUrl: resolveMapStyleUrl(styleMode, isDarkTheme),
    surface: resolveMapSurface(styleMode, isDarkTheme),
  };
}

export interface UseMapboxEngineOptions {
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
  onStyleReady?: (map: MapboxMap, mapboxgl: MapboxModule) => void;
  onMapLoad?: (map: MapboxMap, mapboxgl: MapboxModule) => void;
  onMapError?: () => void;
  onCleanup?: () => void;
}

/**
 * Shared Mapbox GL lifecycle hook: lazy-loads `mapbox-gl`, initializes the map
 * with ResizeObserver + disposal guards, rehydrates style layers via `onStyleReady`,
 * and syncs style changes without re-creating the map instance.
 */
export function useMapboxEngine({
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
  onStyleReady,
  onMapLoad,
  onMapError,
  onCleanup,
}: UseMapboxEngineOptions) {
  const mapRef = useRef<MapboxMap | null>(null);
  const mapboxModuleRef = useRef<MapboxModule | null>(null);
  const activeStyleUrlRef = useRef<string>("");
  const styleReadyFiredRef = useRef(false);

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
    onStyleReady,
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
      onStyleReady,
      onMapLoad,
      onMapError,
      onCleanup,
    };
  });

  useEffect(() => {
    const container = containerRef.current;
    if (!enabled || !token || !container) return;

    let disposed = false;
    let didLoad = false;
    let map: MapboxMap | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let removePinchWheelListener: (() => void) | null = null;
    let handleStyleLoad: (() => void) | null = null;

    styleReadyFiredRef.current = false;

    async function init(): Promise<void> {
      try {
        if (import.meta.env.SSR || typeof window === "undefined") return;
        const [mapboxModule] = await Promise.all([
          import("mapbox-gl"),
          import("mapbox-gl/dist/mapbox-gl.css"),
        ]);
        const mapboxgl = mapboxModule.default;
        if (disposed || !container) return;

        const currentConfig = latestConfigRef.current;
        mapboxModuleRef.current = mapboxgl;
        activeStyleUrlRef.current = currentConfig.styleUrl;

        map = new mapboxgl.Map({
          accessToken: token,
          attributionControl: true,
          center: currentConfig.center,
          container,
          cooperativeGestures: currentConfig.cooperativeGestures,
          dragRotate: false,
          maxZoom: currentConfig.maxZoom,
          minZoom: currentConfig.minZoom,
          pitchWithRotate: false,
          scrollZoom: currentConfig.scrollZoom === true,
          style: currentConfig.styleUrl,
          touchPitch: false,
          zoom: currentConfig.zoom,
        });

        if (disposed) {
          map.remove();
          map = null;
          return;
        }

        map.touchZoomRotate.disableRotation();
        map.keyboard.disableRotation();
        mapRef.current = map;
        map.getCanvas().setAttribute("aria-label", currentConfig.ariaLabel);
        latestConfigRef.current.onMapCreated?.(map, mapboxgl);

        if (currentConfig.scrollZoom === "pinch-only") {
          const activeMap = map;
          const handlePinchWheel = (event: WheelEvent) => {
            if (!event.ctrlKey && !event.metaKey) return;
            event.preventDefault();
            const rect = container.getBoundingClientRect();
            const nextZoom = Math.min(
              currentConfig.maxZoom,
              Math.max(
                currentConfig.minZoom,
                activeMap.getZoom() - event.deltaY * 0.01,
              ),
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

        const activeMap = map;
        handleStyleLoad = () => {
          if (disposed) return;
          styleReadyFiredRef.current = true;
          latestConfigRef.current.onStyleReady?.(activeMap, mapboxgl);
        };
        activeMap.on("style.load", handleStyleLoad);

        activeMap.once("load", () => {
          didLoad = true;
          if (disposed) return;
          if (!styleReadyFiredRef.current) {
            styleReadyFiredRef.current = true;
            latestConfigRef.current.onStyleReady?.(activeMap, mapboxgl);
          }
          latestConfigRef.current.onMapLoad?.(activeMap, mapboxgl);
        });

        activeMap.on("error", (event) => {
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
      if (map && handleStyleLoad) {
        map.off("style.load", handleStyleLoad);
      }
      latestConfigRef.current.onCleanup?.();
      map?.remove();
      mapRef.current = null;
      mapboxModuleRef.current = null;
      activeStyleUrlRef.current = "";
      styleReadyFiredRef.current = false;
    };
  }, [containerRef, enabled, token, initKey]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !enabled) return;
    if (activeStyleUrlRef.current && activeStyleUrlRef.current !== styleUrl) {
      activeStyleUrlRef.current = styleUrl;
      styleReadyFiredRef.current = false;
      map.setStyle(styleUrl);
    }
  }, [enabled, styleUrl]);

  return { mapRef, mapboxModuleRef };
}
