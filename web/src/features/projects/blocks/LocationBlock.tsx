'use client';

import 'mapbox-gl/dist/mapbox-gl.css';

import {
  ExternalLink,
  LoaderCircle,
  MapPin,
  Route,
  Sparkles,
} from 'lucide-react';
import { useTheme } from 'next-themes';
import { useEffect, useId, useMemo, useRef, useState } from 'react';

import type { LocationBlockData } from '@/features/projects/schemas';
import { isPlainRecord } from '@/lib/format';
import { useHasMounted } from '@/lib/use-has-mounted';

interface LocationBlockProps {
  data: LocationBlockData | null;
}

interface Coordinates {
  lat: number;
  lng: number;
}

interface NormalizedMapConfig extends Coordinates {
  address: string;
  style: 'luxury-dark' | 'minimal-light' | 'satellite';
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

const MAP_STYLES: Record<NormalizedMapConfig['style'], string> = {
  'luxury-dark': 'mapbox://styles/mapbox/dark-v11',
  'minimal-light': 'mapbox://styles/mapbox/light-v11',
  satellite: 'mapbox://styles/mapbox/satellite-streets-v12',
};

function textValue(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function boundedNumber(
  value: unknown,
  minimum: number,
  maximum: number,
): number | null {
  return typeof value === 'number' &&
    Number.isFinite(value) &&
    value >= minimum &&
    value <= maximum
    ? value
    : null;
}

function normalizeCoordinates(value: unknown): Coordinates | null {
  if (!isPlainRecord(value)) return null;

  const lat = boundedNumber(value.lat, -90, 90);
  const lng = boundedNumber(value.lng, -180, 180);
  return lat === null || lng === null ? null : { lat, lng };
}

function unwrapLocationData(input: unknown): Record<string, unknown> | null {
  if (!isPlainRecord(input)) return null;
  return isPlainRecord(input.data) ? input.data : input;
}

function normalizeLocation(input: unknown): NormalizedLocation | null {
  const raw = unwrapLocationData(input);
  if (!raw) return null;

  const rawMapConfig = isPlainRecord(raw.mapConfig) ? raw.mapConfig : null;
  const coordinates = normalizeCoordinates(rawMapConfig);
  const address = rawMapConfig ? textValue(rawMapConfig.address) : '';
  const rawStyle = rawMapConfig ? textValue(rawMapConfig.style) : '';
  const style: NormalizedMapConfig['style'] =
    rawStyle === 'minimal-light' || rawStyle === 'satellite'
      ? rawStyle
      : 'luxury-dark';
  const rawZoom = rawMapConfig
    ? boundedNumber(rawMapConfig.zoom, 0, 22)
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

export function LocationBlock({ data }: LocationBlockProps) {
  const headingId = useId();
  const mapContainerRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<import('mapbox-gl').Map | null>(null);
  const activeStyleRef = useRef<NormalizedMapConfig['style'] | null>(null);
  const { resolvedTheme } = useTheme();
  const hasMounted = useHasMounted();
  const isDarkTheme = hasMounted && resolvedTheme === 'dark';
  const location = useMemo(
    () => normalizeLocation(data),
    [data],
  );
  const token = process.env.NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN?.trim() ?? '';
  const hasPublicToken = token.startsWith('pk.');
  const effectiveMapStyle: NormalizedMapConfig['style'] | null = location?.mapConfig
    ? location.mapConfig.style === 'satellite'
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

  useEffect(() => {
    const currentLocation = location;
    if (
      !hasMounted ||
      !canRenderMap ||
      !currentLocation?.mapConfig ||
      !mapContainerRef.current
    ) {
      return;
    }

    const container = mapContainerRef.current;
    const { heading: locationHeading, mapConfig, poiGroups } = currentLocation;
    const initialStyle = effectiveMapStyle ?? mapConfig.style;
    let disposed = false;
    let didLoad = false;
    let map: import('mapbox-gl').Map | null = null;
    let resizeObserver: ResizeObserver | null = null;

    async function initializeMap(): Promise<void> {
      try {
        const mapboxgl = (await import('mapbox-gl')).default;
        if (disposed) return;

        activeStyleRef.current = initialStyle;
        map = new mapboxgl.Map({
          accessToken: token,
          attributionControl: true,
          center: [mapConfig.lng, mapConfig.lat],
          container,
          cooperativeGestures: true,
          style: MAP_STYLES[initialStyle],
          zoom: mapConfig.zoom,
        });

        if (disposed) {
          map.remove();
          map = null;
          return;
        }

        mapRef.current = map;

        map.getCanvas().setAttribute(
          'aria-label',
          `Bản đồ vị trí ${locationHeading || mapConfig.address || 'dự án'}`,
        );
        map.addControl(
          new mapboxgl.NavigationControl({ showCompass: false }),
          'top-right',
        );

        const projectMarker = new mapboxgl.Marker({ color: '#8C7355' })
          .setLngLat([mapConfig.lng, mapConfig.lat])
          .addTo(map);
        projectMarker
          .getElement()
          .setAttribute(
            'aria-label',
            locationHeading || mapConfig.address || 'Vị trí dự án',
          );

        const projectLabel =
          mapConfig.address || locationHeading || 'Vị trí dự án';
        projectMarker.setPopup(
          new mapboxgl.Popup({ offset: 24 }).setText(projectLabel),
        );

        for (const group of poiGroups) {
          for (const item of group.items) {
            if (!item.coordinates) continue;

            const marker = new mapboxgl.Marker({
              color: item.highlight ? '#B8860B' : '#64748B',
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
          }
        }

        map.once('load', () => {
          didLoad = true;
          if (!disposed) {
            setMapState({ identity: mapIdentity, status: 'ready' });
          }
        });

        map.on('error', (event) => {
          if (process.env.NODE_ENV === 'development') {
            console.error('[Mapbox] Không thể tải tài nguyên bản đồ.', event.error);
          }

          if (!disposed && !didLoad) {
            setMapState({ identity: mapIdentity, status: 'error' });
          }
        });

        if (typeof ResizeObserver !== 'undefined') {
          resizeObserver = new ResizeObserver(() => map?.resize());
          resizeObserver.observe(container);
        }
      } catch (error) {
        if (process.env.NODE_ENV === 'development') {
          console.error('[Mapbox] Không thể khởi tạo bản đồ.', error);
        }

        if (!disposed) {
          setMapState({ identity: mapIdentity, status: 'error' });
        }
      }
    }

    void initializeMap();

    return () => {
      disposed = true;
      resizeObserver?.disconnect();
      map?.remove();
      mapRef.current = null;
      activeStyleRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hasMounted, canRenderMap, location, mapIdentity, token]);

  useEffect(() => {
    const map = mapRef.current;
    if (!map || !hasMounted || !effectiveMapStyle) return;
    if (activeStyleRef.current && activeStyleRef.current !== effectiveMapStyle) {
      activeStyleRef.current = effectiveMapStyle;
      map.setStyle(MAP_STYLES[effectiveMapStyle]);
    }
  }, [effectiveMapStyle, hasMounted]);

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
                    {group.items.map((item, itemIndex) => (
                      <li
                        key={`${item.name}-${itemIndex}`}
                        className="flex items-center justify-between gap-5 py-3 text-sm"
                      >
                        <span
                          className={
                            item.highlight
                              ? 'font-semibold text-tlc-ink'
                              : 'text-tlc-body'
                          }
                        >
                          {item.name}
                        </span>
                        {(item.value || item.unit) && (
                          <span className="shrink-0 font-heading text-base font-bold tabular-nums text-tlc-pine">
                            {[item.value, item.unit].filter(Boolean).join(' ')}
                          </span>
                        )}
                      </li>
                    ))}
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

        <div className="relative min-h-[28rem] overflow-hidden rounded-[10px] border border-tlc-border bg-tlc-scrim lg:col-span-7">
          <div className="absolute inset-0">
            <div ref={mapContainerRef} className="h-full w-full" />
          </div>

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
        </div>
      </div>
    </section>
  );
}
