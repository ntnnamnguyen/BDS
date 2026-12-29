'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

import {
  buildLocationPoiGeoJsonCollection,
  LOCATION_POIS_CIRCLE_LAYER_ID,
  LOCATION_POIS_CORE_LAYER_ID,
  LOCATION_POIS_LABEL_LAYER_ID,
  syncLocationPoiLayers,
} from '@/features/pois/map-layers';
import {
  resolvePoiItemCategory,
  resolvePoiItemStatus,
  type CanonicalPoiCategory,
} from '@/features/pois/visuals';
import {
  formatPoiDistance,
  normalizeViSearch,
  type FilteredLocationPoiEntry,
  type LocationPoiCoordinates,
  type LocationPoiGroup,
  type LocationPoiItem,
} from '@/features/projects/blocks/location/LocationPoiPanel';
import {
  areCoordinatesDistinct,
  boundedCoord,
  buildCrowFliesLineFeature,
  calculateCrowFliesMeters,
  formatCrowFliesDistance,
  unwrapBlockData,
} from '@/features/projects/location';
import type { LocationBlockData } from '@/features/projects/schemas';
import { isPlainRecord } from '@/lib/format';
import {
  fitCoordinatesBounds,
  getMapMotionDuration,
} from '@/lib/mapbox/camera';
import {
  bindLayerInteractions,
  syncDashedLineLayer,
} from '@/lib/mapbox/layer-engine';
import { DEFAULT_MAP_STYLE_MODE } from '@/lib/mapbox/styles';
import type {
  MapboxMap,
  MapboxMarker,
  MapboxModule,
  MapboxStyleKey,
  MapDashedLineIds,
  MapDashedLinePaint,
  MapStyleMode,
} from '@/lib/mapbox/types';
import {
  getPublicMapboxToken,
  useMapSurfaceTheme,
} from '@/lib/mapbox/use-mapbox-engine';

export type Coordinates = LocationPoiCoordinates;

export interface NormalizedMapConfig extends Coordinates {
  address: string;
  style: MapboxStyleKey;
  zoom: number;
}

export interface NormalizedLocation {
  address: string;
  description: string;
  heading: string;
  highlights: Array<{ content: string; title: string }>;
  mapConfig: NormalizedMapConfig | null;
  poiGroups: LocationPoiGroup[];
  tagline: string;
}

export type MapStatus = 'error' | 'loading' | 'ready';

export type LocationMapStatus = MapStatus | 'unavailable';

export interface ActiveCrowFliesInfo {
  distanceLabel: string;
  name: string;
}

interface CrowFliesRoute {
  project: Coordinates;
  poi: Coordinates;
}

export const PROJECT_MARKER_COLOR = '#63A68D';
export const HIGHLIGHT_POI_MARKER_COLOR = '#8E6338';
export const DEFAULT_POI_MARKER_COLOR = '#66625B';

const CROW_FLIES_LINE_IDS: MapDashedLineIds = {
  sourceId: 'location-crow-flies-source',
  casingLayerId: 'location-crow-flies-casing',
  lineLayerId: 'location-crow-flies-line',
};

const LOCATION_POI_INTERACTIVE_LAYERS = [
  LOCATION_POIS_CIRCLE_LAYER_ID,
  LOCATION_POIS_CORE_LAYER_ID,
  LOCATION_POIS_LABEL_LAYER_ID,
] as const;

function getCrowFliesLinePaint(
  isDarkSurface: boolean,
): MapDashedLinePaint {
  if (isDarkSurface) {
    return {
      casingColor: 'rgba(16, 18, 17, 0.85)',
      casingWidth: 4.5,
      lineColor: '#D4AE76',
      lineWidth: 2.5,
      dashArray: [2, 2],
    };
  }
  return {
    casingColor: 'rgba(255, 255, 255, 0.9)',
    casingWidth: 4.5,
    lineColor: '#183930',
    lineWidth: 2.5,
    dashArray: [2, 2],
  };
}

function getRouteLineData(route: CrowFliesRoute | null) {
  return route
    ? buildCrowFliesLineFeature(route.project, route.poi)
    : buildCrowFliesLineFeature(null, null);
}

function focusProjectToPoi(
  map: MapboxMap,
  mapboxgl: MapboxModule | null,
  projectCoords: Coordinates,
  poiCoords: Coordinates,
  defaultZoom: number,
) {
  const container = map.getContainer();
  const width = container.clientWidth;
  const height = container.clientHeight;
  const canUseBounds =
    width > 0 && height > 0 && areCoordinatesDistinct(projectCoords, poiCoords);

  fitCoordinatesBounds(
    map,
    mapboxgl,
    canUseBounds ? [projectCoords, poiCoords] : [poiCoords],
    {
      padding: {
        top: Math.min(88, Math.floor(height * 0.24)),
        right: Math.min(60, Math.floor(width * 0.16)),
        bottom: Math.min(72, Math.floor(height * 0.2)),
        left: Math.min(60, Math.floor(width * 0.16)),
      },
      maxZoom: Math.max(defaultZoom, 15.5),
      singlePointZoom: Math.max(map.getZoom(), 15),
      useCameraFlyTo: true,
      curve: 1.15,
      duration: canUseBounds ? 750 : 600,
      essential: true,
    },
  );
}

function textValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeCoordinates(value: unknown): Coordinates | null {
  if (!isPlainRecord(value)) return null;

  const lat = boundedCoord(value.lat, -90, 90);
  const lng = boundedCoord(value.lng, -180, 180);
  return lat === null || lng === null ? null : { lat, lng };
}

function normalizeLocation(input: unknown): NormalizedLocation | null {
  const raw = unwrapBlockData(input);
  if (!raw) return null;

  const rawMapConfig = isPlainRecord(raw.mapConfig) ? raw.mapConfig : null;
  const coordinates = normalizeCoordinates(rawMapConfig);
  const address = rawMapConfig ? textValue(rawMapConfig.address) : '';
  const rawStyle = rawMapConfig ? textValue(rawMapConfig.style) : '';
  const style: MapboxStyleKey =
    rawStyle === 'luxury-dark' || rawStyle === 'satellite'
      ? rawStyle
      : 'minimal-light';
  const rawZoom = rawMapConfig
    ? boundedCoord(rawMapConfig.zoom, 0, 22)
    : null;
  const mapConfig =
    rawMapConfig && coordinates
      ? { ...coordinates, address, style, zoom: rawZoom ?? 14 }
      : null;

  const poiGroups = Array.isArray(raw.poiGroups)
    ? raw.poiGroups.flatMap((candidate, groupIndex) => {
        if (!isPlainRecord(candidate) || !Array.isArray(candidate.items)) {
          return [];
        }
        const groupName =
          textValue(candidate.groupName) || `Kết nối ${groupIndex + 1}`;

        const items = candidate.items.flatMap((item): LocationPoiItem[] => {
          if (!isPlainRecord(item)) return [];
          const name = textValue(item.name);
          const value = textValue(item.value);
          if (!name && !value) return [];

          const rawUnit = textValue(item.unit);
          const unit: LocationPoiItem['unit'] =
            rawUnit === 'min' || rawUnit === 'km' || rawUnit === 'm'
              ? rawUnit
              : '';

          const resolvedName = name || `Điểm kết nối ${groupIndex + 1}`;
          return [
            {
              category: resolvePoiItemCategory(
                textValue(item.category),
                resolvedName,
                groupName,
              ),
              coordinates: normalizeCoordinates(item.coordinates),
              highlight: item.highlight === true,
              name: resolvedName,
              status: resolvePoiItemStatus(item.status, resolvedName),
              unit,
              value,
            },
          ];
        });

        if (items.length === 0) return [];
        return [
          {
            groupName,
            items,
          },
        ];
      })
    : [];

  const highlights = Array.isArray(raw.highlights)
    ? raw.highlights.flatMap((candidate) => {
        if (!isPlainRecord(candidate)) return [];
        const title = textValue(candidate.title);
        const content = textValue(candidate.content);
        return title || content ? [{ title, content }] : [];
      })
    : [];

  const normalized: NormalizedLocation = {
    address,
    description: textValue(raw.description),
    heading: textValue(raw.heading),
    highlights,
    mapConfig,
    poiGroups,
    tagline: textValue(raw.tagline),
  };

  const hasContent =
    normalized.heading ||
    normalized.address ||
    normalized.description ||
    normalized.tagline ||
    normalized.mapConfig ||
    normalized.poiGroups.length > 0 ||
    normalized.highlights.length > 0;

  return hasContent ? normalized : null;
}

function buildExternalMapUrl(location: NormalizedLocation): string | null {
  const query = location.mapConfig
    ? `${location.mapConfig.lat},${location.mapConfig.lng}`
    : '';
  const fallbackQuery = location.address || query;

  return fallbackQuery
    ? `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(fallbackQuery)}`
    : null;
}

function buildPoiKey(groupIndex: number, itemIndex: number): string {
  return `${groupIndex}-${itemIndex}`;
}

function findPoiItemByKey(
  poiGroups: readonly LocationPoiGroup[],
  targetKey: string,
): LocationPoiItem | null {
  for (let groupIndex = 0; groupIndex < poiGroups.length; groupIndex += 1) {
    const group = poiGroups[groupIndex];
    if (!group) continue;
    for (let itemIndex = 0; itemIndex < group.items.length; itemIndex += 1) {
      if (buildPoiKey(groupIndex, itemIndex) === targetKey) {
        return group.items[itemIndex] ?? null;
      }
    }
  }
  return null;
}

function setMarkerPopupOpen(
  marker: MapboxMarker | null | undefined,
  open: boolean,
) {
  const popup = marker?.getPopup();
  if (!marker || !popup) return;
  if (popup.isOpen() !== open) {
    marker.togglePopup();
  }
}

export function useLocationMapbox(
  data: LocationBlockData | null,
  enabled = true,
) {
  const mapRef = useRef<MapboxMap | null>(null);
  const mapboxModuleRef = useRef<MapboxModule | null>(null);
  const mapWrapperRef = useRef<HTMLDivElement>(null);
  const projectMarkerRef = useRef<MapboxMarker | null>(null);
  const layerCleanupRef = useRef<(() => void) | null>(null);
  const projectListenerCleanupRef = useRef<(() => void) | null>(null);
  const hoverLeaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const [styleMode, setStyleMode] = useState<MapStyleMode>(
    DEFAULT_MAP_STYLE_MODE,
  );
  const { isDarkTheme, styleKey: activeStyle, surface } =
    useMapSurfaceTheme(styleMode);
  const isSatellite = styleMode === 'satellite';
  const location = useMemo(() => normalizeLocation(data), [data]);
  const hasPublicToken = Boolean(getPublicMapboxToken());

  const [activePoiKey, setActivePoiKey] = useState<string | null>(null);
  const [hoveredPoiKey, setHoveredPoiKey] = useState<string | null>(null);

  const mapIdentity = location?.mapConfig
    ? JSON.stringify({
        heading: location.heading,
        mapConfig: location.mapConfig,
        poiGroups: location.poiGroups,
      })
    : '';

  const [prevMapIdentity, setPrevMapIdentity] = useState(mapIdentity);
  const [selectedGroupIndex, setSelectedGroupIndex] = useState<number | 'ALL'>('ALL');
  const [searchQuery, setSearchQuery] = useState('');
  const [onlyHighlighted, setOnlyHighlighted] = useState(false);
  const [onlyOperational, setOnlyOperational] = useState(false);

  if (mapIdentity !== prevMapIdentity) {
    setPrevMapIdentity(mapIdentity);
    setSelectedGroupIndex('ALL');
    setSearchQuery('');
    setOnlyHighlighted(false);
    setOnlyOperational(false);
    setActivePoiKey(null);
    setHoveredPoiKey(null);
  }

  const allPoiEntries = useMemo<FilteredLocationPoiEntry[]>(() => {
    if (!location) return [];
    const entries: FilteredLocationPoiEntry[] = [];
    location.poiGroups.forEach((group, groupIndex) => {
      group.items.forEach((item, itemIndex) => {
        entries.push({
          poiKey: buildPoiKey(groupIndex, itemIndex),
          groupIndex,
          groupName: group.groupName,
          item,
        });
      });
    });
    return entries;
  }, [location]);

  const poiItemsByKey = useMemo(() => {
    const map = new Map<string, LocationPoiItem>();
    for (const entry of allPoiEntries) {
      map.set(entry.poiKey, entry.item);
    }
    return map;
  }, [allPoiEntries]);

  const totalPoiCount = allPoiEntries.length;
  const hasHighlightPois = useMemo(
    () => allPoiEntries.some((entry) => entry.item.highlight),
    [allPoiEntries],
  );
  const hasUnderConstructionPois = useMemo(
    () => allPoiEntries.some((entry) => entry.item.status === 'UNDER_CONSTRUCTION'),
    [allPoiEntries],
  );
  const hasPlannedPois = useMemo(
    () => allPoiEntries.some((entry) => entry.item.status === 'PLANNED'),
    [allPoiEntries],
  );
  const hasNonOperationalPois = hasUnderConstructionPois || hasPlannedPois;
  const activeCategories = useMemo<CanonicalPoiCategory[]>(() => {
    const seen = new Set<CanonicalPoiCategory>();
    for (const entry of allPoiEntries) {
      seen.add(
        resolvePoiItemCategory(
          entry.item.category,
          entry.item.name,
          entry.groupName,
        ),
      );
    }
    return [...seen];
  }, [allPoiEntries]);

  const normalizedSearch = normalizeViSearch(searchQuery);
  const filteredEntries = useMemo(() => {
    return allPoiEntries.filter((entry) => {
      if (selectedGroupIndex !== 'ALL' && entry.groupIndex !== selectedGroupIndex) {
        return false;
      }
      if (onlyOperational && entry.item.status !== 'OPERATIONAL') {
        return false;
      }
      if (onlyHighlighted && !entry.item.highlight) {
        return false;
      }
      if (normalizedSearch) {
        const haystack = normalizeViSearch(
          [
            entry.item.name,
            entry.groupName,
            formatPoiDistance(entry.item.value, entry.item.unit),
            entry.item.value,
            entry.item.unit,
          ].join(' '),
        );
        if (!haystack.includes(normalizedSearch)) {
          return false;
        }
      }
      return true;
    });
  }, [
    allPoiEntries,
    normalizedSearch,
    onlyHighlighted,
    onlyOperational,
    selectedGroupIndex,
  ]);

  const visiblePoiKeys = useMemo(
    () => new Set(filteredEntries.map((entry) => entry.poiKey)),
    [filteredEntries],
  );

  const effectiveActivePoiKey =
    activePoiKey && visiblePoiKeys.has(activePoiKey) ? activePoiKey : null;
  const effectiveHoveredPoiKey =
    hoveredPoiKey && visiblePoiKeys.has(hoveredPoiKey) ? hoveredPoiKey : null;
  const displayedPoiKey = effectiveHoveredPoiKey ?? effectiveActivePoiKey;

  const [mapState, setMapState] = useState<{ identity: string; status: MapStatus }>({
    identity: '',
    status: 'loading',
  });

  const canRenderMap = Boolean(
    enabled && location?.mapConfig && hasPublicToken && mapIdentity,
  );
  const mapStatus: LocationMapStatus =
    location?.mapConfig && hasPublicToken && mapIdentity
      ? !enabled || mapState.identity !== mapIdentity
        ? 'loading'
        : mapState.status
      : 'unavailable';

  const activePoiItem = useMemo(() => {
    if (!displayedPoiKey || !location) return null;
    return findPoiItemByKey(location.poiGroups, displayedPoiKey);
  }, [displayedPoiKey, location]);

  const activeRoute = useMemo<CrowFliesRoute | null>(() => {
    if (!location?.mapConfig || !activePoiItem?.coordinates) return null;
    return {
      project: { lat: location.mapConfig.lat, lng: location.mapConfig.lng },
      poi: activePoiItem.coordinates,
    };
  }, [location, activePoiItem]);

  const routePaint = useMemo(
    () => getCrowFliesLinePaint(surface !== 'light'),
    [surface],
  );

  const poiGeoJson = useMemo(
    () =>
      buildLocationPoiGeoJsonCollection(
        allPoiEntries.map((entry) => ({
          poiKey: entry.poiKey,
          name: entry.item.name,
          category: resolvePoiItemCategory(
            entry.item.category,
            entry.item.name,
            entry.groupName,
          ),
          status: entry.item.status,
          highlight: entry.item.highlight,
          distanceLabel: formatPoiDistance(entry.item.value, entry.item.unit),
          coordinates: entry.item.coordinates,
        })),
        {
          visibleKeys: visiblePoiKeys,
          selectedPoiKey: effectiveActivePoiKey,
          hoveredPoiKey: effectiveHoveredPoiKey,
        },
      ),
    [allPoiEntries, visiblePoiKeys, effectiveActivePoiKey, effectiveHoveredPoiKey],
  );

  const activeRouteRef = useRef<CrowFliesRoute | null>(activeRoute);
  const routePaintRef = useRef<MapDashedLinePaint>(routePaint);
  const activePoiKeyRef = useRef<string | null>(effectiveActivePoiKey);
  const poiGeoJsonRef = useRef(poiGeoJson);
  const surfaceRef = useRef(surface);
  const visiblePoiKeysRef = useRef(visiblePoiKeys);
  const poiItemsByKeyRef = useRef(poiItemsByKey);

  useEffect(() => {
    activeRouteRef.current = activeRoute;
  }, [activeRoute]);

  useEffect(() => {
    routePaintRef.current = routePaint;
  }, [routePaint]);

  useEffect(() => {
    activePoiKeyRef.current = effectiveActivePoiKey;
  }, [effectiveActivePoiKey]);

  useEffect(() => {
    poiGeoJsonRef.current = poiGeoJson;
  }, [poiGeoJson]);

  useEffect(() => {
    surfaceRef.current = surface;
  }, [surface]);

  useEffect(() => {
    visiblePoiKeysRef.current = visiblePoiKeys;
  }, [visiblePoiKeys]);

  useEffect(() => {
    poiItemsByKeyRef.current = poiItemsByKey;
  }, [poiItemsByKey]);

  useEffect(() => {
    return () => {
      if (hoverLeaveTimeoutRef.current) {
        clearTimeout(hoverLeaveTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || mapStatus !== 'ready') return;
    syncLocationPoiLayers(map, poiGeoJson, { surface });
  }, [poiGeoJson, surface, mapStatus]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || mapStatus !== 'ready') return;
    syncDashedLineLayer(
      map,
      CROW_FLIES_LINE_IDS,
      getRouteLineData(activeRoute),
      routePaint,
    );
  }, [activeRoute, routePaint, mapStatus]);

  const clearHoverLeaveTimeout = () => {
    if (hoverLeaveTimeoutRef.current) {
      clearTimeout(hoverLeaveTimeoutRef.current);
      hoverLeaveTimeoutRef.current = null;
    }
  };

  const interactionCallbacksRef = useRef<{
    onProjectMarkerClick: () => void;
    onPoiLayerClick: (poiKey: string) => void;
    onPoiLayerHover: (poiKey: string | null) => void;
  }>({
    onProjectMarkerClick: () => {},
    onPoiLayerClick: () => {},
    onPoiLayerHover: () => {},
  });

  useEffect(() => {
    interactionCallbacksRef.current = {
      onProjectMarkerClick: () => {
        clearHoverLeaveTimeout();
        setHoveredPoiKey(null);
        activePoiKeyRef.current = null;
        setActivePoiKey(null);
      },
      onPoiLayerClick: (poiKey: string) => {
        const item = poiItemsByKeyRef.current.get(poiKey);
        if (!item?.coordinates || !visiblePoiKeysRef.current.has(poiKey)) return;
        clearHoverLeaveTimeout();
        setMarkerPopupOpen(projectMarkerRef.current, false);
        setHoveredPoiKey(null);
        activePoiKeyRef.current = poiKey;
        setActivePoiKey(poiKey);
        const map = mapRef.current;
        const config = location?.mapConfig;
        if (map && config) {
          focusProjectToPoi(
            map,
            mapboxModuleRef.current,
            config,
            item.coordinates,
            config.zoom,
          );
        }
      },
      onPoiLayerHover: (poiKey: string | null) => {
        if (poiKey && !visiblePoiKeysRef.current.has(poiKey)) return;
        setHoveredPoiKey(poiKey);
      },
    };
  });

  const externalMapUrl = location ? buildExternalMapUrl(location) : null;
  const activeCrowFlies: ActiveCrowFliesInfo | null =
    activeRoute &&
    activePoiItem &&
    areCoordinatesDistinct(activeRoute.project, activeRoute.poi)
      ? {
          name: activePoiItem.name,
          distanceLabel: formatCrowFliesDistance(
            calculateCrowFliesMeters(activeRoute.project, activeRoute.poi),
          ),
        }
      : null;

  const handleToggleSatellite = () => {
    setStyleMode((prev) => (prev === 'satellite' ? 'theme' : 'satellite'));
  };

  const handleRecenterProject = () => {
    const map = mapRef.current;
    const config = location?.mapConfig;
    if (!map || !config) return;

    clearHoverLeaveTimeout();
    setHoveredPoiKey(null);
    activePoiKeyRef.current = null;
    setActivePoiKey(null);
    activeRouteRef.current = null;
    syncDashedLineLayer(
      map,
      CROW_FLIES_LINE_IDS,
      getRouteLineData(null),
      routePaintRef.current,
    );
    setMarkerPopupOpen(projectMarkerRef.current, true);
    map.flyTo({
      center: [config.lng, config.lat],
      zoom: config.zoom,
      duration: getMapMotionDuration(550),
    });
  };

  const handleHoverPoiEnter = (poiKey: string, coords: Coordinates) => {
    clearHoverLeaveTimeout();
    setHoveredPoiKey(poiKey);
    const map = mapRef.current;
    const config = location?.mapConfig;
    if (!map || !config || mapStatus !== 'ready') return;

    const nextRoute: CrowFliesRoute = {
      project: { lat: config.lat, lng: config.lng },
      poi: coords,
    };
    activeRouteRef.current = nextRoute;
    syncDashedLineLayer(
      map,
      CROW_FLIES_LINE_IDS,
      getRouteLineData(nextRoute),
      routePaintRef.current,
    );
    setMarkerPopupOpen(projectMarkerRef.current, false);
    focusProjectToPoi(map, mapboxModuleRef.current, config, coords, config.zoom);
  };

  const handleHoverPoiLeave = (poiKey: string) => {
    clearHoverLeaveTimeout();
    hoverLeaveTimeoutRef.current = setTimeout(() => {
      hoverLeaveTimeoutRef.current = null;
      setHoveredPoiKey((current) => (current === poiKey ? null : current));

      const map = mapRef.current;
      const config = location?.mapConfig;
      if (!map || !config || mapStatus !== 'ready') return;

      const pinnedKey = activePoiKeyRef.current;
      const pinnedCoords =
        pinnedKey && location
          ? findPoiItemByKey(location.poiGroups, pinnedKey)?.coordinates ?? null
          : null;
      if (pinnedKey && pinnedCoords) {
        const pinnedRoute: CrowFliesRoute = {
          project: { lat: config.lat, lng: config.lng },
          poi: pinnedCoords,
        };
        activeRouteRef.current = pinnedRoute;
        syncDashedLineLayer(
          map,
          CROW_FLIES_LINE_IDS,
          getRouteLineData(pinnedRoute),
          routePaintRef.current,
        );
        setMarkerPopupOpen(projectMarkerRef.current, false);
        focusProjectToPoi(
          map,
          mapboxModuleRef.current,
          config,
          pinnedCoords,
          config.zoom,
        );
        return;
      }

      activeRouteRef.current = null;
      syncDashedLineLayer(
        map,
        CROW_FLIES_LINE_IDS,
        getRouteLineData(null),
        routePaintRef.current,
      );
      map.flyTo({
        center: [config.lng, config.lat],
        zoom: config.zoom,
        duration: getMapMotionDuration(550),
      });
    }, 160);
  };

  const handleSelectPoi = (poiKey: string, coords: Coordinates) => {
    const map = mapRef.current;
    const config = location?.mapConfig;
    clearHoverLeaveTimeout();
    setHoveredPoiKey(null);
    activePoiKeyRef.current = poiKey;
    setActivePoiKey(poiKey);
    if (!map || !config) return;

    const nextRoute: CrowFliesRoute = {
      project: { lat: config.lat, lng: config.lng },
      poi: coords,
    };
    activeRouteRef.current = nextRoute;
    syncDashedLineLayer(
      map,
      CROW_FLIES_LINE_IDS,
      getRouteLineData(nextRoute),
      routePaintRef.current,
    );
    setMarkerPopupOpen(projectMarkerRef.current, false);
    focusProjectToPoi(map, mapboxModuleRef.current, config, coords, config.zoom);

    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      mapWrapperRef.current?.scrollIntoView({
        behavior: getMapMotionDuration(1) > 0 ? 'smooth' : 'auto',
        block: 'nearest',
      });
    }
  };

  const handleFocusPoi = (poiKey: string) => setHoveredPoiKey(poiKey);

  const handleBlurPoi = (poiKey: string) =>
    setHoveredPoiKey((current) => (current === poiKey ? null : current));

  const handleToggleOnlyHighlighted = () => setOnlyHighlighted((prev) => !prev);
  const handleToggleOnlyOperational = () => setOnlyOperational((prev) => !prev);

  const handleResetFilters = () => {
    setSelectedGroupIndex('ALL');
    setSearchQuery('');
    setOnlyHighlighted(false);
    setOnlyOperational(false);
  };

  const handleMapCreated = (map: MapboxMap, mapboxgl: MapboxModule) => {
    if (!location?.mapConfig) return;
    mapRef.current = map;
    mapboxModuleRef.current = mapboxgl;

    map.addControl(
      new mapboxgl.NavigationControl({ showCompass: false }),
      'top-right',
    );

    const { mapConfig, heading: locationHeading } = location;
    const projectMarker = new mapboxgl.Marker({ color: PROJECT_MARKER_COLOR })
      .setLngLat([mapConfig.lng, mapConfig.lat])
      .addTo(map);
    const projectEl = projectMarker.getElement();
    projectEl.setAttribute(
      'aria-label',
      locationHeading || mapConfig.address || 'Vị trí dự án',
    );
    projectEl.style.cursor = 'pointer';

    const projectLabel = mapConfig.address || locationHeading || 'Vị trí dự án';
    projectMarker.setPopup(
      new mapboxgl.Popup({ offset: 24, focusAfterOpen: false }).setText(
        projectLabel,
      ),
    );

    const handleProjectClick = () =>
      interactionCallbacksRef.current.onProjectMarkerClick();
    projectEl.addEventListener('click', handleProjectClick);
    projectListenerCleanupRef.current = () =>
      projectEl.removeEventListener('click', handleProjectClick);
    projectMarkerRef.current = projectMarker;

    const getVisiblePoiKey = (event: {
      features?: import('mapbox-gl').GeoJSONFeature[];
    }): string | null => {
      const features = event.features;
      if (!features?.length) return null;
      for (const feature of features) {
        const poiKey = feature?.properties?.poiKey;
        if (
          typeof poiKey === 'string' &&
          poiKey &&
          visiblePoiKeysRef.current.has(poiKey)
        ) {
          return poiKey;
        }
      }
      return null;
    };

    layerCleanupRef.current = bindLayerInteractions(
      map,
      LOCATION_POI_INTERACTIVE_LAYERS,
      {
        cursor: '',
        onClick: (event) => {
          const poiKey = getVisiblePoiKey(event);
          if (poiKey) {
            interactionCallbacksRef.current.onPoiLayerClick(poiKey);
          }
        },
        onMouseEnter: (event) => {
          const poiKey = getVisiblePoiKey(event);
          if (!poiKey) {
            map.getCanvas().style.cursor = '';
            interactionCallbacksRef.current.onPoiLayerHover(null);
            return;
          }
          map.getCanvas().style.cursor = 'pointer';
          interactionCallbacksRef.current.onPoiLayerHover(poiKey);
        },
        onMouseMove: (event) => {
          const poiKey = getVisiblePoiKey(event);
          if (!poiKey) {
            map.getCanvas().style.cursor = '';
            interactionCallbacksRef.current.onPoiLayerHover(null);
            return;
          }
          map.getCanvas().style.cursor = 'pointer';
          interactionCallbacksRef.current.onPoiLayerHover(poiKey);
        },
        onMouseLeave: () => {
          interactionCallbacksRef.current.onPoiLayerHover(null);
        },
      },
    );
  };

  const handleMapLoad = () => {
    const map = mapRef.current;
    if (map) {
      syncLocationPoiLayers(map, poiGeoJsonRef.current, {
        surface: surfaceRef.current,
        fromStyleLoad: true,
      });
      syncDashedLineLayer(
        map,
        CROW_FLIES_LINE_IDS,
        getRouteLineData(activeRouteRef.current),
        routePaintRef.current,
        true,
      );
    }
    setMapState((prev) =>
      prev.identity === mapIdentity && prev.status === 'ready'
        ? prev
        : { identity: mapIdentity, status: 'ready' },
    );
  };

  const handleMapError = () => {
    setMapState({ identity: mapIdentity, status: 'error' });
  };

  const handleCleanup = () => {
    layerCleanupRef.current?.();
    layerCleanupRef.current = null;
    projectListenerCleanupRef.current?.();
    projectListenerCleanupRef.current = null;
    projectMarkerRef.current?.remove();
    projectMarkerRef.current = null;
    mapboxModuleRef.current = null;
    mapRef.current = null;
  };

  return {
    location,
    externalMapUrl,
    mapWrapperRef,
    canRenderMap,
    mapIdentity,
    mapStatus,
    activeStyle,
    isSatellite,
    isDarkTheme,
    activeCrowFlies,
    filteredEntries,
    totalPoiCount,
    hasHighlightPois,
    hasUnderConstructionPois,
    hasPlannedPois,
    hasNonOperationalPois,
    activeCategories,
    selectedGroupIndex,
    setSelectedGroupIndex,
    searchQuery,
    setSearchQuery,
    onlyHighlighted,
    onlyOperational,
    effectiveActivePoiKey,
    effectiveHoveredPoiKey,
    handleToggleSatellite,
    handleRecenterProject,
    handleHoverPoiEnter,
    handleHoverPoiLeave,
    handleSelectPoi,
    handleFocusPoi,
    handleBlurPoi,
    handleToggleOnlyHighlighted,
    handleToggleOnlyOperational,
    handleResetFilters,
    handleMapCreated,
    handleMapLoad,
    handleMapError,
    handleCleanup,
  };
}
