'use client';

import {
  Compass,
  ExternalLink,
  Layers,
  LoaderCircle,
  MapPin,
  Route,
} from 'lucide-react';
import type { RefObject } from 'react';

import { MapboxCanvas } from '@/components/map/MapboxCanvas';
import { PoiStatusDot } from '@/features/pois/components/PoiStatusDot';
import {
  resolvePoiCategoryColor,
  type CanonicalPoiCategory,
} from '@/features/pois/visuals';
import {
  formatPoiDistance,
  type LocationPoiGroup,
} from '@/features/projects/blocks/location/LocationPoiPanel';
import {
  PROJECT_MARKER_COLOR,
  type ActiveCrowFliesInfo,
  type LocationMapStatus,
  type NormalizedMapConfig,
} from '@/features/projects/blocks/location/useLocationMapbox';
import { MAPBOX_STYLE_URLS } from '@/lib/mapbox/styles';
import type {
  MapboxMap,
  MapboxModule,
  MapboxStyleKey,
} from '@/lib/mapbox/types';
import { cn } from '@/lib/utils';

function MapStatusLegendItems({
  isDarkTheme,
  hasUnderConstructionPois,
  hasPlannedPois,
}: {
  isDarkTheme: boolean;
  hasUnderConstructionPois: boolean;
  hasPlannedPois: boolean;
}) {
  const neutralDotColor = isDarkTheme ? '#A5AAA7' : '#4F4C46';
  return (
    <>
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
        <span
          aria-hidden="true"
          className="h-1.5 w-1.5 rounded-full"
          style={{ backgroundColor: PROJECT_MARKER_COLOR }}
        />
        <span>Dự án</span>
      </span>
      <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
        <PoiStatusDot
          status="OPERATIONAL"
          color={neutralDotColor}
          size={10}
          isDarkSurface={isDarkTheme}
        />
        <span>Hiện hữu</span>
      </span>
      {hasUnderConstructionPois && (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <PoiStatusDot
            status="UNDER_CONSTRUCTION"
            color={neutralDotColor}
            size={10}
            isDarkSurface={isDarkTheme}
          />
          <span>Đang thi công</span>
        </span>
      )}
      {hasPlannedPois && (
        <span className="inline-flex items-center gap-1.5 whitespace-nowrap">
          <PoiStatusDot
            status="PLANNED"
            color={neutralDotColor}
            size={10}
            isDarkSurface={isDarkTheme}
          />
          <span>Quy hoạch</span>
        </span>
      )}
    </>
  );
}

interface LocationMapViewportProps {
  mapWrapperRef: RefObject<HTMLDivElement | null>;
  canRenderMap: boolean;
  mapIdentity: string;
  mapStatus: LocationMapStatus;
  activeStyle: MapboxStyleKey;
  isSatellite: boolean;
  isDarkTheme: boolean;
  hasUnderConstructionPois: boolean;
  hasPlannedPois: boolean;
  activeCategories: readonly CanonicalPoiCategory[];
  activeCrowFlies: ActiveCrowFliesInfo | null;
  heading: string;
  address: string;
  mapConfig: NormalizedMapConfig | null;
  poiGroups: readonly LocationPoiGroup[];
  externalMapUrl: string | null;
  onToggleSatellite: () => void;
  onRecenterProject: () => void;
  onMapCreated: (map: MapboxMap, mapboxgl: MapboxModule) => void;
  onStyleReady?: (map: MapboxMap, mapboxgl: MapboxModule) => void;
  onMapLoad: () => void;
  onMapError: () => void;
  onCleanup: () => void;
}

export function LocationMapViewport({
  mapWrapperRef,
  canRenderMap,
  mapIdentity,
  mapStatus,
  activeStyle,
  isSatellite,
  isDarkTheme,
  hasUnderConstructionPois,
  hasPlannedPois,
  activeCategories,
  activeCrowFlies,
  heading,
  address,
  mapConfig,
  poiGroups,
  externalMapUrl,
  onToggleSatellite,
  onRecenterProject,
  onMapCreated,
  onStyleReady,
  onMapLoad,
  onMapError,
  onCleanup,
}: LocationMapViewportProps) {
  return (
    <div ref={mapWrapperRef} className="flex min-w-0 flex-1 flex-col">
      <MapboxCanvas
        enabled={canRenderMap}
        styleUrl={MAPBOX_STYLE_URLS[activeStyle]}
        center={[mapConfig?.lng ?? 105.806, mapConfig?.lat ?? 21.064]}
        zoom={mapConfig?.zoom ?? 14}
        minZoom={5}
        scrollZoom="pinch-only"
        cooperativeGestures={false}
        ariaLabel={`Bản đồ vị trí ${heading || mapConfig?.address || 'dự án'}`}
        initKey={mapIdentity}
        onMapCreated={onMapCreated}
        onStyleReady={(map, mapboxgl) => {
          if (onStyleReady) {
            onStyleReady(map, mapboxgl);
          } else {
            onMapLoad();
          }
        }}
        onMapLoad={onStyleReady ? onMapLoad : undefined}
        onMapError={onMapError}
        onCleanup={onCleanup}
        className="min-h-[340px] flex-1 rounded-none border border-tlc-border bg-tlc-scrim lg:min-h-[440px]"
        canvasClassName="absolute inset-0"
      >
        {mapStatus === 'ready' && (
          <div className="absolute top-3 left-3 z-10 flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={onToggleSatellite}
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
              onClick={onRecenterProject}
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
            <span className="truncate">Chim bay tới {activeCrowFlies.name}:</span>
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
            <MapStatusLegendItems
              isDarkTheme={isDarkTheme}
              hasUnderConstructionPois={hasUnderConstructionPois}
              hasPlannedPois={hasPlannedPois}
            />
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
                    : 'Sơ đồ tọa độ & Liên kết hạ tầng khu vực'}
                </p>
                <p className="mt-1.5 font-heading text-xl font-medium text-tlc-ink">
                  {address || heading || 'Vị trí dự án tại Hà Nội'}
                </p>
                {mapConfig ? (
                  <p className="mt-2 font-mono text-xs tabular-nums text-tlc-muted">
                    GPS: {mapConfig.lat.toFixed(4)}° N, {mapConfig.lng.toFixed(4)}° E · Zoom{' '}
                    {mapConfig.zoom}x
                  </p>
                ) : (
                  <p className="mt-2 text-xs text-tlc-muted">
                    Tọa độ dự án đang được chuẩn hóa theo quy hoạch 1/500.
                  </p>
                )}
              </div>

              {poiGroups.length > 0 && (
                <div className="flex flex-wrap justify-center gap-1.5 pt-1">
                  {poiGroups
                    .flatMap((group) => group.items)
                    .slice(0, 4)
                    .map((poi, idx) => (
                      <span
                        key={`${poi.name}-${idx}`}
                        className="rounded-[4px] border border-tlc-border bg-tlc-surface px-2.5 py-1 text-[12px] font-medium text-tlc-body dark:bg-tlc-elevated"
                      >
                        {poi.name}
                        {poi.value ? ` · ${formatPoiDistance(poi.value, poi.unit)}` : ''}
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
      </MapboxCanvas>
      {mapStatus === 'ready' && (
        <div
          aria-label="Chú giải màu sắc và trạng thái bản đồ"
          className={cn(
            'flex flex-col items-start gap-1.5 border border-t-0 border-tlc-border bg-tlc-surface px-3 py-2 text-[11px] font-medium text-tlc-body sm:flex-row sm:flex-wrap sm:items-center sm:justify-between sm:gap-x-4 sm:py-1.5',
            activeCategories.length === 0 && 'sm:hidden',
          )}
        >
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 sm:hidden">
            <MapStatusLegendItems
              isDarkTheme={isDarkTheme}
              hasUnderConstructionPois={hasUnderConstructionPois}
              hasPlannedPois={hasPlannedPois}
            />
          </div>

          {activeCategories.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-tlc-muted">
              {activeCategories.map((category) => (
                <span
                  key={category}
                  className="inline-flex items-center gap-1.5 whitespace-nowrap"
                >
                  <span
                    aria-hidden="true"
                    className="h-1.5 w-1.5 shrink-0 rounded-full"
                    style={{
                      backgroundColor: resolvePoiCategoryColor(
                        category,
                        isDarkTheme,
                      ),
                    }}
                  />
                  <span>{category}</span>
                </span>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
}
