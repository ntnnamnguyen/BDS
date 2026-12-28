"use client";

import { useRef, type ReactNode } from "react";

import {
  DEFAULT_MAP_MAX_ZOOM,
  DEFAULT_MAP_MIN_ZOOM,
} from "@/lib/mapbox/camera";
import type {
  MapScrollZoomMode,
  MapboxMap,
  MapboxModule,
} from "@/lib/mapbox/types";
import {
  getPublicMapboxToken,
  useMapboxEngine,
} from "@/lib/mapbox/use-mapbox-engine";
import { useHasMounted } from "@/lib/use-has-mounted";
import { cn } from "@/lib/utils";

export interface MapboxCanvasProps {
  enabled?: boolean;
  styleUrl: string;
  center: [number, number];
  zoom: number;
  minZoom?: number;
  maxZoom?: number;
  scrollZoom?: MapScrollZoomMode;
  cooperativeGestures?: boolean;
  ariaLabel: string;
  initKey: string;
  onMapCreated?: (map: MapboxMap, mapboxgl: MapboxModule) => void;
  onStyleReady?: (map: MapboxMap, mapboxgl: MapboxModule) => void;
  onMapLoad?: (map: MapboxMap, mapboxgl: MapboxModule) => void;
  onMapError?: () => void;
  onCleanup?: () => void;
  className?: string;
  canvasClassName?: string;
  children?: ReactNode;
}

/**
 * Shared Mapbox viewport container: centralizes token checks, hydration gating,
 * lazy Mapbox lifecycle, style rehydration hooks, and overlay slot rendering.
 */
export function MapboxCanvas({
  enabled = true,
  styleUrl,
  center,
  zoom,
  minZoom = DEFAULT_MAP_MIN_ZOOM,
  maxZoom = DEFAULT_MAP_MAX_ZOOM,
  scrollZoom = true,
  cooperativeGestures = false,
  ariaLabel,
  initKey,
  onMapCreated,
  onStyleReady,
  onMapLoad,
  onMapError,
  onCleanup,
  className,
  canvasClassName,
  children,
}: MapboxCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hasMounted = useHasMounted();
  const token = getPublicMapboxToken();

  useMapboxEngine({
    containerRef,
    enabled: enabled && hasMounted && Boolean(token),
    token,
    styleUrl,
    center,
    zoom,
    minZoom,
    maxZoom,
    scrollZoom,
    cooperativeGestures,
    ariaLabel,
    initKey,
    onMapCreated,
    onStyleReady,
    onMapLoad,
    onMapError,
    onCleanup,
  });

  return (
    <div className={cn("relative overflow-hidden", className)}>
      <div
        ref={containerRef}
        className={cn("h-full w-full", canvasClassName)}
        aria-label={ariaLabel}
      />
      {children}
    </div>
  );
}
