"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import { MapboxCanvas } from "@/components/map/MapboxCanvas";
import {
  applyMarkerVisualState,
  buildMappableProjects,
  buildProjectNamesGeoJsonCollection,
  createMarkerDom,
  syncProjectNameSymbolLayer,
  type MappableProject,
  type MapStatus,
} from "@/features/projects/components/map/map-markers";
import {
  MapControlsAndLegend,
  MapStateOverlays,
} from "@/features/projects/components/map/MapOverlays";
import {
  MapHoverTooltipCard,
  MapSelectedProjectCard,
} from "@/features/projects/components/map/MapPreviewCards";
import {
  HANOI_DEFAULT_VIEWPORT,
  type MapBounds,
  type MapViewport,
} from "@/features/projects/location";
import type { ProjectSummary } from "@/features/projects/schemas";
import {
  computeStepZoom,
  fitCoordinatesBounds,
  getMapMotionDuration,
} from "@/lib/mapbox/camera";
import { DEFAULT_MAP_STYLE_MODE } from "@/lib/mapbox/styles";
import type {
  MapStyleMode,
  MapboxMap,
  MapboxMarker,
  MapboxModule,
} from "@/lib/mapbox/types";
import {
  getPublicMapboxToken,
  useMapSurfaceTheme,
} from "@/lib/mapbox/use-mapbox-engine";
import { cn } from "@/lib/utils";

export interface ProjectMapLocatorProps {
  enabled?: boolean;
  projects: ProjectSummary[];
  visibleProjectCount?: number;
  mode: "hero" | "split" | "full";
  hoveredProjectId?: string | null;
  selectedProjectId?: string | null;
  onHoverProject?: (projectId: string | null) => void;
  onSelectProject?: (projectId: string | null) => void;
  focusViewport?: MapViewport | null;
  activeBoundsFilter?: MapBounds | null;
  onApplyBoundsFilter?: (bounds: MapBounds) => void;
  onClearBoundsFilter?: () => void;
  expandMapHref?: string;
  hideExpandButton?: boolean;
  hasActiveFilters?: boolean;
  clearFiltersHref?: string;
  onClearAllFilters?: () => void;
  className?: string;
}

interface MarkerEntry {
  marker: MapboxMarker;
  wrapper: HTMLDivElement;
  button: HTMLButtonElement;
  item: MappableProject;
}

const CONTAINER_HEIGHT_BY_MODE: Record<ProjectMapLocatorProps["mode"], string> =
  {
    hero: "h-[360px] sm:h-[480px] lg:h-[540px]",
    full: "h-[calc(100dvh-13rem)] min-h-[420px] sm:h-[620px] lg:h-[680px]",
    split: "h-[360px] lg:h-full lg:min-h-[340px]",
  };

export function ProjectMapLocator({
  enabled = true,
  projects,
  visibleProjectCount,
  mode,
  hoveredProjectId,
  selectedProjectId,
  onHoverProject,
  onSelectProject,
  focusViewport,
  activeBoundsFilter,
  onApplyBoundsFilter,
  onClearBoundsFilter,
  expandMapHref,
  hideExpandButton = false,
  hasActiveFilters = false,
  clearFiltersHref,
  onClearAllFilters,
  className,
}: ProjectMapLocatorProps) {
  const mapRef = useRef<MapboxMap | null>(null);
  const mapboxModuleRef = useRef<MapboxModule | null>(null);
  const pendingZoomRef = useRef<number | null>(null);
  const markersRef = useRef<Map<string, MarkerEntry>>(new Map());
  const programmaticMoveRef = useRef(false);
  const hadFocusViewportRef = useRef(false);
  const latestFocusViewportRef = useRef<MapViewport | null | undefined>(
    focusViewport,
  );
  const latestActiveBoundsRef = useRef<MapBounds | null | undefined>(
    activeBoundsFilter,
  );
  const latestMappableProjectsRef = useRef<MappableProject[]>([]);
  const latestSelectedCoordsRef = useRef<[number, number] | null>(null);
  const handleHoverRef = useRef<(id: string | null) => void>(() => {});
  const handleSelectRef = useRef<(id: string | null) => void>(() => {});
  const fitAllProjectsRef = useRef<(animate?: boolean) => void>(() => {});

  const hasPublicToken = Boolean(getPublicMapboxToken());

  const [styleMode, setStyleMode] = useState<MapStyleMode>(
    DEFAULT_MAP_STYLE_MODE,
  );
  const { styleUrl, surface } = useMapSurfaceTheme(styleMode);
  const [mapStatus, setMapStatus] = useState<MapStatus>(
    hasPublicToken ? "loading" : "unavailable",
  );
  const [internalHoveredId, setInternalHoveredId] = useState<string | null>(
    null,
  );
  const [internalSelectedId, setInternalSelectedId] = useState<string | null>(
    null,
  );
  const [hoverScreenPos, setHoverScreenPos] = useState<{
    projectId: string;
    x: number;
    y: number;
    containerWidth: number;
  } | null>(null);
  const [pendingBounds, setPendingBounds] = useState<MapBounds | null>(null);
  const [viewportDirty, setViewportDirty] = useState(false);

  const effectiveHoveredId =
    hoveredProjectId !== undefined ? hoveredProjectId : internalHoveredId;
  const effectiveSelectedId =
    selectedProjectId !== undefined ? selectedProjectId : internalSelectedId;

  const handleHover = useCallback(
    (id: string | null) => {
      setInternalHoveredId(id);
      onHoverProject?.(id);
    },
    [onHoverProject],
  );

  const handleSelect = useCallback(
    (id: string | null) => {
      setInternalSelectedId(id);
      onSelectProject?.(id);
    },
    [onSelectProject],
  );

  const mappableProjects = useMemo(
    () => buildMappableProjects(projects),
    [projects],
  );

  const projectNamesGeoJson = useMemo(
    () =>
      buildProjectNamesGeoJsonCollection(mappableProjects, {
        hoveredId: effectiveHoveredId,
        selectedId: effectiveSelectedId,
      }),
    [mappableProjects, effectiveHoveredId, effectiveSelectedId],
  );

  const projectNamesGeoJsonRef = useRef(projectNamesGeoJson);
  const surfaceRef = useRef(surface);

  useEffect(() => {
    projectNamesGeoJsonRef.current = projectNamesGeoJson;
  }, [projectNamesGeoJson]);

  useEffect(() => {
    surfaceRef.current = surface;
  }, [surface]);

  const mappableById = useMemo(
    () => new Map(mappableProjects.map((item) => [item.project.id, item])),
    [mappableProjects],
  );

  const hoveredItem = effectiveHoveredId
    ? (mappableById.get(effectiveHoveredId) ?? null)
    : null;
  const selectedItem = effectiveSelectedId
    ? (mappableById.get(effectiveSelectedId) ?? null)
    : null;

  const fitAllProjects = useCallback(
    (animate = true) => {
      const map = mapRef.current;
      const mapboxgl = mapboxModuleRef.current;
      if (!map || !mapboxgl) return;

      const duration = animate ? getMapMotionDuration(550) : 0;
      pendingZoomRef.current = null;
      programmaticMoveRef.current = true;
      setViewportDirty(false);

      if (mappableProjects.length === 0) {
        map.easeTo({
          center: [HANOI_DEFAULT_VIEWPORT.lng, HANOI_DEFAULT_VIEWPORT.lat],
          zoom: HANOI_DEFAULT_VIEWPORT.zoom,
          duration,
        });
        return;
      }

      const isCompactViewport =
        typeof window !== "undefined" && window.innerWidth < 640;

      fitCoordinatesBounds(
        map,
        mapboxgl,
        mappableProjects.map((item) => item.displayCoords),
        {
          method: "easeTo",
          singlePointZoom: 14.2,
          padding:
            mode === "hero"
              ? isCompactViewport
                ? { top: 88, right: 64, bottom: 84, left: 64 }
                : { top: 64, right: 56, bottom: 72, left: 56 }
              : isCompactViewport
                ? { top: 88, right: 68, bottom: 92, left: 68 }
                : { top: 72, right: 64, bottom: 84, left: 64 },
          maxZoom: isCompactViewport ? 13.5 : 14.5,
          duration: animate ? 550 : 0,
          animate,
        },
      );
    },
    [mappableProjects, mode],
  );

  useEffect(() => {
    handleHoverRef.current = handleHover;
  }, [handleHover]);

  useEffect(() => {
    handleSelectRef.current = handleSelect;
  }, [handleSelect]);

  useEffect(() => {
    if (!selectedItem) return;

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        handleSelectRef.current(null);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [selectedItem]);

  useEffect(() => {
    fitAllProjectsRef.current = fitAllProjects;
  }, [fitAllProjects]);

  useEffect(() => {
    latestFocusViewportRef.current = focusViewport;
  }, [focusViewport]);

  useEffect(() => {
    latestActiveBoundsRef.current = activeBoundsFilter;
  }, [activeBoundsFilter]);

  useEffect(() => {
    latestMappableProjectsRef.current = mappableProjects;
  }, [mappableProjects]);

  const selectedProjectIdKey = selectedItem?.project.id ?? null;

  useEffect(() => {
    latestSelectedCoordsRef.current = selectedItem?.displayCoords ?? null;
  }, [selectedItem]);

  const mappableSignature = useMemo(
    () =>
      mappableProjects
        .map(
          (item) =>
            `${item.project.id}:${item.displayCoords[0].toFixed(5)}:${item.displayCoords[1].toFixed(5)}:${item.pricePill}`,
        )
        .join("|"),
    [mappableProjects],
  );

  useEffect(() => {
    const map = mapRef.current;
    const mapboxgl = mapboxModuleRef.current;
    if (!map || !mapboxgl || mapStatus !== "ready") return;

    const existing = markersRef.current;
    for (const entry of existing.values()) {
      entry.marker.remove();
    }
    existing.clear();

    for (const item of latestMappableProjectsRef.current) {
      const { element, button } = createMarkerDom(
        item,
        (id) => handleHoverRef.current(id),
        (id) => handleSelectRef.current(id),
      );
      const marker = new mapboxgl.Marker({ element, anchor: "bottom" })
        .setLngLat(item.displayCoords)
        .addTo(map);

      existing.set(item.project.id, {
        marker,
        wrapper: element,
        button,
        item,
      });
    }

    if (!latestActiveBoundsRef.current && !latestFocusViewportRef.current) {
      fitAllProjectsRef.current(false);
    }
  }, [mappableSignature, mapStatus]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || mapStatus !== "ready") return;
    syncProjectNameSymbolLayer(map, projectNamesGeoJson, { surface });
  }, [projectNamesGeoJson, surface, mapStatus]);

  useEffect(() => {
    for (const [id, entry] of markersRef.current.entries()) {
      applyMarkerVisualState(
        entry.wrapper,
        entry.button,
        entry.item.project.productType === "LOW_RISE",
        id === effectiveHoveredId,
        id === effectiveSelectedId,
      );
    }
  }, [effectiveHoveredId, effectiveSelectedId, mappableSignature, mapStatus]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || mapStatus !== "ready") return;

    if (focusViewport) {
      hadFocusViewportRef.current = true;
      programmaticMoveRef.current = true;
      map.flyTo({
        center: [focusViewport.lng, focusViewport.lat],
        zoom: focusViewport.zoom,
        duration: getMapMotionDuration(650),
      });
      return;
    }

    if (hadFocusViewportRef.current) {
      hadFocusViewportRef.current = false;
      if (!latestActiveBoundsRef.current) {
        fitAllProjectsRef.current(true);
      }
    }
  }, [focusViewport, mapStatus]);

  useEffect(() => {
    const map = mapRef.current;
    const coords = latestSelectedCoordsRef.current;
    if (!map || !selectedProjectIdKey || !coords || mapStatus !== "ready") return;

    pendingZoomRef.current = null;
    programmaticMoveRef.current = true;
    map.easeTo({
      center: coords,
      zoom: Math.max(map.getZoom(), 13.4),
      offset: [0, -72],
      duration: getMapMotionDuration(400),
    });
  }, [selectedProjectIdKey, mapStatus]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !hoveredItem || mapStatus !== "ready") return;

    const targetId = hoveredItem.project.id;
    const targetCoords = hoveredItem.displayCoords;

    const updatePos = () => {
      const point = map.project(targetCoords);
      setHoverScreenPos({
        projectId: targetId,
        x: point.x,
        y: point.y,
        containerWidth: map.getContainer().clientWidth || 480,
      });
    };

    const rafId = window.requestAnimationFrame(updatePos);
    map.on("move", updatePos);
    return () => {
      window.cancelAnimationFrame(rafId);
      map.off("move", updatePos);
    };
  }, [hoveredItem, mapStatus]);

  const activeHoverPos =
    hoveredItem && hoverScreenPos?.projectId === hoveredItem.project.id
      ? hoverScreenPos
      : null;

  const showHoverTooltip =
    Boolean(hoveredItem && activeHoverPos) &&
    hoveredItem?.project.id !== selectedItem?.project.id;

  const handleFitAll = () => {
    handleSelect(null);
    fitAllProjects(true);
  };

  const handleClearBounds = () => {
    onClearBoundsFilter?.();
    fitAllProjects(true);
  };

  const handleClearAllFilters = () => {
    handleSelect(null);
    setPendingBounds(null);
    setViewportDirty(false);
    onClearBoundsFilter?.();
    onClearAllFilters?.();
    fitAllProjects(true);
  };

  const handleStepZoom = (delta: number) => {
    const map = mapRef.current;
    if (!map) return;

    const baseZoom = pendingZoomRef.current ?? map.getZoom();
    const nextZoom = computeStepZoom(baseZoom, delta);
    pendingZoomRef.current = nextZoom;
    map.easeTo({ zoom: nextZoom, duration: getMapMotionDuration(200) });
  };

  return (
    <MapboxCanvas
      enabled={enabled && hasPublicToken}
      styleUrl={styleUrl}
      center={[HANOI_DEFAULT_VIEWPORT.lng, HANOI_DEFAULT_VIEWPORT.lat]}
      zoom={HANOI_DEFAULT_VIEWPORT.zoom}
      scrollZoom={mode === "hero" ? "pinch-only" : true}
      cooperativeGestures={false}
      ariaLabel="Bản đồ tương tác vị trí các dự án chung cư Hà Nội"
      initKey={mode}
      onMapCreated={(map, mapboxgl) => {
        mapRef.current = map;
        mapboxModuleRef.current = mapboxgl;
        map.on("click", () => handleSelectRef.current(null));
        map.on("moveend", () => {
          pendingZoomRef.current = null;
          if (programmaticMoveRef.current) {
            programmaticMoveRef.current = false;
            return;
          }
          const bounds = map.getBounds();
          if (!bounds) return;
          setPendingBounds({
            north: bounds.getNorth(),
            south: bounds.getSouth(),
            east: bounds.getEast(),
            west: bounds.getWest(),
          });
          setViewportDirty(true);
        });
      }}
      onStyleReady={(map) => {
        syncProjectNameSymbolLayer(map, projectNamesGeoJsonRef.current, {
          surface: surfaceRef.current,
          fromStyleLoad: true,
        });
      }}
      onMapLoad={() => setMapStatus("ready")}
      onMapError={() => setMapStatus("error")}
      onCleanup={() => {
        for (const entry of markersRef.current.values()) {
          entry.marker.remove();
        }
        markersRef.current.clear();
        mapRef.current = null;
        mapboxModuleRef.current = null;
      }}
      className={cn(
        "rounded-none border border-tlc-border bg-tlc-elevated",
        CONTAINER_HEIGHT_BY_MODE[mode],
        className,
      )}
      canvasClassName="bg-tlc-surface"
    >
      <MapControlsAndLegend
        projectCount={visibleProjectCount ?? mappableProjects.length}
        mapStatus={mapStatus}
        styleMode={styleMode}
        onToggleStyle={() =>
          setStyleMode((prev) => (prev === "theme" ? "satellite" : "theme"))
        }
        onFitAll={handleFitAll}
        onZoomIn={() => handleStepZoom(1)}
        onZoomOut={() => handleStepZoom(-1)}
        expandMapHref={expandMapHref}
        hideExpandButton={hideExpandButton}
        hideCountBadge={mode !== "hero"}
        hideMobileZoom={false}
        showSearchInBounds={Boolean(
          onApplyBoundsFilter && viewportDirty && pendingBounds,
        )}
        onSearchInBounds={() => {
          if (!pendingBounds || !onApplyBoundsFilter) return;
          onApplyBoundsFilter(pendingBounds);
          setViewportDirty(false);
        }}
        hasActiveBounds={Boolean(activeBoundsFilter && onClearBoundsFilter)}
        onClearBounds={onClearBoundsFilter ? handleClearBounds : undefined}
        hasActiveFilters={hasActiveFilters}
        clearFiltersHref={clearFiltersHref}
        onClearAllFilters={
          hasActiveFilters && (clearFiltersHref || onClearAllFilters)
            ? handleClearAllFilters
            : undefined
        }
      />

      {showHoverTooltip && hoveredItem && activeHoverPos && (
        <MapHoverTooltipCard item={hoveredItem} screenPos={activeHoverPos} />
      )}

      {selectedItem && (
        <MapSelectedProjectCard
          item={selectedItem}
          onClose={() => handleSelect(null)}
        />
      )}

      <MapStateOverlays
        mapStatus={mapStatus}
        mappableProjects={mappableProjects}
        visibleProjectCount={visibleProjectCount}
        activeBoundsFilter={activeBoundsFilter}
        onClearBounds={onClearBoundsFilter ? handleClearBounds : undefined}
        hasActiveFilters={hasActiveFilters}
        clearFiltersHref={clearFiltersHref}
        onClearAllFilters={
          hasActiveFilters && (clearFiltersHref || onClearAllFilters)
            ? handleClearAllFilters
            : undefined
        }
      />
    </MapboxCanvas>
  );
}
