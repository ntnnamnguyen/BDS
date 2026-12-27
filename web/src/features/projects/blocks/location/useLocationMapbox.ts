'use client';

import { useTheme } from 'next-themes';
import { useEffect, useMemo, useRef, useState } from 'react';

import {
  POI_STATUS_META,
  resolvePoiCategoryColor,
  resolvePoiItemCategory,
  resolvePoiItemStatus,
  type CanonicalPoiCategory,
  type PoiOperationalStatus,
} from '@/features/pois/visuals';
import {
  formatPoiDistance,
  normalizeViSearch,
  type FilteredLocationPoiEntry,
  type LocationPoiCoordinates,
  type LocationPoiGroup,
  type LocationPoiItem,
} from '@/features/projects/blocks/location/LocationPoiPanel';
import { getMotionDuration } from '@/features/projects/components/map/map-markers';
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
  unwrapBlockData,
  type MapboxStyleKey,
} from '@/features/projects/location';
import type { LocationBlockData } from '@/features/projects/schemas';
import { isPlainRecord } from '@/lib/format';
import { useHasMounted } from '@/lib/use-has-mounted';

type MapboxMarker = import('mapbox-gl').Marker;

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

interface CrowFliesLineColors {
  casing: string;
  line: string;
}

export const PROJECT_MARKER_COLOR = '#63A68D';
export const HIGHLIGHT_POI_MARKER_COLOR = '#8E6338';
export const DEFAULT_POI_MARKER_COLOR = '#66625B';

const CROW_FLIES_SOURCE_ID = 'location-crow-flies-source';
const CROW_FLIES_CASING_LAYER_ID = 'location-crow-flies-casing';
const CROW_FLIES_LINE_LAYER_ID = 'location-crow-flies-line';

function getCrowFliesLineColors(
  isDarkTheme: boolean,
  isSatellite: boolean,
): CrowFliesLineColors {
  if (isDarkTheme || isSatellite) {
    return { casing: 'rgba(16, 18, 17, 0.85)', line: '#D4AE76' };
  }
  return { casing: 'rgba(255, 255, 255, 0.9)', line: '#183930' };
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

  map.addSource(CROW_FLIES_SOURCE_ID, { type: 'geojson', data });
  map.addLayer({
    id: CROW_FLIES_CASING_LAYER_ID,
    type: 'line',
    source: CROW_FLIES_SOURCE_ID,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: { 'line-color': colors.casing, 'line-width': 4.5 },
  });
  map.addLayer({
    id: CROW_FLIES_LINE_LAYER_ID,
    type: 'line',
    source: CROW_FLIES_SOURCE_ID,
    layout: { 'line-cap': 'round', 'line-join': 'round' },
    paint: {
      'line-color': colors.line,
      'line-width': 2.5,
      'line-dasharray': [2, 2],
    },
  });
}

function updatePoiMarkerDotSvg(
  button: HTMLElement,
  options: {
    color: string;
    status: PoiOperationalStatus;
    highlight: boolean;
    isDarkSurface: boolean;
  },
) {
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const px = options.highlight ? 16 : 13;
  const cutColor = options.isDarkSurface ? '#101211' : '#FFFFFF';

  const svg = document.createElementNS(SVG_NS, 'svg');
  svg.setAttribute('width', String(px));
  svg.setAttribute('height', String(px));
  svg.setAttribute('viewBox', '0 0 14 14');
  svg.setAttribute('fill', 'none');
  svg.setAttribute('aria-hidden', 'true');

  if (options.status === 'OPERATIONAL') {
    const circle = document.createElementNS(SVG_NS, 'circle');
    circle.setAttribute('cx', '7');
    circle.setAttribute('cy', '7');
    circle.setAttribute('r', '5.2');
    circle.setAttribute('fill', options.color);
    circle.setAttribute('stroke', cutColor);
    circle.setAttribute('stroke-width', '1.4');
    svg.appendChild(circle);
  } else if (options.status === 'UNDER_CONSTRUCTION') {
    const outer = document.createElementNS(SVG_NS, 'circle');
    outer.setAttribute('cx', '7');
    outer.setAttribute('cy', '7');
    outer.setAttribute('r', '5.6');
    outer.setAttribute('fill', cutColor);
    outer.setAttribute('stroke', options.color);
    outer.setAttribute('stroke-width', '1.6');
    const core = document.createElementNS(SVG_NS, 'circle');
    core.setAttribute('cx', '7');
    core.setAttribute('cy', '7');
    core.setAttribute('r', '2.7');
    core.setAttribute('fill', options.color);
    svg.appendChild(outer);
    svg.appendChild(core);
  } else {
    const ring = document.createElementNS(SVG_NS, 'circle');
    ring.setAttribute('cx', '7');
    ring.setAttribute('cy', '7');
    ring.setAttribute('r', '4.8');
    ring.setAttribute('fill', cutColor);
    ring.setAttribute('fill-opacity', '0.88');
    ring.setAttribute('stroke', options.color);
    ring.setAttribute('stroke-width', '2.2');
    svg.appendChild(ring);
  }

  button.replaceChildren(svg);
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
      map.flyTo({ ...camera, curve: 1.15, duration, essential: true });
      return;
    }

    map.fitBounds(bounds, { padding, maxZoom, duration });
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
  isDarkSurface: boolean,
  callbacks: {
    onProjectMarkerClick: (marker: MapboxMarker) => void;
    onPoiMarkerClick: (poiKey: string, coords: Coordinates, marker: MapboxMarker) => void;
    onPoiMarkerHover: (poiKey: string | null) => void;
  },
): {
  projectMarker: MapboxMarker | null;
  poiMarkers: Map<string, MapboxMarker>;
  poiItemsByKey: Map<string, LocationPoiItem>;
  removeListeners: () => void;
} {
  const { mapConfig, heading: locationHeading, poiGroups } = location;
  const poiMarkers = new Map<string, MapboxMarker>();
  const poiItemsByKey = new Map<string, LocationPoiItem>();
  const cleanups: Array<() => void> = [];
  if (!mapConfig) {
    return {
      projectMarker: null,
      poiMarkers,
      poiItemsByKey,
      removeListeners: () => {},
    };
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
    new mapboxgl.Popup({ offset: 24, focusAfterOpen: false }).setText(projectLabel),
  );

  const handleProjectClick = () => callbacks.onProjectMarkerClick(projectMarker);
  projectEl.addEventListener('click', handleProjectClick);
  cleanups.push(() => projectEl.removeEventListener('click', handleProjectClick));

  poiGroups.forEach((group, groupIndex) => {
    group.items.forEach((item, itemIndex) => {
      const coords = item.coordinates;
      if (!coords) return;

      const poiKey = buildPoiKey(groupIndex, itemIndex);
      const markerBtn = document.createElement('button');
      markerBtn.type = 'button';
      markerBtn.style.display = 'inline-flex';
      markerBtn.style.alignItems = 'center';
      markerBtn.style.justifyContent = 'center';
      markerBtn.style.width = '22px';
      markerBtn.style.height = '22px';
      markerBtn.style.padding = '0';
      markerBtn.style.border = '0';
      markerBtn.style.background = 'transparent';
      markerBtn.style.cursor = 'pointer';

      const statusSuffix =
        item.status !== 'OPERATIONAL' ? POI_STATUS_META[item.status].label : '';
      markerBtn.setAttribute(
        'aria-label',
        statusSuffix ? `${item.name} (${statusSuffix})` : item.name,
      );

      updatePoiMarkerDotSvg(markerBtn, {
        color: resolvePoiCategoryColor(item.category || group.groupName, isDarkSurface),
        status: item.status,
        highlight: item.highlight,
        isDarkSurface,
      });

      const marker = new mapboxgl.Marker({ element: markerBtn, anchor: 'center' })
        .setLngLat([coords.lng, coords.lat])
        .setPopup(
          new mapboxgl.Popup({ offset: 14, focusAfterOpen: false }).setText(
            [item.name, formatPoiDistance(item.value, item.unit), statusSuffix]
              .filter(Boolean)
              .join(' — '),
          ),
        )
        .addTo(map);
      const handlePoiClick = () => callbacks.onPoiMarkerClick(poiKey, coords, marker);
      const handlePoiEnter = () => callbacks.onPoiMarkerHover(poiKey);
      const handlePoiLeave = () => callbacks.onPoiMarkerHover(null);
      markerBtn.addEventListener('click', handlePoiClick);
      markerBtn.addEventListener('mouseenter', handlePoiEnter);
      markerBtn.addEventListener('mouseleave', handlePoiLeave);
      cleanups.push(() => {
        markerBtn.removeEventListener('click', handlePoiClick);
        markerBtn.removeEventListener('mouseenter', handlePoiEnter);
        markerBtn.removeEventListener('mouseleave', handlePoiLeave);
      });
      poiMarkers.set(poiKey, marker);
      poiItemsByKey.set(poiKey, item);
    });
  });

  return {
    projectMarker,
    poiMarkers,
    poiItemsByKey,
    removeListeners: () => {
      for (const cleanup of cleanups) cleanup();
    },
  };
}

export function useLocationMapbox(
  data: LocationBlockData | null,
  enabled = true,
) {
  const mapRef = useRef<MapboxMap | null>(null);
  const mapboxModuleRef = useRef<MapboxModule | null>(null);
  const mapWrapperRef = useRef<HTMLDivElement>(null);
  const projectMarkerRef = useRef<MapboxMarker | null>(null);
  const poiMarkersRef = useRef<Map<string, MapboxMarker>>(new Map());
  const poiItemsByKeyRef = useRef<Map<string, LocationPoiItem>>(new Map());
  const markerListenersCleanupRef = useRef<(() => void) | null>(null);
  const styleLoadCleanupRef = useRef<(() => void) | null>(null);
  const hoverLeaveTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const { resolvedTheme } = useTheme();
  const hasMounted = useHasMounted();
  const isDarkTheme = hasMounted && resolvedTheme === 'dark';
  const location = useMemo(() => normalizeLocation(data), [data]);
  const hasPublicToken = Boolean(getPublicMapboxToken());

  const [styleOverride, setStyleOverride] = useState<'theme' | 'satellite' | null>(null);
  const [activePoiKey, setActivePoiKey] = useState<string | null>(null);
  const [hoveredPoiKey, setHoveredPoiKey] = useState<string | null>(null);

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

  const activeStyle = effectiveMapStyle ?? location?.mapConfig?.style ?? 'luxury-dark';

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
    };
  }, []);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || mapStatus !== 'ready') return;
    syncCrowFliesLine(map, activeRoute, routeColors);
  }, [activeRoute, routeColors, mapStatus]);

  const isDarkOrSatellite = isDarkTheme || isSatellite;

  useEffect(() => {
    if (mapStatus !== 'ready') return;
    for (const [poiKey, marker] of poiMarkersRef.current.entries()) {
      const item = poiItemsByKeyRef.current.get(poiKey);
      if (!item) continue;
      updatePoiMarkerDotSvg(marker.getElement(), {
        color: resolvePoiCategoryColor(item.category, isDarkOrSatellite),
        status: item.status,
        highlight: item.highlight,
        isDarkSurface: isDarkOrSatellite,
      });
    }
  }, [isDarkOrSatellite, mapStatus]);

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

  const clearHoverLeaveTimeout = () => {
    if (hoverLeaveTimeoutRef.current) {
      clearTimeout(hoverLeaveTimeoutRef.current);
      hoverLeaveTimeoutRef.current = null;
    }
  };

  const markerCallbacksRef = useRef<{
    onProjectMarkerClick: (marker: MapboxMarker) => void;
    onPoiMarkerClick: (poiKey: string, coords: Coordinates, marker: MapboxMarker) => void;
    onPoiMarkerHover: (poiKey: string | null) => void;
  }>({
    onProjectMarkerClick: () => {},
    onPoiMarkerClick: () => {},
    onPoiMarkerHover: () => {},
  });

  useEffect(() => {
    markerCallbacksRef.current = {
      onProjectMarkerClick: (marker: MapboxMarker) => {
        clearHoverLeaveTimeout();
        closeAllPopups(marker);
        setHoveredPoiKey(null);
        activePoiKeyRef.current = null;
        setActivePoiKey(null);
      },
      onPoiMarkerClick: (poiKey: string, coords: Coordinates, marker: MapboxMarker) => {
        clearHoverLeaveTimeout();
        const map = mapRef.current;
        const config = location?.mapConfig;
        closeAllPopups(marker);
        setHoveredPoiKey(null);
        activePoiKeyRef.current = poiKey;
        setActivePoiKey(poiKey);
        if (map && config) {
          focusProjectToPoi(map, mapboxModuleRef.current, config, coords, config.zoom);
        }
      },
      onPoiMarkerHover: (poiKey: string | null) => {
        setHoveredPoiKey(poiKey);
      },
    };
  });

  const externalMapUrl = location ? buildExternalMapUrl(location) : null;
  const activeCrowFlies: ActiveCrowFliesInfo | null =
    activeRoute && activePoiItem && areCoordinatesDistinct(activeRoute.project, activeRoute.poi)
      ? {
          name: activePoiItem.name,
          distanceLabel: formatCrowFliesDistance(
            calculateCrowFliesMeters(activeRoute.project, activeRoute.poi),
          ),
        }
      : null;

  const handleToggleSatellite = () => {
    setStyleOverride(isSatellite ? 'theme' : 'satellite');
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
    const config = location?.mapConfig;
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
        syncCrowFliesLine(map, pinnedRoute, routeColorsRef.current);
        closeAllPopups();
        setMarkerPopupOpen(poiMarkersRef.current.get(pinnedKey), true);
        focusProjectToPoi(map, mapboxModuleRef.current, config, pinnedCoords, config.zoom);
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
    if (!location) return;
    mapRef.current = map;
    mapboxModuleRef.current = mapboxgl;
    const { projectMarker, poiMarkers, poiItemsByKey, removeListeners } =
      addLocationMarkers(
        map,
        mapboxgl,
        location,
        isDarkTheme || isSatellite,
        {
          onProjectMarkerClick: (marker) =>
            markerCallbacksRef.current.onProjectMarkerClick(marker),
          onPoiMarkerClick: (poiKey, coords, marker) =>
            markerCallbacksRef.current.onPoiMarkerClick(poiKey, coords, marker),
          onPoiMarkerHover: (poiKey) =>
            markerCallbacksRef.current.onPoiMarkerHover(poiKey),
        },
      );
    projectMarkerRef.current = projectMarker;
    poiMarkersRef.current = poiMarkers;
    poiItemsByKeyRef.current = poiItemsByKey;
    markerListenersCleanupRef.current = removeListeners;

    const handleStyleLoad = () => {
      syncCrowFliesLine(map, activeRouteRef.current, routeColorsRef.current, true);
    };
    map.on('style.load', handleStyleLoad);
    styleLoadCleanupRef.current = () => {
      map.off('style.load', handleStyleLoad);
    };
  };

  const handleMapLoad = () => {
    const map = mapRef.current;
    if (map) {
      syncCrowFliesLine(map, activeRouteRef.current, routeColorsRef.current, true);
    }
    setMapState({ identity: mapIdentity, status: 'ready' });
  };

  const handleMapError = () => {
    setMapState({ identity: mapIdentity, status: 'error' });
  };

  const handleCleanup = () => {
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
    poiItemsByKeyRef.current.clear();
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
