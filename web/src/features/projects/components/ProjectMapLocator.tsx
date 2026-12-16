"use client";

import "mapbox-gl/dist/mapbox-gl.css";

import { useTheme } from "next-themes";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  applyMarkerVisualState,
  buildMappableProjects,
  createMarkerDom,
  getMapStyleUrl,
  getMotionDuration,
  type MappableProject,
  type MapStatus,
  type MapStyleMode,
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
  TAY_HO_DEFAULT_VIEWPORT,
  type MapBounds,
  type MapViewport,
} from "@/features/projects/location";
import type { ProjectSummary } from "@/features/projects/schemas";
import { useHasMounted } from "@/lib/use-has-mounted";
import { cn } from "@/lib/utils";

export interface ProjectMapLocatorProps {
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
  className?: string;
}

interface MarkerEntry {
  marker: import("mapbox-gl").Marker;
  wrapper: HTMLDivElement;
  button: HTMLButtonElement;
  item: MappableProject;
}

const CONTAINER_HEIGHT_BY_MODE: Record<ProjectMapLocatorProps["mode"], string> =
  {
    hero: "h-[360px] sm:h-[480px] lg:h-[540px]",
    full: "h-[calc(100dvh-13rem)] min-h-[420px] sm:h-[620px] lg:h-[680px]",
    split: "h-[460px] lg:h-[calc(100vh-8.5rem)] lg:min-h-[540px] lg:max-h-[760px]",
  };

export function ProjectMapLocator({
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
  className,
}: ProjectMapLocatorProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import("mapbox-gl").Map | null>(null);
  const mapboxModuleRef = useRef<typeof import("mapbox-gl").default | null>(
    null,
  );
  const activeStyleUrlRef = useRef<string>("");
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
  const handleHoverRef = useRef<(id: string | null) => void>(() => {});
  const handleSelectRef = useRef<(id: string | null) => void>(() => {});
  const fitAllProjectsRef = useRef<(animate?: boolean) => void>(() => {});

  const { resolvedTheme } = useTheme();
  const hasMounted = useHasMounted();
  const isDarkTheme = hasMounted && resolvedTheme === "dark";

  const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim() ?? "";
  const hasPublicToken = token.startsWith("pk.");

  const [styleMode, setStyleMode] = useState<MapStyleMode>("theme");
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

      const duration = animate ? getMotionDuration(550) : 0;
      programmaticMoveRef.current = true;
      setViewportDirty(false);

      if (mappableProjects.length === 0) {
        map.easeTo({
          center: [TAY_HO_DEFAULT_VIEWPORT.lng, TAY_HO_DEFAULT_VIEWPORT.lat],
          zoom: TAY_HO_DEFAULT_VIEWPORT.zoom,
          duration,
        });
        return;
      }

      if (mappableProjects.length === 1) {
        const only = mappableProjects[0];
        if (only) {
          map.easeTo({ center: only.displayCoords, zoom: 14.2, duration });
        }
        return;
      }

      const bounds = new mapboxgl.LngLatBounds();
      for (const item of mappableProjects) {
        bounds.extend(item.displayCoords);
      }

      map.fitBounds(bounds, {
        padding:
          mode === "hero"
            ? { top: 64, right: 56, bottom: 72, left: 56 }
            : { top: 72, right: 64, bottom: 84, left: 64 },
        maxZoom: 14.5,
        duration,
      });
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

  // Initialize Mapbox once mounted with resolved theme so Dark Mode does not double-load styles
  useEffect(() => {
    if (!hasMounted || !hasPublicToken || !containerRef.current) return;

    const container = containerRef.current;
    let disposed = false;
    let didLoad = false;
    let resizeObserver: ResizeObserver | null = null;
    const markersMap = markersRef.current;

    async function init(): Promise<void> {
      try {
        const mapboxgl = (await import("mapbox-gl")).default;
        if (disposed) return;

        mapboxModuleRef.current = mapboxgl;
        const initialStyle = getMapStyleUrl(styleMode, isDarkTheme);
        activeStyleUrlRef.current = initialStyle;

        const map = new mapboxgl.Map({
          accessToken: token,
          attributionControl: true,
          center: [TAY_HO_DEFAULT_VIEWPORT.lng, TAY_HO_DEFAULT_VIEWPORT.lat],
          container,
          cooperativeGestures: mode !== "full",
          style: initialStyle,
          zoom: TAY_HO_DEFAULT_VIEWPORT.zoom,
        });

        if (disposed) {
          map.remove();
          return;
        }

        mapRef.current = map;
        map
          .getCanvas()
          .setAttribute(
            "aria-label",
            "Bản đồ tương tác vị trí các dự án bất động sản Tây Hồ & Hà Nội",
          );

        map.on("click", () => handleSelectRef.current(null));
        map.on("moveend", () => {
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

        map.once("load", () => {
          didLoad = true;
          if (!disposed) setMapStatus("ready");
        });

        map.on("error", (event) => {
          if (process.env.NODE_ENV === "development") {
            console.error("[Mapbox] Lỗi bản đồ:", event.error);
          }
          if (!disposed && !didLoad) setMapStatus("error");
        });

        if (typeof ResizeObserver !== "undefined") {
          resizeObserver = new ResizeObserver(() => map.resize());
          resizeObserver.observe(container);
        }
      } catch (error) {
        if (process.env.NODE_ENV === "development") {
          console.error("[Mapbox] Không thể khởi tạo bản đồ:", error);
        }
        if (!disposed) setMapStatus("error");
      }
    }

    void init();

    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      for (const entry of markersMap.values()) {
        entry.marker.remove();
      }
      markersMap.clear();
      mapRef.current?.remove();
      mapRef.current = null;
      activeStyleUrlRef.current = "";
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasMounted, hasPublicToken, token, mode]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !hasMounted) return;

    const targetStyle = getMapStyleUrl(styleMode, isDarkTheme);
    if (activeStyleUrlRef.current && activeStyleUrlRef.current !== targetStyle) {
      activeStyleUrlRef.current = targetStyle;
      map.setStyle(targetStyle);
    }
  }, [styleMode, isDarkTheme, hasMounted]);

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
        duration: getMotionDuration(650),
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
    if (!map || !selectedItem || mapStatus !== "ready") return;

    programmaticMoveRef.current = true;
    map.easeTo({
      center: selectedItem.displayCoords,
      zoom: Math.max(map.getZoom(), 13.4),
      offset: [0, -72],
      duration: getMotionDuration(400),
    });
  }, [selectedItem, mapStatus]);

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

  const handleClearBounds = () => {
    onClearBoundsFilter?.();
    fitAllProjects(true);
  };

  return (
    <div
      className={cn(
        "relative overflow-hidden rounded-[12px] border border-tlc-border bg-tlc-elevated shadow-sm",
        CONTAINER_HEIGHT_BY_MODE[mode],
        className,
      )}
    >
      <div
        ref={containerRef}
        className="h-full w-full bg-tlc-surface"
        aria-label="Khu vực bản đồ dự án bất động sản"
      />

      <MapControlsAndLegend
        projectCount={visibleProjectCount ?? mappableProjects.length}
        mapStatus={mapStatus}
        styleMode={styleMode}
        onToggleStyle={() =>
          setStyleMode((prev) => (prev === "theme" ? "satellite" : "theme"))
        }
        onFitAll={() => fitAllProjects(true)}
        onZoomIn={() => mapRef.current?.zoomIn({ duration: 250 })}
        onZoomOut={() => mapRef.current?.zoomOut({ duration: 250 })}
        expandMapHref={expandMapHref}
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
      />

      {showHoverTooltip && hoveredItem && activeHoverPos && (
        <MapHoverTooltipCard item={hoveredItem} screenPos={activeHoverPos} />
      )}

      {selectedItem && (
        <div className="contents max-sm:[&>div]:right-2 max-sm:[&>div]:bottom-2 max-sm:[&>div]:left-2 max-sm:[&>div]:p-2.5 max-sm:[&>div>div:nth-child(3)]:mt-2 max-sm:[&>div>div:nth-child(3)]:pt-2">
          <MapSelectedProjectCard
            item={selectedItem}
            onClose={() => handleSelect(null)}
          />
        </div>
      )}

      <MapStateOverlays
        mapStatus={mapStatus}
        mappableProjects={mappableProjects}
        visibleProjectCount={visibleProjectCount}
        activeBoundsFilter={activeBoundsFilter}
        onClearBounds={onClearBoundsFilter ? handleClearBounds : undefined}
      />
    </div>
  );
}
