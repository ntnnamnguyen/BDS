'use client';

import {
  Check,
  Compass,
  Copy,
  ExternalLink,
  Layers,
  LoaderCircle,
  MapPin,
  Route,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useEffect, useId, useMemo, useRef, useState } from 'react';

import {
  formatPoiDistance,
  LocationPoiPanel,
  normalizeViSearch,
  type FilteredLocationPoiEntry,
  type LocationPoiCoordinates,
  type LocationPoiGroup,
  type LocationPoiItem,
} from '@/features/projects/blocks/location/LocationPoiPanel';

import { getMotionDuration } from '@/features/projects/components/map/map-markers';
import { MapboxViewport } from '@/features/projects/components/map/MapboxViewport';
import {
  getPublicMapboxToken,
  type MapboxMap,
  type MapboxModule,
} from '@/features/projects/components/map/useMapboxMap';
import {
  areCoordinatesDistinct,
  boundedCoord,
  buildCrowFliesLineFeature,
  calculateCrowFliesMeters,
  formatCrowFliesDistance,
  MAPBOX_STYLE_URLS,
  unwrapBlockData,
  type MapboxStyleKey,
} from '@/features/projects/location';
import type { LocationBlockData } from '@/features/projects/schemas';
import { isPlainRecord } from '@/lib/format';
import { useHasMounted } from '@/lib/use-has-mounted';
import { cn } from '@/lib/utils';

type MapboxMarker = import('mapbox-gl').Marker;

interface LocationBlockProps {
  data: LocationBlockData | null;
}

type Coordinates = LocationPoiCoordinates;

interface NormalizedMapConfig extends Coordinates {
  address: string;
  style: MapboxStyleKey;
  zoom: number;
}

type NormalizedPoiItem = LocationPoiItem;

interface NormalizedLocation {
  address: string;
  description: string;
  heading: string;
  highlights: Array<{ content: string; title: string }>;
  mapConfig: NormalizedMapConfig | null;
  poiGroups: LocationPoiGroup[];
  tagline: string;
}

type MapStatus = 'error' | 'loading' | 'ready';

const PROJECT_MARKER_COLOR = '#63A68D';
const HIGHLIGHT_POI_MARKER_COLOR = '#8E6338';
const DEFAULT_POI_MARKER_COLOR = '#66625B';
const CROW_FLIES_SOURCE_ID = 'location-crow-flies-source';
const CROW_FLIES_CASING_LAYER_ID = 'location-crow-flies-casing';
const CROW_FLIES_LINE_LAYER_ID = 'location-crow-flies-line';

interface CrowFliesRoute {
  project: Coordinates;
  poi: Coordinates;
}

interface CrowFliesLineColors {
  casing: string;
  line: string;
}

function getCrowFliesLineColors(
  isDarkTheme: boolean,
  isSatellite: boolean,
): CrowFliesLineColors {
  if (isDarkTheme || isSatellite) {
    return {
      casing: 'rgba(16, 18, 17, 0.85)',
      line: '#D4AE76',
    };
  }
  return {
    casing: 'rgba(255, 255, 255, 0.9)',
    line: '#183930',
  };
}

function syncCrowFliesLine(
  map: MapboxMap,
  route: CrowFliesRoute | null,
  colors: CrowFliesLineColors,
  fromStyleLoad = false,
) {
  const data = route
    ? buildCrowFliesLineFeature(route.project, route.poi)
    : buildCrowFliesLineFeature(null, null);

  const existingSource = map.getSource(CROW_FLIES_SOURCE_ID);
  if (existingSource && 'setData' in existingSource) {
    (existingSource as import('mapbox-gl').GeoJSONSource).setData(data);
    if (map.getLayer(CROW_FLIES_CASING_LAYER_ID)) {
      map.setPaintProperty(CROW_FLIES_CASING_LAYER_ID, 'line-color', colors.casing);
    }
    if (map.getLayer(CROW_FLIES_LINE_LAYER_ID)) {
      map.setPaintProperty(CROW_FLIES_LINE_LAYER_ID, 'line-color', colors.line);
    }
    return;
  }

  if (!fromStyleLoad && !map.isStyleLoaded()) {
    return;
  }

  map.addSource(CROW_FLIES_SOURCE_ID, {
    type: 'geojson',
    data,
  });

  map.addLayer({
    id: CROW_FLIES_CASING_LAYER_ID,
    type: 'line',
    source: CROW_FLIES_SOURCE_ID,
    layout: {
      'line-cap': 'round',
      'line-join': 'round',
    },
    paint: {
      'line-color': colors.casing,
      'line-width': 4.5,
    },
  });

  map.addLayer({
    id: CROW_FLIES_LINE_LAYER_ID,
    type: 'line',
    source: CROW_FLIES_SOURCE_ID,
    layout: {
      'line-cap': 'round',
      'line-join': 'round',
    },
    paint: {
      'line-color': colors.line,
      'line-width': 2.5,
      'line-dasharray': [2, 2],
    },
  });
}

function focusProjectToPoi(
  map: MapboxMap,
  mapboxgl: MapboxModule | null,
  projectCoords: Coordinates,
  poiCoords: Coordinates,
  defaultZoom: number,
) {
  const duration = getMotionDuration(750);
  const container = map.getContainer();
  const width = container.clientWidth;
  const height = container.clientHeight;

  if (
    mapboxgl &&
    width > 0 &&
    height > 0 &&
    areCoordinatesDistinct(projectCoords, poiCoords)
  ) {
    const bounds = new mapboxgl.LngLatBounds();
    bounds.extend([projectCoords.lng, projectCoords.lat]);
    bounds.extend([poiCoords.lng, poiCoords.lat]);
    const padding = {
      top: Math.min(88, Math.floor(height * 0.24)),
      right: Math.min(60, Math.floor(width * 0.16)),
      bottom: Math.min(72, Math.floor(height * 0.2)),
      left: Math.min(60, Math.floor(width * 0.16)),
    };
    const maxZoom = Math.max(defaultZoom, 15.5);
    const camera = map.cameraForBounds(bounds, { padding, maxZoom });

    if (camera && Number.isFinite(camera.zoom)) {
      map.flyTo({
        ...camera,
        curve: 1.15,
        duration,
        essential: true,
      });
      return;
    }

    map.fitBounds(bounds, {
      padding,
      maxZoom,
      duration,
    });
    return;
  }

  map.flyTo({
    center: [poiCoords.lng, poiCoords.lat],
    zoom: Math.max(map.getZoom(), 15),
    duration: getMotionDuration(600),
    essential: true,
  });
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
    rawStyle === 'minimal-light' || rawStyle === 'satellite'
      ? rawStyle
      : 'luxury-dark';
  const rawZoom = rawMapConfig
    ? boundedCoord(rawMapConfig.zoom, 0, 22)
    : null;
  const mapConfig =
    rawMapConfig && coordinates
      ? {
          ...coordinates,
          address,
          style,
          zoom: rawZoom ?? 14,
        }
      : null;

  const poiGroups = Array.isArray(raw.poiGroups)
    ? raw.poiGroups.flatMap((candidate, groupIndex) => {
        if (!isPlainRecord(candidate) || !Array.isArray(candidate.items)) return [];

        const items = candidate.items.flatMap((item): NormalizedPoiItem[] => {
          if (!isPlainRecord(item)) return [];

          const name = textValue(item.name);
          const value = textValue(item.value);
          if (!name && !value) return [];

          const rawUnit = textValue(item.unit);
          const unit: NormalizedPoiItem['unit'] =
            rawUnit === 'min' || rawUnit === 'km' || rawUnit === 'm'
              ? rawUnit
              : '';

          return [
            {
              coordinates: normalizeCoordinates(item.coordinates),
              highlight: item.highlight === true,
              name: name || `Điểm kết nối ${groupIndex + 1}`,
              unit,
              value,
            },
          ];
        });

        if (items.length === 0) return [];
        return [
          {
            groupName:
              textValue(candidate.groupName) || `Kết nối ${groupIndex + 1}`,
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

function setMarkerPopupOpen(marker: MapboxMarker | null | undefined, open: boolean) {
  const popup = marker?.getPopup();
  if (!marker || !popup) return;
  if (popup.isOpen() !== open) {
    marker.togglePopup();
  }
}

function addLocationMarkers(
  map: MapboxMap,
  mapboxgl: MapboxModule,
  location: NormalizedLocation,
  callbacks: {
    onProjectMarkerClick: (marker: MapboxMarker) => void;
    onPoiMarkerClick: (poiKey: string, coords: Coordinates, marker: MapboxMarker) => void;
    onPoiMarkerHover: (poiKey: string | null) => void;
  },
): {
  projectMarker: MapboxMarker | null;
  poiMarkers: Map<string, MapboxMarker>;
  removeListeners: () => void;
} {
  const { mapConfig, heading: locationHeading, poiGroups } = location;
  const poiMarkers = new Map<string, MapboxMarker>();
  const cleanups: Array<() => void> = [];
  if (!mapConfig) {
    return { projectMarker: null, poiMarkers, removeListeners: () => {} };
  }

  map.addControl(
    new mapboxgl.NavigationControl({ showCompass: false }),
    'top-right',
  );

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

  const handleProjectClick = () => callbacks.onProjectMarkerClick(projectMarker);
  projectEl.addEventListener('click', handleProjectClick);
  cleanups.push(() => projectEl.removeEventListener('click', handleProjectClick));

  poiGroups.forEach((group, groupIndex) => {
    group.items.forEach((item, itemIndex) => {
      const coords = item.coordinates;
      if (!coords) return;

      const poiKey = buildPoiKey(groupIndex, itemIndex);
      const marker = new mapboxgl.Marker({
        color: item.highlight
          ? HIGHLIGHT_POI_MARKER_COLOR
          : DEFAULT_POI_MARKER_COLOR,
        scale: item.highlight ? 0.8 : 0.65,
      })
        .setLngLat([coords.lng, coords.lat])
        .setPopup(
          new mapboxgl.Popup({ offset: 18, focusAfterOpen: false }).setText(
            [item.name, formatPoiDistance(item.value, item.unit)]
              .filter(Boolean)
              .join(' — '),
          ),
        )
        .addTo(map);
      const markerEl = marker.getElement();
      markerEl.setAttribute('aria-label', item.name);
      markerEl.style.cursor = 'pointer';
      const handlePoiClick = () =>
        callbacks.onPoiMarkerClick(poiKey, coords, marker);
      const handlePoiEnter = () => callbacks.onPoiMarkerHover(poiKey);
      const handlePoiLeave = () => callbacks.onPoiMarkerHover(null);
      markerEl.addEventListener('click', handlePoiClick);
      markerEl.addEventListener('mouseenter', handlePoiEnter);
      markerEl.addEventListener('mouseleave', handlePoiLeave);
      cleanups.push(() => {
        markerEl.removeEventListener('click', handlePoiClick);
        markerEl.removeEventListener('mouseenter', handlePoiEnter);
        markerEl.removeEventListener('mouseleave', handlePoiLeave);
      });
      poiMarkers.set(poiKey, marker);
    });
  });

  return {
    projectMarker,
    poiMarkers,
    removeListeners: () => {
      for (const cleanup of cleanups) cleanup();
    },
  };
}

export function LocationBlock({ data }: LocationBlockProps) {
  const headingId = useId();
  const mapRef = useRef<MapboxMap | null>(null);
  const mapboxModuleRef = useRef<MapboxModule | null>(null);
  const mapWrapperRef = useRef<HTMLDivElement>(null);
  const projectMarkerRef = useRef<MapboxMarker | null>(null);
  const poiMarkersRef = useRef<Map<string, MapboxMarker>>(new Map());
  const markerListenersCleanupRef = useRef<(() => void) | null>(null);
  const styleLoadCleanupRef = useRef<(() => void) | null>(null);
  const hoverLeaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const { resolvedTheme } = useTheme();
  const hasMounted = useHasMounted();
  const isDarkTheme = hasMounted && resolvedTheme === 'dark';
  const location = useMemo(() => normalizeLocation(data), [data]);
  const hasPublicToken = Boolean(getPublicMapboxToken());
  const [styleOverride, setStyleOverride] = useState<'theme' | 'satellite' | null>(
    null,
  );
  const [activePoiKey, setActivePoiKey] = useState<string | null>(null);
  const [hoveredPoiKey, setHoveredPoiKey] = useState<string | null>(null);
  const [isAddressCopied, setIsAddressCopied] = useState(false);
  const isSatellite =
    styleOverride !== null
      ? styleOverride === 'satellite'
      : location?.mapConfig?.style === 'satellite';
  const effectiveMapStyle: MapboxStyleKey | null = location?.mapConfig
    ? isSatellite
      ? 'satellite'
      : isDarkTheme
        ? 'luxury-dark'
        : 'minimal-light'
    : null;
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

  if (mapIdentity !== prevMapIdentity) {
    setPrevMapIdentity(mapIdentity);
    setSelectedGroupIndex('ALL');
    setSearchQuery('');
    setOnlyHighlighted(false);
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

  const totalPoiCount = allPoiEntries.length;
  const hasHighlightPois = useMemo(
    () => allPoiEntries.some((entry) => entry.item.highlight),
    [allPoiEntries],
  );

  const normalizedSearch = normalizeViSearch(searchQuery);
  const filteredEntries = useMemo(() => {
    return allPoiEntries.filter((entry) => {
      if (
        selectedGroupIndex !== 'ALL' &&
        entry.groupIndex !== selectedGroupIndex
      ) {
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
  }, [allPoiEntries, normalizedSearch, onlyHighlighted, selectedGroupIndex]);

  const visiblePoiKeys = useMemo(
    () => new Set(filteredEntries.map((entry) => entry.poiKey)),
    [filteredEntries],
  );

  const effectiveActivePoiKey =
    activePoiKey && visiblePoiKeys.has(activePoiKey) ? activePoiKey : null;
  const effectiveHoveredPoiKey =
    hoveredPoiKey && visiblePoiKeys.has(hoveredPoiKey) ? hoveredPoiKey : null;
  const displayedPoiKey = effectiveHoveredPoiKey ?? effectiveActivePoiKey;

  const [mapState, setMapState] = useState<{
    identity: string;
    status: MapStatus;
  }>({ identity: '', status: 'loading' });

  const canRenderMap = Boolean(
    location?.mapConfig && hasPublicToken && mapIdentity,
  );
  const mapStatus: MapStatus | 'unavailable' = canRenderMap
    ? mapState.identity === mapIdentity
      ? mapState.status
      : 'loading'
    : 'unavailable';

  const activeStyle =
    effectiveMapStyle ?? location?.mapConfig?.style ?? 'luxury-dark';

  const activePoiItem = useMemo(() => {
    if (!displayedPoiKey || !location) return null;
    for (let groupIndex = 0; groupIndex < location.poiGroups.length; groupIndex += 1) {
      const group = location.poiGroups[groupIndex];
      if (!group) continue;
      for (let itemIndex = 0; itemIndex < group.items.length; itemIndex += 1) {
        if (buildPoiKey(groupIndex, itemIndex) === displayedPoiKey) {
          return group.items[itemIndex] ?? null;
        }
      }
    }
    return null;
  }, [displayedPoiKey, location]);

  const activeRoute = useMemo<CrowFliesRoute | null>(() => {
    if (!location?.mapConfig || !activePoiItem?.coordinates) return null;
    return {
      project: { lat: location.mapConfig.lat, lng: location.mapConfig.lng },
      poi: activePoiItem.coordinates,
    };
  }, [location, activePoiItem]);

  const routeColors = useMemo(
    () => getCrowFliesLineColors(isDarkTheme, isSatellite),
    [isDarkTheme, isSatellite],
  );

  const activeRouteRef = useRef<CrowFliesRoute | null>(activeRoute);
  const routeColorsRef = useRef<CrowFliesLineColors>(routeColors);
  const activePoiKeyRef = useRef<string | null>(effectiveActivePoiKey);

  useEffect(() => {
    activeRouteRef.current = activeRoute;
  }, [activeRoute]);

  useEffect(() => {
    routeColorsRef.current = routeColors;
  }, [routeColors]);

  useEffect(() => {
    activePoiKeyRef.current = effectiveActivePoiKey;
  }, [effectiveActivePoiKey]);

  useEffect(() => {
    return () => {
      if (hoverLeaveTimeoutRef.current) {
        clearTimeout(hoverLeaveTimeoutRef.current);
      }
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || mapStatus !== 'ready') return;
    syncCrowFliesLine(map, activeRoute, routeColors);
  }, [activeRoute, routeColors, mapStatus]);

  useEffect(() => {
    if (mapStatus !== 'ready') return;
    for (const [poiKey, marker] of poiMarkersRef.current.entries()) {
      const markerEl = marker.getElement();
      const isVisible = visiblePoiKeys.has(poiKey);
      markerEl.style.opacity = isVisible ? '1' : '0.18';
      markerEl.style.pointerEvents = isVisible ? 'auto' : 'none';
      markerEl.style.zIndex = isVisible ? '1' : '0';
      if (!isVisible) {
        setMarkerPopupOpen(marker, false);
      }
    }
  }, [visiblePoiKeys, mapStatus]);

  const closeAllPopups = (exceptMarker?: MapboxMarker | null) => {
    if (projectMarkerRef.current !== exceptMarker) {
      setMarkerPopupOpen(projectMarkerRef.current, false);
    }
    for (const marker of poiMarkersRef.current.values()) {
      if (marker !== exceptMarker) {
        setMarkerPopupOpen(marker, false);
      }
    }
  };

  const markerCallbacksRef = useRef<{
    onProjectMarkerClick: (marker: MapboxMarker) => void;
    onPoiMarkerClick: (
      poiKey: string,
      coords: Coordinates,
      marker: MapboxMarker,
    ) => void;
    onPoiMarkerHover: (poiKey: string | null) => void;
  }>({
    onProjectMarkerClick: () => {},
    onPoiMarkerClick: () => {},
    onPoiMarkerHover: () => {},
  });

  useEffect(() => {
    markerCallbacksRef.current = {
      onProjectMarkerClick: (marker: MapboxMarker) => {
        if (hoverLeaveTimeoutRef.current) {
          clearTimeout(hoverLeaveTimeoutRef.current);
          hoverLeaveTimeoutRef.current = null;
        }
        closeAllPopups(marker);
        setHoveredPoiKey(null);
        activePoiKeyRef.current = null;
        setActivePoiKey(null);
      },
      onPoiMarkerClick: (
        poiKey: string,
        coords: Coordinates,
        marker: MapboxMarker,
      ) => {
        if (hoverLeaveTimeoutRef.current) {
          clearTimeout(hoverLeaveTimeoutRef.current);
          hoverLeaveTimeoutRef.current = null;
        }
        const map = mapRef.current;
        const config = location?.mapConfig;
        closeAllPopups(marker);
        setHoveredPoiKey(null);
        activePoiKeyRef.current = poiKey;
        setActivePoiKey(poiKey);
        if (map && config) {
          focusProjectToPoi(
            map,
            mapboxModuleRef.current,
            config,
            coords,
            config.zoom,
          );
        }
      },
      onPoiMarkerHover: (poiKey: string | null) => {
        setHoveredPoiKey(poiKey);
      },
    };
  });

  if (!location) {
    return (
      <section
        aria-live="polite"
        className="border border-tlc-border bg-tlc-surface px-6 py-16 text-center"
      >
        <MapPin aria-hidden="true" className="mx-auto size-8 text-tlc-pine" />
        <h2 className="mt-5 font-heading text-2xl font-semibold text-tlc-ink">
          Vị trí đang được cập nhật
        </h2>
        <p className="mx-auto mt-3 max-w-xl text-sm text-tlc-muted">
          Thông tin địa chỉ và kết nối khu vực sẽ sớm được bổ sung.
        </p>
      </section>
    );
  }

  const externalMapUrl = buildExternalMapUrl(location);
  const address = location.address;
  const activeCrowFlies =
    activeRoute && activePoiItem && areCoordinatesDistinct(activeRoute.project, activeRoute.poi)
      ? {
          name: activePoiItem.name,
          distanceLabel: formatCrowFliesDistance(
            calculateCrowFliesMeters(activeRoute.project, activeRoute.poi),
          ),
        }
      : null;

  const findPoiCoordsByKey = (poiKey: string): Coordinates | null => {
    for (let groupIndex = 0; groupIndex < location.poiGroups.length; groupIndex += 1) {
      const group = location.poiGroups[groupIndex];
      if (!group) continue;
      for (let itemIndex = 0; itemIndex < group.items.length; itemIndex += 1) {
        if (buildPoiKey(groupIndex, itemIndex) === poiKey) {
          return group.items[itemIndex]?.coordinates ?? null;
        }
      }
    }
    return null;
  };

  const clearHoverLeaveTimeout = () => {
    if (hoverLeaveTimeoutRef.current) {
      clearTimeout(hoverLeaveTimeoutRef.current);
      hoverLeaveTimeoutRef.current = null;
    }
  };

  const handleRecenterProject = () => {
    const map = mapRef.current;
    const config = location.mapConfig;
    if (!map || !config) return;

    clearHoverLeaveTimeout();
    setHoveredPoiKey(null);
    activePoiKeyRef.current = null;
    setActivePoiKey(null);
    activeRouteRef.current = null;
    syncCrowFliesLine(map, null, routeColorsRef.current);
    closeAllPopups();
    setMarkerPopupOpen(projectMarkerRef.current, true);
    map.flyTo({
      center: [config.lng, config.lat],
      zoom: config.zoom,
      duration: getMotionDuration(550),
    });
  };

  const handleHoverPoiEnter = (poiKey: string, coords: Coordinates) => {
    clearHoverLeaveTimeout();
    setHoveredPoiKey(poiKey);

    const map = mapRef.current;
    const config = location.mapConfig;
    if (!map || !config || mapStatus !== 'ready') return;

    const nextRoute: CrowFliesRoute = {
      project: { lat: config.lat, lng: config.lng },
      poi: coords,
    };
    activeRouteRef.current = nextRoute;
    syncCrowFliesLine(map, nextRoute, routeColorsRef.current);
    closeAllPopups();
    setMarkerPopupOpen(poiMarkersRef.current.get(poiKey), true);
    focusProjectToPoi(map, mapboxModuleRef.current, config, coords, config.zoom);
  };

  const handleHoverPoiLeave = (poiKey: string) => {
    clearHoverLeaveTimeout();
    hoverLeaveTimeoutRef.current = setTimeout(() => {
      hoverLeaveTimeoutRef.current = null;
      setHoveredPoiKey((current) => (current === poiKey ? null : current));

      const map = mapRef.current;
      const config = location.mapConfig;
      if (!map || !config || mapStatus !== 'ready') return;

      const pinnedKey = activePoiKeyRef.current;
      const pinnedCoords = pinnedKey ? findPoiCoordsByKey(pinnedKey) : null;
      if (pinnedKey && pinnedCoords) {
        const pinnedRoute: CrowFliesRoute = {
          project: { lat: config.lat, lng: config.lng },
          poi: pinnedCoords,
        };
        activeRouteRef.current = pinnedRoute;
        syncCrowFliesLine(map, pinnedRoute, routeColorsRef.current);
        closeAllPopups();
        setMarkerPopupOpen(poiMarkersRef.current.get(pinnedKey), true);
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
      syncCrowFliesLine(map, null, routeColorsRef.current);
      closeAllPopups();
      map.flyTo({
        center: [config.lng, config.lat],
        zoom: config.zoom,
        duration: getMotionDuration(550),
      });
    }, 160);
  };

  const handleSelectPoi = (poiKey: string, coords: Coordinates) => {
    const map = mapRef.current;
    const config = location.mapConfig;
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
    syncCrowFliesLine(map, nextRoute, routeColorsRef.current);
    closeAllPopups();
    setMarkerPopupOpen(poiMarkersRef.current.get(poiKey), true);
    focusProjectToPoi(map, mapboxModuleRef.current, config, coords, config.zoom);

    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      mapWrapperRef.current?.scrollIntoView({
        behavior: getMotionDuration(1) > 0 ? 'smooth' : 'auto',
        block: 'nearest',
      });
    }
  };

  const handleCopyAddress = async () => {
    if (!address) return;
    let copied = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(address);
        copied = true;
      }
    } catch {
      copied = false;
    }

    if (!copied && typeof document !== 'undefined') {
      try {
        const textarea = document.createElement('textarea');
        textarea.value = address;
        textarea.setAttribute('readonly', '');
        textarea.style.position = 'fixed';
        textarea.style.opacity = '0';
        document.body.appendChild(textarea);
        textarea.select();
        copied = document.execCommand('copy');
        document.body.removeChild(textarea);
      } catch {
        copied = false;
      }
    }

    if (copied) {
      setIsAddressCopied(true);
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
      copyTimeoutRef.current = setTimeout(() => {
        copyTimeoutRef.current = null;
        setIsAddressCopied(false);
      }, 2000);
    }
  };

  const handleResetFilters = () => {
    setSelectedGroupIndex('ALL');
    setSearchQuery('');
    setOnlyHighlighted(false);
  };

  return (
    <section aria-labelledby={headingId} className="bg-tlc-canvas py-14 sm:py-16">
      <div className="mx-auto grid max-w-7xl min-w-0 grid-cols-1 gap-6 px-4 sm:px-6 lg:grid-cols-[minmax(0,38%)_minmax(0,62%)] lg:items-stretch lg:gap-8 lg:px-8">
        <div className="flex min-w-0 flex-col gap-5">
          <header className="space-y-3">
            {location.tagline && (
              <p className="font-sans text-xs font-medium text-tlc-pine">
                {location.tagline}
              </p>
            )}
            <h2
              id={headingId}
              className="font-heading text-3xl font-normal leading-tight text-tlc-ink md:text-4xl"
            >
              {location.heading || 'Vị trí dự án'}
            </h2>
            {location.description && (
              <p className="text-sm leading-relaxed text-tlc-body sm:text-[15px]">
                {location.description}
              </p>
            )}
          </header>

          {address && (
            <div className="flex items-center justify-between gap-3 rounded-[4px] border border-tlc-border border-l-2 border-l-tlc-pine bg-tlc-surface px-3.5 py-2.5">
              <div className="min-w-0 flex-1">
                <p className="font-sans text-[12px] font-medium text-tlc-muted">
                  Địa chỉ thực địa
                </p>
                <p className="mt-0.5 truncate font-sans text-sm font-medium text-tlc-ink" title={address}>
                  {address}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1.5">
                <button
                  type="button"
                  onClick={handleCopyAddress}
                  aria-label={isAddressCopied ? 'Đã sao chép địa chỉ' : 'Sao chép địa chỉ'}
                  className={cn(
                    'inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[4px] border px-2.5 font-sans text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine',
                    isAddressCopied
                      ? 'border-tlc-pine bg-tlc-pine-tint text-tlc-pine'
                      : 'border-tlc-border bg-tlc-elevated text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-canvas',
                  )}
                >
                  {isAddressCopied ? (
                    <>
                      <Check className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Đã chép</span>
                    </>
                  ) : (
                    <>
                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                      <span>Sao chép</span>
                    </>
                  )}
                </button>
                {externalMapUrl && (
                  <a
                    href={externalMapUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label="Mở địa chỉ trên Google Maps"
                    title="Mở trên Google Maps"
                    className="inline-flex h-8 w-8 items-center justify-center rounded-[4px] border border-tlc-border bg-tlc-elevated text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine dark:bg-tlc-canvas"
                  >
                    <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                  </a>
                )}
              </div>
            </div>
          )}

          {totalPoiCount > 0 && (
            <LocationPoiPanel
              poiGroups={location.poiGroups}
              filteredEntries={filteredEntries}
              totalPoiCount={totalPoiCount}
              hasHighlightPois={hasHighlightPois}
              selectedGroupIndex={selectedGroupIndex}
              onSelectGroupIndex={setSelectedGroupIndex}
              searchQuery={searchQuery}
              onSearchQueryChange={setSearchQuery}
              onlyHighlighted={onlyHighlighted}
              onToggleOnlyHighlighted={() =>
                setOnlyHighlighted((prev) => !prev)
              }
              onResetFilters={handleResetFilters}
              activePoiKey={effectiveActivePoiKey}
              hoveredPoiKey={effectiveHoveredPoiKey}
              mapReady={mapStatus === 'ready'}
              onHoverPoiEnter={handleHoverPoiEnter}
              onHoverPoiLeave={handleHoverPoiLeave}
              onFocusPoi={setHoveredPoiKey}
              onBlurPoi={(poiKey) =>
                setHoveredPoiKey((current) => (current === poiKey ? null : current))
              }
              onSelectPoi={handleSelectPoi}
            />
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <div ref={mapWrapperRef} className="min-w-0 flex-1">
            <MapboxViewport
            enabled={canRenderMap}
            styleUrl={MAPBOX_STYLE_URLS[activeStyle]}
            center={[
              location.mapConfig?.lng ?? 105.806,
              location.mapConfig?.lat ?? 21.064,
            ]}
            zoom={location.mapConfig?.zoom ?? 14}
            minZoom={5}
            scrollZoom="pinch-only"
            cooperativeGestures={false}
            ariaLabel={`Bản đồ vị trí ${location.heading || location.mapConfig?.address || 'dự án'}`}
            initKey={mapIdentity}
            onMapCreated={(map, mapboxgl) => {
              mapRef.current = map;
              mapboxModuleRef.current = mapboxgl;
              const { projectMarker, poiMarkers, removeListeners } =
                addLocationMarkers(map, mapboxgl, location, {
                  onProjectMarkerClick: (marker) =>
                    markerCallbacksRef.current.onProjectMarkerClick(marker),
                  onPoiMarkerClick: (poiKey, coords, marker) =>
                    markerCallbacksRef.current.onPoiMarkerClick(
                      poiKey,
                      coords,
                      marker,
                    ),
                  onPoiMarkerHover: (poiKey) =>
                    markerCallbacksRef.current.onPoiMarkerHover(poiKey),
                });
              projectMarkerRef.current = projectMarker;
              poiMarkersRef.current = poiMarkers;
              markerListenersCleanupRef.current = removeListeners;

              const handleStyleLoad = () => {
                syncCrowFliesLine(
                  map,
                  activeRouteRef.current,
                  routeColorsRef.current,
                  true,
                );
              };
              map.on('style.load', handleStyleLoad);
              styleLoadCleanupRef.current = () => {
                map.off('style.load', handleStyleLoad);
              };
            }}
            onMapLoad={() => {
              const map = mapRef.current;
              if (map) {
                syncCrowFliesLine(
                  map,
                  activeRouteRef.current,
                  routeColorsRef.current,
                  true,
                );
              }
              setMapState({ identity: mapIdentity, status: 'ready' });
            }}
            onMapError={() => setMapState({ identity: mapIdentity, status: 'error' })}
            onCleanup={() => {
              styleLoadCleanupRef.current?.();
              styleLoadCleanupRef.current = null;
              markerListenersCleanupRef.current?.();
              markerListenersCleanupRef.current = null;
              projectMarkerRef.current?.remove();
              projectMarkerRef.current = null;
              for (const marker of poiMarkersRef.current.values()) {
                marker.remove();
              }
              poiMarkersRef.current.clear();
              mapboxModuleRef.current = null;
              mapRef.current = null;
            }}
            className="h-full min-h-[340px] rounded-none border border-tlc-border bg-tlc-scrim lg:min-h-[460px]"
            canvasClassName="absolute inset-0"
          >
            {mapStatus === 'ready' && (
              <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setStyleOverride(isSatellite ? 'theme' : 'satellite')
                  }
                  aria-pressed={isSatellite}
                  title="Chuyển nền bản đồ tiêu chuẩn / vệ tinh"
                  className={cn(
                    'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[4px] border px-2.5 text-[12px] font-medium backdrop-blur-sm transition-colors',
                    isSatellite
                      ? 'border-tlc-pine bg-tlc-pine text-tlc-pine-on'
                      : 'border-tlc-border bg-tlc-elevated/95 text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine',
                  )}
                >
                  <Layers className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{isSatellite ? 'Vệ tinh' : 'Bản đồ'}</span>
                </button>

                <button
                  type="button"
                  onClick={handleRecenterProject}
                  title="Đưa bản đồ về vị trí dự án"
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-elevated/95 px-2.5 text-[12px] font-medium text-tlc-ink backdrop-blur-sm transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                >
                  <Compass className="h-3.5 w-3.5 text-tlc-pine" aria-hidden="true" />
                  <span>Về tâm dự án</span>
                </button>
              </div>
            )}

            {mapStatus === 'ready' && activeCrowFlies && (
              <div className="pointer-events-none absolute bottom-3 left-3 z-10 inline-flex max-w-[calc(100%-1.5rem)] items-center gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-elevated/95 px-2.5 py-1.5 text-[12px] font-medium text-tlc-ink backdrop-blur-sm sm:max-w-[calc(100%-16rem)]">
                <Route className="h-3.5 w-3.5 shrink-0 text-tlc-bronze" aria-hidden="true" />
                <span className="truncate">
                  Chim bay tới {activeCrowFlies.name}:
                </span>
                <span className="metric-value font-sans font-semibold text-tlc-bronze">
                  {activeCrowFlies.distanceLabel}
                </span>
              </div>
            )}

            {mapStatus === 'ready' && (
              <div
                aria-label="Chú giải bản đồ"
                className="pointer-events-none absolute right-3 bottom-3 z-10 hidden items-center gap-3 rounded-[4px] border border-tlc-border bg-tlc-elevated/95 px-2.5 py-1.5 text-[12px] font-medium text-tlc-ink backdrop-blur-sm sm:inline-flex"
              >
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: PROJECT_MARKER_COLOR }}
                  />
                  <span>Dự án</span>
                </span>
                {hasHighlightPois && (
                  <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                    <span
                      aria-hidden="true"
                      className="h-1.5 w-1.5 rounded-full"
                      style={{ backgroundColor: HIGHLIGHT_POI_MARKER_COLOR }}
                    />
                    <span>Nổi bật</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 rounded-full"
                    style={{ backgroundColor: DEFAULT_POI_MARKER_COLOR }}
                  />
                  <span>Lân cận</span>
                </span>
              </div>
            )}

          {mapStatus !== 'ready' && (
            <div
              aria-live="polite"
              className="absolute inset-0 z-10 flex items-center justify-center bg-tlc-surface px-6 py-8 text-tlc-ink sm:px-8"
              role="status"
            >
              <div className="w-full max-w-md space-y-5 rounded-[4px] border border-tlc-border bg-tlc-elevated p-6 text-center dark:bg-tlc-surface">
                {mapStatus === 'loading' ? (
                  <LoaderCircle
                    aria-hidden="true"
                    className="mx-auto size-8 animate-spin text-tlc-pine"
                  />
                ) : (
                  <MapPin
                    aria-hidden="true"
                    className="mx-auto size-9 text-tlc-pine"
                  />
                )}
                <div>
                  <p className="font-sans text-xs font-medium text-tlc-pine">
                    {mapStatus === 'loading'
                      ? 'Đang kết nối bản đồ'
                      : 'Sơ đồ tọa độ & Liên kết vùng thực địa'}
                  </p>
                  <p className="mt-1.5 font-heading text-xl font-medium text-tlc-ink">
                    {location.address || location.heading || 'Vị trí dự án tại Hà Nội'}
                  </p>
                  {location.mapConfig ? (
                    <p className="mt-2 font-mono text-xs tabular-nums text-tlc-muted">
                      GPS: {location.mapConfig.lat.toFixed(4)}° N,{' '}
                      {location.mapConfig.lng.toFixed(4)}° E · Zoom {location.mapConfig.zoom}x
                    </p>
                  ) : (
                    <p className="mt-2 text-xs text-tlc-muted">
                      Tọa độ dự án đang được chuẩn hóa theo quy hoạch 1/500.
                    </p>
                  )}
                </div>

                {location.poiGroups.length > 0 && (
                  <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                    {location.poiGroups
                      .flatMap((group) => group.items)
                      .slice(0, 4)
                      .map((poi, idx) => (
                        <span
                          key={`${poi.name}-${idx}`}
                          className="rounded-[4px] border border-tlc-border bg-tlc-surface px-2.5 py-1 text-[12px] font-medium text-tlc-body dark:bg-tlc-elevated"
                        >
                          {poi.name}
                          {poi.value
                            ? ` · ${formatPoiDistance(poi.value, poi.unit)}`
                            : ''}
                        </span>
                      ))}
                  </div>
                )}

                {externalMapUrl && mapStatus !== 'loading' && (
                  <a
                    className="inline-flex h-10 items-center gap-2 rounded-[4px] bg-tlc-pine px-4 text-xs font-medium text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
                    href={externalMapUrl}
                    rel="noopener noreferrer"
                    target="_blank"
                  >
                    Mở vị trí chính xác trên Google Maps
                    <ExternalLink aria-hidden="true" className="size-3.5" />
                  </a>
                )}
              </div>
            </div>
          )}
            </MapboxViewport>
          </div>

          {location.highlights.length > 0 && (
            <div
              className="grid shrink-0 grid-cols-1 gap-3 sm:grid-cols-2"
              aria-label="Đặc quyền vị trí"
            >
              {location.highlights.map((highlight, index) => (
                <div
                  key={`${highlight.title}-${index}`}
                  className="rounded-[4px] border border-tlc-border bg-tlc-surface px-4 py-3"
                >
                  {highlight.title && (
                    <h3 className="font-heading text-sm font-medium text-tlc-ink">
                      {highlight.title}
                    </h3>
                  )}
                  {highlight.content && (
                    <p className="mt-1 text-xs leading-relaxed text-tlc-body">
                      {highlight.content}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
