'use client';

import dynamic from 'next/dynamic';
import { ResponsiveImage } from '@/components/ui/responsive-image';
import {
  ChevronLeft,
  ChevronRight,
  Dumbbell,
  GlassWater,
  Home,
  Info,
  LayoutGrid,
  List,
  Maximize2,
  Monitor,
  Sparkles,
  Trees,
  Waves,
  Zap,
  type LucideIcon,
  type LucideProps,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useState } from 'react';

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { MetaList, ScrollRail } from '@/components/ui/layout-primitives';
import {
  FACILITY_GROUPS,
  FACILITY_GROUP_LABELS,
  resolveFacilityGroup,
  type FacilityGroupId,
} from '@/features/projects/facilities';
import { getProjectImageSource } from '@/features/projects/image';
import type { FacilitiesBlockData } from '@/features/projects/schemas';
import { cn } from '@/lib/utils';

const LazySafeImageZoomModal = dynamic(
  () =>
    import.meta.env.SSR
      ? Promise.resolve(() => null)
      : import('@/components/ui/SafeImageZoomModal').then(
          (mod) => mod.SafeImageZoomModal,
        ),
  { ssr: false },
);

type FacilityItem = FacilitiesBlockData['items'][number];
type FacilityViewMode = 'grid' | 'list';

const FACILITY_ICONS: Record<string, LucideIcon> = {
  Dumbbell,
  GlassWater,
  Home,
  Monitor,
  Sparkles,
  Trees,
  Waves,
  Zap,
};

const DEFAULT_GRID_VISIBLE = 6;

function readOptionalText(
  item: FacilityItem,
  keys: readonly string[],
): string {
  const record = item as Record<string, unknown>;
  for (const key of keys) {
    const value = record[key];
    if (typeof value === 'string' && value.trim().length > 0) {
      return value.trim();
    }
  }
  return '';
}

function buildFacilityMetaLine(
  item: FacilityItem,
  groupLabel: string,
): string {
  const locationText = readOptionalText(item, ['floor', 'location', 'zone']);
  const scopeText = readOptionalText(item, ['scope']) || 'Nội khu';
  if (locationText) {
    return `${locationText} · ${scopeText}`;
  }
  const categoryText = item.category?.trim() || groupLabel;
  return `${categoryText} · ${scopeText}`;
}

function FacilityIcon({ name, ...props }: { name: string } & LucideProps) {
  const Icon = FACILITY_ICONS[name] ?? Zap;
  return <Icon {...props} />;
}

interface NormalizedFacilityEntry {
  item: FacilityItem;
  groupId: FacilityGroupId;
  groupLabel: string;
  metaLine: string;
  operationNote: string;
}

export function FacilitiesBlock({ data }: { data: FacilitiesBlockData }) {
  const { heading, subHeading, items } = data;

  const entries = useMemo<NormalizedFacilityEntry[]>(
    () =>
      items.map((item) => {
        const groupId = resolveFacilityGroup(item);
        const groupLabel = FACILITY_GROUP_LABELS[groupId];
        return {
          item,
          groupId,
          groupLabel,
          metaLine: buildFacilityMetaLine(item, groupLabel),
          operationNote: readOptionalText(item, ['operationNote', 'note']),
        };
      }),
    [items],
  );

  const groupTabs = useMemo(() => {
    const counts: Record<FacilityGroupId, number> = {
      wellness: 0,
      leisure: 0,
      community: 0,
      operations: 0,
    };
    for (const entry of entries) {
      counts[entry.groupId] += 1;
    }
    return FACILITY_GROUPS.filter((group) => counts[group.id] > 0).map(
      (group) => ({
        id: group.id,
        label: group.label,
        count: counts[group.id],
      }),
    );
  }, [entries]);

  const [activeTab, setActiveTab] = useState<'ALL' | FacilityGroupId>('ALL');
  const [prevActiveTab, setPrevActiveTab] = useState(activeTab);
  const [viewMode, setViewMode] = useState<FacilityViewMode>('grid');
  const [showAllInGrid, setShowAllInGrid] = useState(false);
  const [selectedItemId, setSelectedItemId] = useState<string | null>(null);
  const [isZoomOpen, setIsZoomOpen] = useState(false);

  if (activeTab !== prevActiveTab) {
    setPrevActiveTab(activeTab);
    setShowAllInGrid(false);
  }

  const effectiveTab: 'ALL' | FacilityGroupId =
    activeTab === 'ALL' || groupTabs.some((tab) => tab.id === activeTab)
      ? activeTab
      : 'ALL';

  const filteredEntries = useMemo(
    () =>
      effectiveTab === 'ALL'
        ? entries
        : entries.filter((entry) => entry.groupId === effectiveTab),
    [effectiveTab, entries],
  );

  const visibleGridEntries =
    viewMode === 'grid' && !showAllInGrid
      ? filteredEntries.slice(0, DEFAULT_GRID_VISIBLE)
      : filteredEntries;
  const canToggleShowAll =
    viewMode === 'grid' && filteredEntries.length > DEFAULT_GRID_VISIBLE;

  const selectedIndex = selectedItemId
    ? filteredEntries.findIndex((entry) => entry.item.id === selectedItemId)
    : -1;
  const selectedEntry =
    selectedIndex >= 0 ? filteredEntries[selectedIndex] ?? null : null;
  const isModalOpen = selectedEntry !== null;

  const zoomableEntries = useMemo(
    () =>
      filteredEntries.filter((entry) => Boolean(entry.item.image?.trim())),
    [filteredEntries],
  );
  const zoomActiveIndex = selectedEntry
    ? zoomableEntries.findIndex(
        (entry) => entry.item.id === selectedEntry.item.id,
      )
    : -1;
  const zoomItems = useMemo(
    () =>
      zoomableEntries.map((entry) => ({
        src: getProjectImageSource(entry.item.image!),
        alt: entry.item.title,
        title: entry.item.title,
        description: entry.item.description || undefined,
        meta: `${entry.groupLabel} · ${entry.metaLine}`,
      })),
    [zoomableEntries],
  );

  const goPrev = useCallback(() => {
    if (filteredEntries.length <= 1 || selectedIndex < 0) return;
    const nextIdx =
      (selectedIndex - 1 + filteredEntries.length) % filteredEntries.length;
    const nextItem = filteredEntries[nextIdx]?.item;
    if (nextItem) setSelectedItemId(nextItem.id);
  }, [filteredEntries, selectedIndex]);

  const goNext = useCallback(() => {
    if (filteredEntries.length <= 1 || selectedIndex < 0) return;
    const nextIdx = (selectedIndex + 1) % filteredEntries.length;
    const nextItem = filteredEntries[nextIdx]?.item;
    if (nextItem) setSelectedItemId(nextItem.id);
  }, [filteredEntries, selectedIndex]);

  useEffect(() => {
    if (!isModalOpen || isZoomOpen || filteredEntries.length <= 1) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        goPrev();
      } else if (event.key === 'ArrowRight') {
        event.preventDefault();
        goNext();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [filteredEntries.length, goNext, goPrev, isModalOpen, isZoomOpen]);

  return (
    <section className="bg-tlc-canvas px-6 py-16 md:py-24">
      <div className="mx-auto max-w-7xl">
        <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-2.5">
            {subHeading && (
              <p className="font-sans text-xs font-medium text-tlc-pine">
                {subHeading}
              </p>
            )}
            <h2 className="font-heading text-3xl font-normal leading-tight text-tlc-ink md:text-4xl lg:text-5xl">
              {heading}
            </h2>
          </div>
          <div className="mb-2 hidden h-px w-20 bg-tlc-brand-gold lg:block" />
        </div>

        <div className="mb-8 flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <ScrollRail
            wrapFrom="never"
            fadeBgClassName="from-tlc-canvas"
            role="tablist"
            aria-label="Phân loại tiện ích"
            className="min-w-0 flex-1"
            railClassName="gap-1.5 pb-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={effectiveTab === 'ALL'}
              onClick={() => setActiveTab('ALL')}
              className={cn(
                'shrink-0 cursor-pointer whitespace-nowrap rounded-[4px] border px-3 py-1.5 font-sans text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine',
                effectiveTab === 'ALL'
                  ? 'border-tlc-pine bg-tlc-pine text-tlc-pine-on'
                  : 'border-tlc-border bg-tlc-surface text-tlc-muted hover:border-tlc-pine hover:text-tlc-ink',
              )}
            >
              Tất cả ({entries.length})
            </button>
            {groupTabs.map((tab) => {
              const isSelected = effectiveTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    'shrink-0 cursor-pointer whitespace-nowrap rounded-[4px] border px-3 py-1.5 font-sans text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine',
                    isSelected
                      ? 'border-tlc-pine bg-tlc-pine text-tlc-pine-on'
                      : 'border-tlc-border bg-tlc-surface text-tlc-muted hover:border-tlc-pine hover:text-tlc-ink',
                  )}
                >
                  {tab.label} ({tab.count})
                </button>
              );
            })}
          </ScrollRail>

          <div
            role="group"
            aria-label="Chế độ hiển thị tiện ích"
            className="inline-flex w-fit shrink-0 items-center rounded-[4px] border border-tlc-border bg-tlc-surface p-0.5"
          >
            <button
              type="button"
              aria-pressed={viewMode === 'grid'}
              onClick={() => setViewMode('grid')}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[4px] px-2.5 py-1.5 font-sans text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine',
                viewMode === 'grid'
                  ? 'bg-tlc-pine text-tlc-pine-on'
                  : 'text-tlc-muted hover:text-tlc-ink',
              )}
            >
              <LayoutGrid className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Lưới ảnh</span>
            </button>
            <button
              type="button"
              aria-pressed={viewMode === 'list'}
              onClick={() => setViewMode('list')}
              className={cn(
                'inline-flex cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[4px] px-2.5 py-1.5 font-sans text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine',
                viewMode === 'list'
                  ? 'bg-tlc-pine text-tlc-pine-on'
                  : 'text-tlc-muted hover:text-tlc-ink',
              )}
            >
              <List className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Danh sách gọn</span>
            </button>
          </div>
        </div>

        {viewMode === 'grid' ? (
          <>
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {visibleGridEntries.map(({ item, metaLine }) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSelectedItemId(item.id)}
                  className="group flex h-full min-w-0 cursor-pointer flex-col overflow-hidden rounded-[4px] border border-tlc-border bg-tlc-elevated text-left transition-colors hover:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine dark:bg-tlc-surface"
                >
                  <div className="relative aspect-[16/10] w-full overflow-hidden rounded-none bg-tlc-surface dark:bg-tlc-canvas">
                    {item.image?.trim() ? (
                      <ResponsiveImage
                        src={getProjectImageSource(item.image)}
                        alt={item.title}
                        preset="card"
                        fill
                        sizes="(min-width: 1024px) 33vw, (min-width: 640px) 50vw, 100vw"
                        className="rounded-none object-cover transition-transform duration-500 group-hover:scale-[1.03]"
                      />
                    ) : (
                      <div className="flex h-full w-full flex-col items-center justify-center gap-2 border-b border-tlc-border bg-tlc-surface px-4 text-center dark:bg-tlc-canvas">
                        <FacilityIcon
                          name={item.iconName || 'Home'}
                          className="h-8 w-8 text-tlc-muted/80"
                          aria-hidden="true"
                        />
                        <span className="font-sans text-[12px] text-tlc-muted">
                          Ảnh minh họa đang cập nhật
                        </span>
                      </div>
                    )}
                  </div>

                  <div className="flex flex-1 items-start gap-3 p-4">
                    <div className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-tlc-border bg-tlc-surface text-tlc-pine dark:bg-tlc-canvas">
                      <FacilityIcon
                        name={item.iconName || 'Home'}
                        className="h-4 w-4"
                        aria-hidden="true"
                      />
                    </div>
                    <div className="min-w-0 flex-1 space-y-1">
                      <h3 className="line-clamp-1 font-heading text-lg font-medium leading-snug text-tlc-ink transition-colors group-hover:text-tlc-pine">
                        {item.title}
                      </h3>
                      <p className="truncate font-sans text-xs text-tlc-muted">
                        {metaLine}
                      </p>
                    </div>
                  </div>
                </button>
              ))}
            </div>

            {canToggleShowAll && (
              <div className="mt-8 flex justify-center">
                <button
                  type="button"
                  aria-expanded={showAllInGrid}
                  onClick={() => setShowAllInGrid((prev) => !prev)}
                  className="cursor-pointer rounded-[4px] border border-tlc-border-strong bg-tlc-surface px-4 py-2 font-sans text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine"
                >
                  {showAllInGrid
                    ? 'Thu gọn'
                    : `Xem tất cả (${filteredEntries.length})`}
                </button>
              </div>
            )}
          </>
        ) : (
          <div className="grid grid-cols-1 gap-2.5 md:grid-cols-2">
            {filteredEntries.map(({ item, metaLine }) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setSelectedItemId(item.id)}
                className="group flex w-full min-w-0 cursor-pointer items-center justify-between gap-3 rounded-[4px] border border-tlc-border bg-tlc-elevated px-4 py-3 text-left transition-colors hover:border-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine dark:bg-tlc-surface"
              >
                <div className="flex min-w-0 flex-1 items-center gap-3">
                  <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-[4px] border border-tlc-border bg-tlc-surface text-tlc-pine dark:bg-tlc-canvas">
                    <FacilityIcon
                      name={item.iconName || 'Home'}
                      className="h-4 w-4"
                      aria-hidden="true"
                    />
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-heading text-base font-medium leading-snug text-tlc-ink transition-colors group-hover:text-tlc-pine">
                      {item.title}
                    </p>
                    <p className="truncate font-sans text-xs text-tlc-muted">
                      {metaLine}
                    </p>
                  </div>
                </div>
                <Maximize2
                  className="h-3.5 w-3.5 shrink-0 text-tlc-muted transition-colors group-hover:text-tlc-pine"
                  aria-hidden="true"
                />
              </button>
            ))}
          </div>
        )}

        <p className="mt-8 border-t border-tlc-border pt-4 font-sans text-[12px] leading-relaxed text-tlc-muted">
          * Hệ tiện ích áp dụng theo phạm vi nội khu / phân khu của từng tòa;
          hình ảnh mang tính minh họa theo hồ sơ thiết kế và quy định vận hành
          thực tế theo thông báo của Ban Quản lý.
        </p>
      </div>

      <Dialog
        open={isModalOpen && !isZoomOpen}
        onOpenChange={(open) => {
          if (!open && !isZoomOpen) {
            setSelectedItemId(null);
            setIsZoomOpen(false);
          }
        }}
      >
        {selectedEntry && (
          <DialogContent className="max-h-[92dvh] max-w-[calc(100%-2rem)] gap-4 overflow-y-auto rounded-[4px] border-tlc-border bg-tlc-elevated p-4 text-tlc-ink sm:max-w-3xl sm:p-6 dark:bg-tlc-surface">
            <DialogHeader className="gap-1.5 pr-10 text-left">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <MetaList
                  showDotFrom="sm"
                  dotClassName="text-tlc-border-strong"
                  className="font-sans text-xs font-medium text-tlc-muted"
                  items={[
                    selectedEntry.groupLabel,
                    selectedEntry.metaLine,
                    <span
                      key="facility-counter"
                      className="metric-value text-tlc-pine"
                    >
                      {selectedIndex + 1} / {filteredEntries.length}
                    </span>,
                  ]}
                />
                {selectedEntry.item.image?.trim() && (
                  <button
                    type="button"
                    onClick={() => setIsZoomOpen(true)}
                    className="inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-surface px-2.5 py-1 font-sans text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine dark:bg-tlc-canvas"
                  >
                    <Maximize2 className="h-3 w-3 text-tlc-pine" aria-hidden="true" />
                    <span>Phóng to</span>
                  </button>
                )}
              </div>
              <DialogTitle className="font-heading text-lg font-medium leading-snug text-tlc-ink sm:text-xl">
                {selectedEntry.item.title}
              </DialogTitle>
              <DialogDescription
                className={
                  selectedEntry.item.description
                    ? 'font-sans text-sm leading-relaxed text-tlc-body'
                    : 'sr-only'
                }
              >
                {selectedEntry.item.description ||
                  `Thông tin chi tiết tiện ích: ${selectedEntry.item.title}`}
              </DialogDescription>
            </DialogHeader>

            <div className="relative aspect-[16/10] w-full overflow-hidden rounded-none border border-tlc-border bg-tlc-canvas">
              {selectedEntry.item.image?.trim() ? (
                <button
                  type="button"
                  onClick={() => setIsZoomOpen(true)}
                  aria-label={`Phóng to ảnh tiện ích: ${selectedEntry.item.title}`}
                  className="group relative block h-full w-full cursor-zoom-in focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-tlc-pine"
                >
                  <ResponsiveImage
                    src={getProjectImageSource(selectedEntry.item.image)}
                    alt={selectedEntry.item.title}
                    preset="original"
                    fill
                    sizes="(min-width: 768px) 720px, calc(100vw - 48px)"
                    className="rounded-none object-contain"
                  />
                </button>
              ) : (
                <div className="flex h-full w-full flex-col items-center justify-center gap-2 bg-tlc-surface px-4 text-center dark:bg-tlc-canvas">
                  <FacilityIcon
                    name={selectedEntry.item.iconName || 'Home'}
                    className="h-10 w-10 text-tlc-muted/80"
                    aria-hidden="true"
                  />
                  <span className="font-sans text-xs text-tlc-muted">
                    Ảnh minh họa đang cập nhật
                  </span>
                </div>
              )}

              {filteredEntries.length > 1 && (
                <>
                  <button
                    type="button"
                    onClick={goPrev}
                    aria-label="Tiện ích trước"
                    className="absolute top-1/2 left-3 z-10 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] border border-tlc-border bg-tlc-elevated/90 text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine dark:bg-tlc-surface/90"
                  >
                    <ChevronLeft className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <button
                    type="button"
                    onClick={goNext}
                    aria-label="Tiện ích sau"
                    className="absolute top-1/2 right-3 z-10 inline-flex h-9 w-9 -translate-y-1/2 cursor-pointer items-center justify-center rounded-[4px] border border-tlc-border bg-tlc-elevated/90 text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine dark:bg-tlc-surface/90"
                  >
                    <ChevronRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </>
              )}
            </div>

            {selectedEntry.operationNote && (
              <p className="flex items-start gap-2 rounded-[4px] border border-tlc-bronze-border bg-tlc-bronze-tint px-3.5 py-2.5 font-sans text-xs leading-relaxed text-tlc-bronze">
                <Info className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>Lưu ý vận hành: {selectedEntry.operationNote}</span>
              </p>
            )}
          </DialogContent>
        )}
      </Dialog>

      {isZoomOpen && zoomActiveIndex >= 0 && (
        <LazySafeImageZoomModal
          items={zoomItems}
          activeIndex={zoomActiveIndex}
          onActiveIndexChange={(nextIndex) => {
            const target = zoomableEntries[nextIndex];
            if (target) setSelectedItemId(target.item.id);
          }}
          onClose={() => setIsZoomOpen(false)}
        />
      )}
    </section>
  );
}
