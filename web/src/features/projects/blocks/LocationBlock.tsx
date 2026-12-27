'use client';

import { Check, Copy, ExternalLink, MapPin } from 'lucide-react';
import { useEffect, useId, useRef, useState } from 'react';

import { LocationMapViewport } from '@/features/projects/blocks/location/LocationMapViewport';
import { LocationPoiPanel } from '@/features/projects/blocks/location/LocationPoiPanel';
import { useLocationMapbox } from '@/features/projects/blocks/location/useLocationMapbox';
import type { LocationBlockData } from '@/features/projects/schemas';
import { cn } from '@/lib/utils';

interface LocationBlockProps {
  data: LocationBlockData | null;
  isActive?: boolean;
}

export function LocationBlock({ data, isActive = true }: LocationBlockProps) {
  const headingId = useId();
  const copyTimeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [isAddressCopied, setIsAddressCopied] = useState(false);
  const [hasActivated, setHasActivated] = useState(isActive);

  if (isActive && !hasActivated) {
    setHasActivated(true);
  }

  const mapState = useLocationMapbox(data, isActive || hasActivated);

  useEffect(() => {
    return () => {
      if (copyTimeoutRef.current) {
        clearTimeout(copyTimeoutRef.current);
      }
    };
  }, []);

  if (!mapState.location) {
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

  const { location, externalMapUrl } = mapState;
  const address = location.address;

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
                  Địa chỉ dự án
                </p>
                <p
                  className="mt-0.5 truncate font-sans text-sm font-medium text-tlc-ink"
                  title={address}
                >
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

          {mapState.totalPoiCount > 0 && (
            <LocationPoiPanel
              poiGroups={location.poiGroups}
              filteredEntries={mapState.filteredEntries}
              totalPoiCount={mapState.totalPoiCount}
              hasHighlightPois={mapState.hasHighlightPois}
              hasNonOperationalPois={mapState.hasNonOperationalPois}
              isDarkTheme={mapState.isDarkTheme}
              selectedGroupIndex={mapState.selectedGroupIndex}
              onSelectGroupIndex={mapState.setSelectedGroupIndex}
              searchQuery={mapState.searchQuery}
              onSearchQueryChange={mapState.setSearchQuery}
              onlyHighlighted={mapState.onlyHighlighted}
              onToggleOnlyHighlighted={mapState.handleToggleOnlyHighlighted}
              onlyOperational={mapState.onlyOperational}
              onToggleOnlyOperational={mapState.handleToggleOnlyOperational}
              onResetFilters={mapState.handleResetFilters}
              activePoiKey={mapState.effectiveActivePoiKey}
              hoveredPoiKey={mapState.effectiveHoveredPoiKey}
              mapReady={mapState.mapStatus === 'ready'}
              onHoverPoiEnter={mapState.handleHoverPoiEnter}
              onHoverPoiLeave={mapState.handleHoverPoiLeave}
              onFocusPoi={mapState.handleFocusPoi}
              onBlurPoi={mapState.handleBlurPoi}
              onSelectPoi={mapState.handleSelectPoi}
            />
          )}
        </div>

        <div className="flex min-w-0 flex-col gap-4">
          <LocationMapViewport
            mapWrapperRef={mapState.mapWrapperRef}
            canRenderMap={mapState.canRenderMap}
            mapIdentity={mapState.mapIdentity}
            mapStatus={mapState.mapStatus}
            activeStyle={mapState.activeStyle}
            isSatellite={mapState.isSatellite}
            isDarkTheme={mapState.isDarkTheme}
            hasUnderConstructionPois={mapState.hasUnderConstructionPois}
            hasPlannedPois={mapState.hasPlannedPois}
            activeCategories={mapState.activeCategories}
            activeCrowFlies={mapState.activeCrowFlies}
            heading={location.heading}
            address={address}
            mapConfig={location.mapConfig}
            poiGroups={location.poiGroups}
            externalMapUrl={externalMapUrl}
            onToggleSatellite={mapState.handleToggleSatellite}
            onRecenterProject={mapState.handleRecenterProject}
            onMapCreated={mapState.handleMapCreated}
            onMapLoad={mapState.handleMapLoad}
            onMapError={mapState.handleMapError}
            onCleanup={mapState.handleCleanup}
          />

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
