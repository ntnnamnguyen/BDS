"use client";

import "mapbox-gl/dist/mapbox-gl.css";

import { useRef, type ReactNode } from "react";

import {
  DEFAULT_MAP_MAX_ZOOM,
  DEFAULT_MAP_MIN_ZOOM,
  getPublicMapboxToken,
  useMapboxMap,
  type MapboxMap,
  type MapboxModule,
  type MapScrollZoomMode,
} from "@/features/projects/components/map/useMapboxMap";
import { useHasMounted } from "@/lib/use-has-mounted";
import { cn } from "@/lib/utils";

interface MapboxViewportProps {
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
  onMapLoad?: (map: MapboxMap, mapboxgl: MapboxModule) => void;
  onMapError?: () => void;
  onCleanup?: () => void;
  className?: string;
  canvasClassName?: string;
  children?: ReactNode;
}

/**
 * Shared Mapbox viewport container: centralizes token checks, hydration gating,
 * lazy Mapbox lifecycle, and overlay slot rendering across all map views.
 */
export function MapboxViewport({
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
  onMapLoad,
  onMapError,
  onCleanup,
  className,
  canvasClassName,
  children,
}: MapboxViewportProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const hasMounted = useHasMounted();
  const token = getPublicMapboxToken();

  useMapboxMap({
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
