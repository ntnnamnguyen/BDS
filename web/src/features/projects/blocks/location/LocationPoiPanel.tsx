'use client';

import { ChevronDown, ChevronUp, Search, X } from 'lucide-react';
import { useState } from 'react';

import { ScrollRail } from '@/components/ui/layout-primitives';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { PoiStatusDot } from '@/features/pois/components/PoiStatusDot';
import {
  POI_STATUS_META,
  resolvePoiCategoryColor,
  resolvePoiGroupCategories,
  type PoiOperationalStatus,
} from '@/features/pois/visuals';
import { cn } from '@/lib/utils';

export interface LocationPoiCoordinates {
  lat: number;
  lng: number;
}

export interface LocationPoiItem {
  category: string;
  coordinates: LocationPoiCoordinates | null;
  highlight: boolean;
  name: string;
  status: PoiOperationalStatus;
  unit: '' | 'km' | 'm' | 'min';
  value: string;
}

export interface LocationPoiGroup {
  groupName: string;
  items: LocationPoiItem[];
}

export interface FilteredLocationPoiEntry {
  poiKey: string;
  groupIndex: number;
  groupName: string;
  item: LocationPoiItem;
}

export function normalizeViSearch(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'd')
    .toLowerCase()
    .trim();
}

export function formatPoiDistance(
  value: string,
  unit: LocationPoiItem['unit'],
): string {
  const trimmedValue = value.trim();
  if (!trimmedValue) return '';
  if (unit === 'min') return `${trimmedValue} phút`;
  return [trimmedValue, unit].filter(Boolean).join(' ');
}

interface LocationPoiPanelProps {
  poiGroups: readonly LocationPoiGroup[];
  filteredEntries: readonly FilteredLocationPoiEntry[];
  totalPoiCount: number;
  hasHighlightPois: boolean;
  hasNonOperationalPois: boolean;
  isDarkTheme: boolean;
  selectedGroupIndex: number | 'ALL';
  onSelectGroupIndex: (next: number | 'ALL') => void;
  searchQuery: string;
  onSearchQueryChange: (next: string) => void;
  onlyHighlighted: boolean;
  onToggleOnlyHighlighted: () => void;
  onlyOperational: boolean;
  onToggleOnlyOperational: () => void;
  onResetFilters: () => void;
  activePoiKey: string | null;
  hoveredPoiKey: string | null;
  mapReady: boolean;
  onHoverPoiEnter: (poiKey: string, coords: LocationPoiCoordinates) => void;
  onHoverPoiLeave: (poiKey: string) => void;
  onFocusPoi: (poiKey: string) => void;
  onBlurPoi: (poiKey: string) => void;
  onSelectPoi: (poiKey: string, coords: LocationPoiCoordinates) => void;
}

const DEFAULT_VISIBLE_POIS = 4;

/** Compact POI filter tabs (with 6-category color dots), accent-insensitive search, and status-encoded list. */
export function LocationPoiPanel({
  poiGroups,
  filteredEntries,
  totalPoiCount,
  hasHighlightPois,
  hasNonOperationalPois,
  isDarkTheme,
  selectedGroupIndex,
  onSelectGroupIndex,
  searchQuery,
  onSearchQueryChange,
  onlyHighlighted,
  onToggleOnlyHighlighted,
  onlyOperational,
  onToggleOnlyOperational,
  onResetFilters,
  activePoiKey,
  hoveredPoiKey,
  mapReady,
  onHoverPoiEnter,
  onHoverPoiLeave,
  onFocusPoi,
  onBlurPoi,
  onSelectPoi,
}: LocationPoiPanelProps) {
  const expandScopeKey = `${String(selectedGroupIndex)}:${String(onlyHighlighted)}:${String(onlyOperational)}`;
  const [prevExpandScopeKey, setPrevExpandScopeKey] = useState(expandScopeKey);
  const [isExpanded, setIsExpanded] = useState(false);

  if (expandScopeKey !== prevExpandScopeKey) {
    setPrevExpandScopeKey(expandScopeKey);
    setIsExpanded(false);
  }

  const visibleGroups = poiGroups.slice(0, 4);
  const overflowGroups = poiGroups.slice(4);
  const isOverflowActive =
    typeof selectedGroupIndex === 'number' && selectedGroupIndex >= 4;

  const hasSearchText = searchQuery.trim().length > 0;
  const showSearch = totalPoiCount > 6;
  const showToolsRow = showSearch || hasHighlightPois || hasNonOperationalPois;
  const showGroupLabel = selectedGroupIndex === 'ALL' && poiGroups.length > 1;

  const isCollapsedList =
    !isExpanded && !hasSearchText && filteredEntries.length > DEFAULT_VISIBLE_POIS;
  const renderedEntries = isCollapsedList
    ? filteredEntries.slice(0, DEFAULT_VISIBLE_POIS)
    : filteredEntries;
  const hiddenCount = filteredEntries.length - DEFAULT_VISIBLE_POIS;

  return (
    <div className="space-y-3" aria-label="Kết nối khu vực">
      {poiGroups.length > 1 && (
        <div className="flex min-w-0 items-start gap-2">
          <ScrollRail
            wrapFrom="sm"
            fadeBgClassName="from-tlc-canvas"
            role="tablist"
            aria-label="Phân loại điểm kết nối"
            className="min-w-0 flex-1"
            railClassName="gap-1.5 pb-0"
          >
            <button
              type="button"
              role="tab"
              aria-selected={selectedGroupIndex === 'ALL'}
              onClick={() => onSelectGroupIndex('ALL')}
              className={cn(
                'shrink-0 cursor-pointer whitespace-nowrap rounded-[4px] border px-2.5 py-1.5 font-sans text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine',
                selectedGroupIndex === 'ALL'
                  ? 'border-tlc-pine bg-tlc-pine text-tlc-pine-on'
                  : 'border-tlc-border bg-tlc-surface text-tlc-muted hover:border-tlc-pine hover:text-tlc-ink',
              )}
            >
              Tất cả ({totalPoiCount})
            </button>

            {visibleGroups.map((group, idx) => {
              const isSelected = selectedGroupIndex === idx;
              const useBrightDot = isSelected ? !isDarkTheme : isDarkTheme;
              const groupCategories = resolvePoiGroupCategories(
                group.items,
                group.groupName,
              ).slice(0, 3);
              const dotEdgeRing = isSelected
                ? isDarkTheme
                  ? '0 0 0 1px rgba(255, 255, 255, 0.72)'
                  : '0 0 0 1px rgba(13, 20, 18, 0.25)'
                : undefined;
              return (
                <button
                  key={`${group.groupName}-${idx}`}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onSelectGroupIndex(idx)}
                  className={cn(
                    'inline-flex shrink-0 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[4px] border px-2.5 py-1.5 font-sans text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine',
                    isSelected
                      ? 'border-tlc-pine bg-tlc-pine text-tlc-pine-on'
                      : 'border-tlc-border bg-tlc-surface text-tlc-muted hover:border-tlc-pine hover:text-tlc-ink',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className="inline-flex shrink-0 items-center gap-1"
                  >
                    {groupCategories.map((category) => (
                      <span
                        key={category}
                        className="h-1.5 w-1.5 shrink-0 rounded-full"
                        style={{
                          backgroundColor: resolvePoiCategoryColor(
                            category,
                            useBrightDot,
                          ),
                          boxShadow: dotEdgeRing,
                        }}
                      />
                    ))}
                  </span>
                  <span>
                    {group.groupName} ({group.items.length})
                  </span>
                </button>
              );
            })}
          </ScrollRail>

          {overflowGroups.length > 0 && (
            <Select
              value={isOverflowActive ? String(selectedGroupIndex) : ''}
              onValueChange={(next) => {
                const parsed = Number(next);
                if (Number.isInteger(parsed) && parsed >= 4) {
                  onSelectGroupIndex(parsed);
                }
              }}
            >
              <SelectTrigger
                aria-label="Chọn thêm nhóm điểm kết nối"
                className={cn(
                  'h-[34px] shrink-0 rounded-[4px] border px-2.5 font-sans text-xs font-medium transition-colors data-[size=default]:h-[34px]',
                  isOverflowActive
                    ? 'border-tlc-pine bg-tlc-pine text-tlc-pine-on hover:bg-tlc-pine-hover [&>svg]:text-tlc-pine-on'
                    : 'border-tlc-border bg-tlc-surface text-tlc-ink hover:border-tlc-pine',
                )}
              >
                <SelectValue placeholder={`Khác (+${overflowGroups.length})`} />
              </SelectTrigger>
              <SelectContent
                position="popper"
                align="end"
                className="rounded-[4px] border-tlc-border bg-tlc-elevated text-tlc-ink dark:bg-tlc-surface"
              >
                {overflowGroups.map((group, offset) => {
                  const groupIndex = offset + 4;
                  const groupCategories = resolvePoiGroupCategories(
                    group.items,
                    group.groupName,
                  ).slice(0, 3);
                  return (
                    <SelectItem
                      key={`${group.groupName}-${groupIndex}`}
                      value={String(groupIndex)}
                      className="rounded-[4px] font-sans text-xs"
                    >
                      <span className="inline-flex items-center gap-1.5">
                        <span
                          aria-hidden="true"
                          className="inline-flex shrink-0 items-center gap-1"
                        >
                          {groupCategories.map((category) => (
                            <span
                              key={category}
                              className="h-1.5 w-1.5 shrink-0 rounded-full"
                              style={{
                                backgroundColor: resolvePoiCategoryColor(
                                  category,
                                  isDarkTheme,
                                ),
                              }}
                            />
                          ))}
                        </span>
                        <span>
                          {group.groupName} ({group.items.length})
                        </span>
                      </span>
                    </SelectItem>
                  );
                })}
              </SelectContent>
            </Select>
          )}
        </div>
      )}

      {showToolsRow && (
        <div className="flex min-w-0 items-center gap-1.5">
          {showSearch && (
            <div className="relative min-w-0 flex-1">
              <Search
                aria-hidden="true"
                className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-tlc-muted"
              />
              <input
                type="search"
                value={searchQuery}
                onChange={(event) => onSearchQueryChange(event.target.value)}
                placeholder="Tìm điểm kết nối..."
                aria-label="Tìm điểm kết nối"
                className="h-8 w-full rounded-[4px] border border-tlc-border bg-tlc-surface pr-7 pl-8 font-sans text-xs text-tlc-ink placeholder:text-tlc-muted focus:border-tlc-pine focus:outline-none"
              />
              {searchQuery && (
                <button
                  type="button"
                  onClick={() => onSearchQueryChange('')}
                  aria-label="Xóa từ khóa tìm kiếm"
                  className="absolute top-1/2 right-2 -translate-y-1/2 cursor-pointer rounded-[4px] p-0.5 text-tlc-muted hover:text-tlc-ink"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              )}
            </div>
          )}

          {hasNonOperationalPois && (
            <button
              type="button"
              aria-pressed={onlyOperational}
              onClick={onToggleOnlyOperational}
              className={cn(
                'h-8 shrink-0 cursor-pointer whitespace-nowrap rounded-[4px] border px-2 font-sans text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine',
                onlyOperational
                  ? 'border-tlc-pine bg-tlc-pine-tint text-tlc-pine'
                  : 'border-tlc-border bg-tlc-surface text-tlc-muted hover:border-tlc-pine hover:text-tlc-ink',
              )}
            >
              Chỉ hiện hữu
            </button>
          )}

          {hasHighlightPois && (
            <button
              type="button"
              aria-pressed={onlyHighlighted}
              onClick={onToggleOnlyHighlighted}
              className={cn(
                'h-8 shrink-0 cursor-pointer whitespace-nowrap rounded-[4px] border px-2 font-sans text-xs font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine',
                onlyHighlighted
                  ? 'border-tlc-bronze-border bg-tlc-bronze-tint text-tlc-bronze'
                  : 'border-tlc-border bg-tlc-surface text-tlc-muted hover:border-tlc-pine hover:text-tlc-ink',
              )}
            >
              Nổi bật
            </button>
          )}
        </div>
      )}

      {renderedEntries.length > 0 ? (
        <div className="rounded-[4px] border border-tlc-border bg-tlc-surface/60">
          <ul
            className={cn(
              'divide-y divide-tlc-border p-1',
              !isCollapsedList &&
                filteredEntries.length > DEFAULT_VISIBLE_POIS &&
                'max-h-[260px] overflow-y-auto',
            )}
          >
            {renderedEntries.map(({ poiKey, groupName, item }) => {
              const isActivePoi = activePoiKey === poiKey;
              const isHoveredPoi = hoveredPoiKey === poiKey;
              const isEmphasized = isActivePoi || isHoveredPoi;
              const distanceLabel = formatPoiDistance(item.value, item.unit);
              const canFlyToPoi = Boolean(item.coordinates && mapReady);
              const dotColor = resolvePoiCategoryColor(
                item.category || groupName,
                isDarkTheme,
              );
              const statusMeta = POI_STATUS_META[item.status];
              const statusTooltip =
                item.status !== 'OPERATIONAL' ? statusMeta.label : undefined;

              const content = (
                <>
                  <span
                    className={cn(
                      'inline-flex min-w-0 flex-1 items-center gap-2',
                      isEmphasized
                        ? 'font-semibold text-tlc-pine'
                        : item.highlight
                          ? 'font-medium text-tlc-ink'
                          : 'text-tlc-body',
                    )}
                    title={statusTooltip}
                  >
                    <PoiStatusDot
                      status={item.status}
                      color={dotColor}
                      size={12}
                      isDarkSurface={isDarkTheme}
                    />
                    <span className="truncate">{item.name}</span>
                    {showGroupLabel && (
                      <span className="hidden shrink-0 text-[12px] font-normal text-tlc-muted sm:inline">
                        {groupName}
                      </span>
                    )}
                  </span>
                  {distanceLabel && (
                    <span className="metric-value shrink-0 font-sans text-xs font-semibold text-tlc-pine sm:text-sm">
                      {distanceLabel}
                    </span>
                  )}
                </>
              );

              return (
                <li key={poiKey}>
                  {item.coordinates ? (
                    <button
                      type="button"
                      disabled={!canFlyToPoi}
                      aria-pressed={isActivePoi}
                      aria-label={
                        statusTooltip
                          ? `${item.name} (${statusTooltip})`
                          : item.name
                      }
                      onPointerEnter={(event) => {
                        if (
                          event.pointerType === 'mouse' &&
                          canFlyToPoi &&
                          item.coordinates
                        ) {
                          onHoverPoiEnter(poiKey, item.coordinates);
                        }
                      }}
                      onPointerLeave={(event) => {
                        if (event.pointerType === 'mouse') {
                          onHoverPoiLeave(poiKey);
                        }
                      }}
                      onFocus={() => {
                        if (canFlyToPoi) onFocusPoi(poiKey);
                      }}
                      onBlur={() => onBlurPoi(poiKey)}
                      onClick={() =>
                        item.coordinates && onSelectPoi(poiKey, item.coordinates)
                      }
                      className={cn(
                        'flex w-full cursor-pointer items-center justify-between gap-3 rounded-[4px] px-2.5 py-2 text-left text-xs transition-colors sm:text-sm disabled:cursor-default disabled:opacity-80 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-tlc-pine',
                        isActivePoi
                          ? 'bg-tlc-pine-tint text-tlc-pine'
                          : isHoveredPoi
                            ? 'bg-tlc-elevated text-tlc-ink'
                            : 'hover:bg-tlc-elevated',
                      )}
                    >
                      {content}
                    </button>
                  ) : (
                    <div className="flex items-center justify-between gap-3 px-2.5 py-2 text-xs sm:text-sm">
                      {content}
                    </div>
                  )}
                </li>
              );
            })}
          </ul>

          {!hasSearchText && filteredEntries.length > DEFAULT_VISIBLE_POIS && (
            <button
              type="button"
              aria-expanded={!isCollapsedList}
              onClick={() => setIsExpanded((prev) => !prev)}
              className="flex w-full cursor-pointer items-center justify-center gap-1 border-t border-tlc-border px-3 py-2 font-sans text-xs font-medium text-tlc-pine transition-colors hover:bg-tlc-elevated"
            >
              <span>
                {isCollapsedList ? `Xem thêm (${hiddenCount})` : 'Thu gọn'}
              </span>
              {isCollapsedList ? (
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
              ) : (
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
              )}
            </button>
          )}
        </div>
      ) : (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-[4px] border border-tlc-border bg-tlc-surface px-3 py-2.5 font-sans text-xs text-tlc-muted">
          <span>Không tìm thấy điểm kết nối phù hợp.</span>
          <button
            type="button"
            onClick={onResetFilters}
            className="cursor-pointer font-medium text-tlc-pine underline-offset-4 hover:underline"
          >
            Xóa bộ lọc
          </button>
        </div>
      )}
    </div>
  );
}
