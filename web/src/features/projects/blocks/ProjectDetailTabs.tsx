'use client';

import Link from 'next/link';
import { usePathname, useRouter } from 'next/navigation';
import { useEffect, useMemo, useRef, useState } from 'react';

import type { ProjectSalesPolicyVersion } from '@/features/investment/policy-schema';
import {
  collectFloorPlanUnits,
  type FloorPlanSelectableUnit,
} from '@/features/projects/floor-plan';
import { isKnownProjectBlock } from '@/features/projects/block-guards';
import type {
  FloorPlanBlockData,
  ProjectBlock,
  ProjectBlockType,
} from '@/features/projects/schemas';
import { cn } from '@/lib/utils';
import BlockRenderer from './BlockRenderer';
import type { ProjectBlockLeadContext } from './types';

interface ProjectDetailTabsProps {
  blocks?: readonly ProjectBlock[] | null;
  queryParam?: string;
  basePath?: string;
  initialTabSlug?: string;
  initialUnitId?: string;
  salesPolicy?: ProjectSalesPolicyVersion | null;
  activePolicyVersionCode?: string | null;
  isPreview?: boolean;
  leadContext?: ProjectBlockLeadContext;
}

interface TabDefinition {
  label: string;
  slug: string;
  types: readonly ProjectBlockType[];
}

interface TabGroup extends TabDefinition {
  blocks: ProjectBlock[];
}

const TAB_DEFINITIONS: readonly TabDefinition[] = [
  { label: 'Tổng quan', slug: 'overview', types: ['PROJECT_OVERVIEW'] },
  { label: 'Vị trí & Bản đồ', slug: 'location', types: ['LOCATION', 'LOCATION_MAP'] },
  { label: 'Tiện ích', slug: 'facilities', types: ['FACILITIES_GRID'] },
  { label: 'Hình ảnh', slug: 'gallery', types: ['IMAGE_GALLERY'] },
  { label: 'Mặt bằng & Mã căn', slug: 'floor-plan', types: ['FLOOR_PLAN'] },
  { label: 'Tiến độ', slug: 'timeline', types: ['TIMELINE_PROGRESS'] },
  { label: 'Bảng giá', slug: 'pricing', types: ['PRICING_TABLE'] },
  { label: 'Tính dòng tiền', slug: 'financial-lab', types: ['FINANCIAL_LAB'] },
  { label: 'Chính sách', slug: 'policy', types: ['SALES_POLICY'] },
];

function groupBlocks(blocks: readonly ProjectBlock[]): TabGroup[] {
  const safeBlocks = blocks.filter(isKnownProjectBlock);

  return TAB_DEFINITIONS.flatMap((definition) => {
    const matchingBlocks = safeBlocks.filter((block) =>
      definition.types.includes(block.type),
    );

    return matchingBlocks.length > 0
      ? [{ ...definition, blocks: matchingBlocks }]
      : [];
  });
}

function resolveTabSlug(groups: readonly TabGroup[], requested?: string): string {
  if (requested && groups.some((group) => group.slug === requested)) {
    return requested;
  }
  return groups[0]?.slug ?? '';
}

export default function ProjectDetailTabs({
  blocks = [],
  queryParam = 'tab',
  basePath,
  initialTabSlug,
  initialUnitId,
  salesPolicy = null,
  activePolicyVersionCode = null,
  isPreview = false,
  leadContext,
}: ProjectDetailTabsProps) {
  const pathname = usePathname();
  const router = useRouter();
  const tabScrollContainerRef = useRef<HTMLDivElement>(null);
  const tabNavRef = useRef<HTMLElement>(null);
  const hasSyncedInitialTabRef = useRef(false);
  const pendingTargetIdRef = useRef<string | null>(null);
  const safeBlocks = useMemo(
    () => (blocks ?? []).filter(isKnownProjectBlock),
    [blocks],
  );
  const groups = useMemo(() => groupBlocks(safeBlocks), [safeBlocks]);
  const floorPlanUnits = useMemo(() => {
    const floorPlanData = safeBlocks
      .filter((block): block is Extract<ProjectBlock, { type: 'FLOOR_PLAN' }> =>
        block.type === 'FLOOR_PLAN',
      )
      .map((block) => block.data as FloorPlanBlockData);
    return collectFloorPlanUnits(floorPlanData);
  }, [safeBlocks]);

  const propSelectionKey = `${initialTabSlug ?? ''}:${initialUnitId ?? ''}`;
  const [unitSelectionNonce, setUnitSelectionNonce] = useState(0);
  const [scrollRequestNonce, setScrollRequestNonce] = useState(0);
  const [selectionOverride, setSelectionOverride] = useState<{
    baseKey: string;
    tab?: string;
    unitId?: string;
  } | null>(null);

  const activeOverride =
    selectionOverride && selectionOverride.baseKey === propSelectionKey
      ? selectionOverride
      : null;
  const activeSlug = resolveTabSlug(
    groups,
    activeOverride?.tab ?? initialTabSlug,
  );
  const selectedUnitId = activeOverride?.unitId ?? initialUnitId;

  useEffect(() => {
    const handleSelectTab = (event: Event) => {
      const requested = (
        event as CustomEvent<
          string | { tab: string; unitId?: string; targetId?: string }
        >
      ).detail;
      if (typeof requested === 'string') {
        setSelectionOverride({
          baseKey: propSelectionKey,
          tab: requested,
          unitId: selectedUnitId,
        });
        return;
      }
      if (
        requested &&
        typeof requested === 'object' &&
        typeof requested.tab === 'string'
      ) {
        const nextTab = requested.tab;
        const nextUnitId =
          typeof requested.unitId === 'string'
            ? requested.unitId
            : selectedUnitId;
        setSelectionOverride({
          baseKey: propSelectionKey,
          tab: nextTab,
          unitId: nextUnitId,
        });
        if (typeof requested.unitId === 'string' || nextTab === 'financial-lab') {
          setUnitSelectionNonce((prev) => prev + 1);
        }
        const nextParams = new URLSearchParams(window.location.search);
        nextParams.set(queryParam, nextTab);
        if (nextTab === 'financial-lab') {
          nextParams.delete('flTab');
        }
        if (nextUnitId) {
          nextParams.set('unitId', nextUnitId);
        }
        router.replace(`${basePath || pathname}?${nextParams.toString()}`, {
          scroll: false,
        });
        pendingTargetIdRef.current =
          typeof requested.targetId === 'string' && requested.targetId.trim()
            ? requested.targetId.trim()
            : 'project-detail-tabs';
        setScrollRequestNonce((prev) => prev + 1);
      }
    };
    window.addEventListener('ho-so-chung-cu:select-project-tab', handleSelectTab);
    return () => {
      window.removeEventListener(
        'ho-so-chung-cu:select-project-tab',
        handleSelectTab,
      );
    };
  }, [basePath, pathname, propSelectionKey, queryParam, router, selectedUnitId]);

  useEffect(() => {
    const isInitialMount = !hasSyncedInitialTabRef.current;
    hasSyncedInitialTabRef.current = true;
    if (isInitialMount && !initialTabSlug) return;

    const scrollContainer = tabScrollContainerRef.current;
    const navEl = tabNavRef.current;
    if (!scrollContainer || !navEl || !activeSlug) return;

    const maxScrollLeft = scrollContainer.scrollWidth - scrollContainer.clientWidth;
    if (maxScrollLeft <= 0) return;

    const activeTabEl = navEl.querySelector<HTMLElement>(
      `#project-tab-${CSS.escape(activeSlug)}`,
    );
    if (!activeTabEl) return;

    const containerRect = scrollContainer.getBoundingClientRect();
    const tabRect = activeTabEl.getBoundingClientRect();
    const targetLeft =
      scrollContainer.scrollLeft +
      (tabRect.left - containerRect.left) -
      (containerRect.width - tabRect.width) / 2;
    const clampedLeft = Math.max(0, Math.min(maxScrollLeft, targetLeft));
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    scrollContainer.scrollTo({
      left: clampedLeft,
      behavior: isInitialMount || prefersReducedMotion ? 'auto' : 'smooth',
    });
  }, [activeSlug, initialTabSlug]);

  useEffect(() => {
    if (scrollRequestNonce === 0) return;
    const requestedId = pendingTargetIdRef.current;
    if (!requestedId) return;

    const rafId = window.requestAnimationFrame(() => {
      pendingTargetIdRef.current = null;
      const targetEl =
        document.getElementById(requestedId) ??
        document.getElementById('project-detail-tabs');
      if (!targetEl) return;
      const prefersReducedMotion =
        window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      targetEl.scrollIntoView({
        behavior: prefersReducedMotion ? 'auto' : 'smooth',
        block: 'start',
      });
    });

    return () => {
      window.cancelAnimationFrame(rafId);
    };
  }, [activeSlug, scrollRequestNonce]);

  if (groups.length === 0) return null;

  const activeGroup =
    groups.find((group) => group.slug === activeSlug) ?? groups[0];
  if (!activeGroup) return null;

  const targetPath = basePath || pathname;
  const hasFinancialLab = groups.some((group) => group.slug === 'financial-lab');

  const hrefFor = (slug: string) => {
    const nextParams = new URLSearchParams();
    nextParams.set(queryParam, slug);
    if (
      selectedUnitId &&
      (slug === 'floor-plan' || slug === 'financial-lab')
    ) {
      nextParams.set('unitId', selectedUnitId);
    }
    if (salesPolicy?.versionCode && salesPolicy.versionCode !== activePolicyVersionCode) {
      nextParams.set('pv', salesPolicy.versionCode);
    }
    return `${targetPath}?${nextParams.toString()}`;
  };

  const handleSelectUnitForFinancialLab = hasFinancialLab
    ? (unit: FloorPlanSelectableUnit) => {
        setSelectionOverride({
          baseKey: propSelectionKey,
          tab: 'financial-lab',
          unitId: unit.id,
        });
        setUnitSelectionNonce((prev) => prev + 1);
        const nextParams = new URLSearchParams(window.location.search);
        nextParams.set(queryParam, 'financial-lab');
        nextParams.delete('flTab');
        nextParams.set('unitId', unit.id);
        router.replace(`${targetPath}?${nextParams.toString()}`, {
          scroll: false,
        });
        pendingTargetIdRef.current = 'project-detail-tabs';
        setScrollRequestNonce((prev) => prev + 1);
      }
    : undefined;

  return (
    <section
      id="project-detail-tabs"
      aria-label="Thông tin chi tiết dự án"
      className={cn(
        'bg-tlc-canvas',
        isPreview ? 'scroll-mt-28 sm:scroll-mt-16' : 'scroll-mt-24',
      )}
    >
      <div
        className={cn(
          'sticky z-40 border-y border-tlc-border bg-tlc-canvas/95 backdrop-blur-md',
          isPreview ? 'top-[88px] sm:top-[56px]' : 'top-[68px]',
        )}
      >
        <div className="relative mx-auto max-w-7xl">
          <div
            ref={tabScrollContainerRef}
            className="overflow-x-auto px-4 pr-10 sm:px-6 lg:px-8"
          >
            <nav
              ref={tabNavRef}
              aria-label="Danh mục thông tin dự án"
              className="flex min-w-max justify-start gap-6 py-3.5 md:justify-center"
            >
            {groups.map((group) => {
              const selected = group.slug === activeGroup.slug;

              return (
                <Link
                  id={`project-tab-${group.slug}`}
                  aria-controls={`project-tab-panel-${group.slug}`}
                  aria-current={selected ? 'page' : undefined}
                  onClick={() =>
                    setSelectionOverride({
                      baseKey: propSelectionKey,
                      tab: group.slug,
                      unitId: selectedUnitId,
                    })
                  }
                  className={cn(
                    'rounded-none border-b-[1.5px] pb-1.5 text-xs whitespace-nowrap transition-colors',
                    selected
                      ? 'border-tlc-pine font-semibold text-tlc-pine'
                      : 'border-transparent font-normal text-tlc-muted hover:text-tlc-ink',
                  )}
                  href={hrefFor(group.slug)}
                  key={group.slug}
                  scroll={false}
                >
                  {group.label}
                </Link>
              );
            })}
            </nav>
          </div>
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-y-0 right-0 w-8 bg-gradient-to-l from-tlc-canvas to-transparent md:hidden"
          />
        </div>
      </div>

      {groups.map((group) => {
        const selected = group.slug === activeGroup.slug;

        return (
          <div
            key={group.slug}
            id={`project-tab-panel-${group.slug}`}
            aria-labelledby={`project-tab-${group.slug}`}
            hidden={!selected}
          >
            <BlockRenderer
              blocks={group.blocks}
              isTabActive={selected}
              floorPlanUnits={floorPlanUnits}
              selectedUnitId={selectedUnitId}
              unitSelectionNonce={unitSelectionNonce}
              onSelectUnitForFinancialLab={handleSelectUnitForFinancialLab}
              leadContext={leadContext}
              salesPolicy={salesPolicy}
              activePolicyVersionCode={activePolicyVersionCode}
            />
          </div>
        );
      })}
    </section>
  );
}
