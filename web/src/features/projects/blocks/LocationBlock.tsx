'use client';

import {
  Compass,
  ExternalLink,
  Layers,
  LoaderCircle,
  MapPin,
  Route,
  Sparkles,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useId, useMemo, useRef, useState } from 'react';

import { getMotionDuration } from '@/features/projects/components/map/map-markers';
import { MapboxViewport } from '@/features/projects/components/map/MapboxViewport';
import {
  getPublicMapboxToken,
  type MapboxMap,
  type MapboxModule,
} from '@/features/projects/components/map/useMapboxMap';
import {
  boundedCoord,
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

interface Coordinates {
  lat: number;
  lng: number;
}

interface NormalizedMapConfig extends Coordinates {
  address: string;
  style: MapboxStyleKey;
  zoom: number;
}

interface NormalizedPoiItem {
  coordinates: Coordinates | null;
  highlight: boolean;
  name: string;
  unit: '' | 'km' | 'm' | 'min';
  value: string;
}

interface NormalizedLocation {
  address: string;
  description: string;
  heading: string;
  highlights: Array<{ content: string; title: string }>;
  mapConfig: NormalizedMapConfig | null;
  poiGroups: Array<{ groupName: string; items: NormalizedPoiItem[] }>;
  tagline: string;
}

type MapStatus = 'error' | 'loading' | 'ready';

const PROJECT_MARKER_COLOR = '#8C7355';
const HIGHLIGHT_POI_MARKER_COLOR = '#B8860B';
const DEFAULT_POI_MARKER_COLOR = '#64748B';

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
): {
  projectMarker: MapboxMarker | null;
  poiMarkers: Map<string, MapboxMarker>;
} {
  const { mapConfig, heading: locationHeading, poiGroups } = location;
  const poiMarkers = new Map<string, MapboxMarker>();
  if (!mapConfig) return { projectMarker: null, poiMarkers };

  map.addControl(
    new mapboxgl.NavigationControl({ showCompass: false }),
    'top-right',
  );

  const projectMarker = new mapboxgl.Marker({ color: PROJECT_MARKER_COLOR })
    .setLngLat([mapConfig.lng, mapConfig.lat])
    .addTo(map);
  projectMarker
    .getElement()
    .setAttribute(
      'aria-label',
      locationHeading || mapConfig.address || 'Vị trí dự án',
    );

  const projectLabel = mapConfig.address || locationHeading || 'Vị trí dự án';
  projectMarker.setPopup(
    new mapboxgl.Popup({ offset: 24 }).setText(projectLabel),
  );

  poiGroups.forEach((group, groupIndex) => {
    group.items.forEach((item, itemIndex) => {
      if (!item.coordinates) return;

      const marker = new mapboxgl.Marker({
        color: item.highlight
          ? HIGHLIGHT_POI_MARKER_COLOR
          : DEFAULT_POI_MARKER_COLOR,
        scale: item.highlight ? 0.8 : 0.65,
      })
        .setLngLat([item.coordinates.lng, item.coordinates.lat])
        .setPopup(
          new mapboxgl.Popup({ offset: 18 }).setText(
            [item.name, [item.value, item.unit].filter(Boolean).join(' ')]
              .filter(Boolean)
              .join(' — '),
          ),
        )
        .addTo(map);
      marker.getElement().setAttribute('aria-label', item.name);
      poiMarkers.set(buildPoiKey(groupIndex, itemIndex), marker);
    });
  });

  return { projectMarker, poiMarkers };
}

export function LocationBlock({ data }: LocationBlockProps) {
  const headingId = useId();
  const mapRef = useRef<MapboxMap | null>(null);
  const mapWrapperRef = useRef<HTMLDivElement>(null);
  const projectMarkerRef = useRef<MapboxMarker | null>(null);
  const poiMarkersRef = useRef<Map<string, MapboxMarker>>(new Map());
  const { resolvedTheme } = useTheme();
  const hasMounted = useHasMounted();
  const isDarkTheme = hasMounted && resolvedTheme === 'dark';
  const location = useMemo(() => normalizeLocation(data), [data]);
  const hasPublicToken = Boolean(getPublicMapboxToken());
  const [styleOverride, setStyleOverride] = useState<'theme' | 'satellite' | null>(
    null,
  );
  const [activePoiKey, setActivePoiKey] = useState<string | null>(null);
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

  const closeAllPopups = () => {
    setMarkerPopupOpen(projectMarkerRef.current, false);
    for (const marker of poiMarkersRef.current.values()) {
      setMarkerPopupOpen(marker, false);
    }
  };

  const handleRecenterProject = () => {
    const map = mapRef.current;
    const config = location.mapConfig;
    if (!map || !config) return;

    setActivePoiKey(null);
    closeAllPopups();
    setMarkerPopupOpen(projectMarkerRef.current, true);
    map.flyTo({
      center: [config.lng, config.lat],
      zoom: config.zoom,
      duration: getMotionDuration(550),
    });
  };

  const handleSelectPoi = (poiKey: string, coords: Coordinates) => {
    const map = mapRef.current;
    setActivePoiKey(poiKey);
    if (!map) return;

    closeAllPopups();
    setMarkerPopupOpen(poiMarkersRef.current.get(poiKey), true);
    map.flyTo({
      center: [coords.lng, coords.lat],
      zoom: Math.max(map.getZoom(), 15),
      duration: getMotionDuration(600),
    });

    if (typeof window !== 'undefined' && window.innerWidth < 1024) {
      mapWrapperRef.current?.scrollIntoView({
        behavior: getMotionDuration(1) > 0 ? 'smooth' : 'auto',
        block: 'nearest',
      });
    }
  };

  return (
    <section aria-labelledby={headingId} className="bg-tlc-canvas py-14 sm:py-16">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:items-stretch lg:px-8">
        <div className="space-y-8 lg:col-span-5">
          <header className="space-y-4">
            {location.tagline && (
              <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
                {location.tagline}
              </p>
            )}
            <h2
              id={headingId}
              className="font-heading text-3xl font-semibold leading-tight text-tlc-ink"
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
            <div className="rounded-[8px] border border-tlc-border border-l-4 border-l-tlc-pine bg-tlc-surface px-5 py-4">
              <p className="text-[10px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
                Địa chỉ thực địa
              </p>
              <p className="mt-1.5 font-heading text-base font-semibold text-tlc-ink">{address}</p>
            </div>
          )}

          {location.poiGroups.length > 0 && (
            <div className="space-y-6" aria-label="Kết nối khu vực">
              {location.poiGroups.map((group, groupIndex) => (
                <div key={`${group.groupName}-${groupIndex}`}>
                  <h3 className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
                    <Route aria-hidden="true" className="size-4 text-tlc-pine" />
                    {group.groupName}
                  </h3>
                  <ul className="mt-3 divide-y divide-tlc-border">
                    {group.items.map((item, itemIndex) => {
                      const poiKey = buildPoiKey(groupIndex, itemIndex);
                      const isActivePoi = activePoiKey === poiKey;
                      const distanceLabel = [item.value, item.unit]
                        .filter(Boolean)
                        .join(' ');
                      const canFlyToPoi = Boolean(
                        item.coordinates && mapStatus === 'ready',
                      );

                      return (
                        <li key={`${item.name}-${itemIndex}`}>
                          {item.coordinates ? (
                            <button
                              type="button"
                              disabled={!canFlyToPoi}
                              onClick={() =>
                                item.coordinates &&
                                handleSelectPoi(poiKey, item.coordinates)
                              }
                              aria-pressed={isActivePoi}
                              className={cn(
                                'flex w-full cursor-pointer items-center justify-between gap-4 rounded-[6px] px-2 py-3 text-left text-sm transition-colors disabled:cursor-default disabled:opacity-80',
                                isActivePoi
                                  ? 'bg-tlc-pine-tint text-tlc-pine'
                                  : 'hover:bg-tlc-surface',
                              )}
                            >
                              <span
                                className={cn(
                                  'inline-flex min-w-0 items-center gap-2',
                                  isActivePoi
                                    ? 'font-semibold text-tlc-pine'
                                    : item.highlight
                                      ? 'font-semibold text-tlc-ink'
                                      : 'text-tlc-body',
                                )}
                              >
                                <MapPin
                                  aria-hidden="true"
                                  className={cn(
                                    'size-3.5 shrink-0',
                                    isActivePoi
                                      ? 'text-tlc-pine'
                                      : 'text-tlc-muted',
                                  )}
                                />
                                <span className="truncate">{item.name}</span>
                              </span>
                              {distanceLabel && (
                                <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-tlc-pine">
                                  {distanceLabel}
                                </span>
                              )}
                            </button>
                          ) : (
                            <div className="flex items-center justify-between gap-5 py-3 text-sm">
                              <span
                                className={
                                  item.highlight
                                    ? 'font-semibold text-tlc-ink'
                                    : 'text-tlc-body'
                                }
                              >
                                {item.name}
                              </span>
                              {distanceLabel && (
                                <span className="shrink-0 font-mono text-sm font-semibold tabular-nums text-tlc-pine">
                                  {distanceLabel}
                                </span>
                              )}
                            </div>
                          )}
                        </li>
                      );
                    })}
                  </ul>
                </div>
              ))}
            </div>
          )}

          {location.highlights.length > 0 && (
            <div className="grid gap-4 sm:grid-cols-2" aria-label="Đặc quyền vị trí">
              {location.highlights.map((highlight, index) => (
                <div
                  key={`${highlight.title}-${index}`}
                  className="rounded-[8px] border border-tlc-border bg-tlc-surface p-4"
                >
                  <Sparkles aria-hidden="true" className="size-4 text-tlc-pine" />
                  {highlight.title && (
                    <h3 className="mt-2.5 font-heading text-base font-semibold text-tlc-ink">
                      {highlight.title}
                    </h3>
                  )}
                  {highlight.content && (
                    <p className="mt-1.5 text-xs leading-relaxed text-tlc-body">
                      {highlight.content}
                    </p>
                  )}
                </div>
              ))}
            </div>
          )}
        </div>

        <div ref={mapWrapperRef} className="lg:col-span-7">
          <MapboxViewport
            enabled={canRenderMap}
            styleUrl={MAPBOX_STYLE_URLS[activeStyle]}
            center={[
              location.mapConfig?.lng ?? 105.806,
              location.mapConfig?.lat ?? 21.064,
            ]}
            zoom={location.mapConfig?.zoom ?? 14}
            scrollZoom="pinch-only"
            cooperativeGestures={false}
            ariaLabel={`Bản đồ vị trí ${location.heading || location.mapConfig?.address || 'dự án'}`}
            initKey={mapIdentity}
            onMapCreated={(map, mapboxgl) => {
              mapRef.current = map;
              const { projectMarker, poiMarkers } = addLocationMarkers(
                map,
                mapboxgl,
                location,
              );
              projectMarkerRef.current = projectMarker;
              poiMarkersRef.current = poiMarkers;
            }}
            onMapLoad={() => setMapState({ identity: mapIdentity, status: 'ready' })}
            onMapError={() => setMapState({ identity: mapIdentity, status: 'error' })}
            onCleanup={() => {
              projectMarkerRef.current?.remove();
              projectMarkerRef.current = null;
              for (const marker of poiMarkersRef.current.values()) {
                marker.remove();
              }
              poiMarkersRef.current.clear();
              mapRef.current = null;
            }}
            className="h-full min-h-[28rem] rounded-[10px] border border-tlc-border bg-tlc-scrim"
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
                    'inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[6px] border px-2.5 text-[11px] font-semibold shadow-sm backdrop-blur-sm transition-colors',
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
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[6px] border border-tlc-border bg-tlc-elevated/95 px-2.5 text-[11px] font-semibold text-tlc-ink shadow-sm backdrop-blur-sm transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                >
                  <Compass className="h-3.5 w-3.5 text-tlc-pine" aria-hidden="true" />
                  <span>Về tâm dự án</span>
                </button>
              </div>
            )}

          {mapStatus !== 'ready' && (
            <div
              aria-live="polite"
              className="absolute inset-0 z-10 flex items-center justify-center bg-tlc-surface px-6 py-8 text-tlc-ink sm:px-8"
              role="status"
            >
              <div className="w-full max-w-md space-y-5 rounded-[10px] border border-tlc-border bg-tlc-elevated p-6 text-center shadow-sm">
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
                  <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
                    {mapStatus === 'loading'
                      ? 'Đang kết nối bản đồ'
                      : 'Sơ đồ tọa độ & Liên kết vùng thực địa'}
                  </p>
                  <p className="mt-1.5 font-heading text-xl font-semibold text-tlc-ink">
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
                          className="rounded-full border border-tlc-border bg-tlc-surface px-2.5 py-1 text-[11px] font-medium text-tlc-body"
                        >
                          {poi.name}
                          {poi.value ? ` · ${poi.value} ${poi.unit}` : ''}
                        </span>
                      ))}
                  </div>
                )}

                {externalMapUrl && mapStatus !== 'loading' && (
                  <a
                    className="inline-flex h-10 items-center gap-2 rounded-[6px] bg-tlc-pine px-4 text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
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
      </div>
    </section>
  );
}
