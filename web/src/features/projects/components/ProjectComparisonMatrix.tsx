"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";
import { ArrowLeft, ChevronDown, ChevronUp } from "lucide-react";

import { ExportShareBar } from "@/components/ui/export-share-bar";
import { CtaPanel } from "@/components/ui/layout-compositions";
import { ScrollRail } from "@/components/ui/layout-primitives";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { SectionHeading } from "@/components/ui/section-heading";
import { ShareButton } from "@/components/ui/share-button";
import { formatVND } from "@/features/investment/calculator";
import {
  PrivateContactFormClient,
  type LeadInterestPrimitive,
} from "@/features/leads/components/PrivateContactFormClient";
import {
  applyUnitCategoryToComparison,
  buildCompareProjectsHref,
  buildSuggestedComparisonPairs,
  getAvailableCompareUnitCategories,
  MAX_COMPARE_PROJECTS,
  type CompareUnitCategory,
  type ProjectComparisonBenchmark,
  type ProjectComparisonHighlightItem,
  type ProjectComparisonItem,
} from "@/features/projects/compare";
import {
  buildCompareSummaryCashflowLine,
  COMPARE_PAYMENT_MODE_LABELS,
  computeCashflowWinners,
  evaluateComparisonItemCashflow,
  formatCashflowBillion,
  formatCashflowMonthlyMillions,
  isValidSchemeCode,
  isValidUnitOverrideId,
  sanitizeCompareOverridesForSlugs,
  type ComparePaymentMode,
  type ProjectComparisonCashflowResult,
} from "@/features/projects/compare-cashflow";
import {
  toCompareProjectRef,
  useOptionalCompareTray,
} from "@/features/projects/components/CompareTrayContext";
import { ComparisonPdfButton } from "@/features/projects/components/ComparisonPdfButton";
import { ComparisonHighlightsStrip } from "@/features/projects/components/compare/ComparisonHighlightsStrip";
import { ComparisonPaymentModeBar } from "@/features/projects/components/compare/ComparisonPaymentModeBar";
import { ComparisonSelectorBar } from "@/features/projects/components/compare/ComparisonSelectorBar";
import { ComparisonTableGroups } from "@/features/projects/components/compare/ComparisonTableGroups";
import { ComparisonUnitFilterBar } from "@/features/projects/components/compare/ComparisonUnitFilterBar";
import {
  formatMillionPerSqm,
  shortProjectName,
  type AvailableCompareOption,
  type GroupKey,
} from "@/features/projects/components/compare/ComparisonTablePrimitives";
import { buildExportFileName } from "@/lib/export/brand-contract";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";
import type { CompareSummaryCardPayload } from "@/lib/share/summary-card";
import { cn } from "@/lib/utils";

interface ProjectComparisonMatrixProps {
  items: readonly ProjectComparisonItem[];
  benchmark: ProjectComparisonBenchmark;
  availableProjects: readonly AvailableCompareOption[];
  initialUnitCategory?: CompareUnitCategory;
  initialPaymentMode?: ComparePaymentMode;
  initialUnitOverrides?: Readonly<Record<string, string>>;
  initialSchemeOverrides?: Readonly<Record<string, string>>;
  showMockData?: boolean;
  leadMockConfig: LeadMockUiConfig;
}

const DESKTOP_MEDIA_QUERY = "(min-width: 768px)";

function subscribeDesktopViewport(callback: () => void) {
  if (typeof window === "undefined") return () => {};
  const mql = window.matchMedia(DESKTOP_MEDIA_QUERY);
  mql.addEventListener("change", callback);
  return () => mql.removeEventListener("change", callback);
}

function getDesktopViewportSnapshot(): boolean {
  if (typeof window === "undefined") return false;
  return window.matchMedia(DESKTOP_MEDIA_QUERY).matches;
}

export function ProjectComparisonMatrix({
  items,
  benchmark,
  availableProjects,
  initialUnitCategory = "all",
  initialPaymentMode = "none",
  initialUnitOverrides,
  initialSchemeOverrides,
  showMockData = false,
  leadMockConfig,
}: ProjectComparisonMatrixProps) {
  const router = useRouter();
  const tray = useOptionalCompareTray();
  const replaceTrayAll = tray?.replaceAll;
  const isDesktop = useSyncExternalStore(
    subscribeDesktopViewport,
    getDesktopViewportSnapshot,
    () => false,
  );
  const [groupOverrides, setGroupOverrides] = useState<
    Partial<Record<GroupKey, boolean>>
  >({});
  const [pickerSlug, setPickerSlug] = useState<string>("");
  const [onlyDifferences, setOnlyDifferences] = useState<boolean>(false);
  const [mobilePair, setMobilePair] = useState<[number, number]>([0, 1]);
  const [prevInitialUnit, setPrevInitialUnit] =
    useState<CompareUnitCategory>(initialUnitCategory);
  const [selectedUnitCategory, setSelectedUnitCategory] =
    useState<CompareUnitCategory>(initialUnitCategory);
  const [prevInitialPayMode, setPrevInitialPayMode] =
    useState<ComparePaymentMode>(initialPaymentMode);
  const [selectedPaymentMode, setSelectedPaymentMode] =
    useState<ComparePaymentMode>(initialPaymentMode);
  const initialUnitsKey = JSON.stringify(initialUnitOverrides ?? {});
  const initialSchemesKey = JSON.stringify(initialSchemeOverrides ?? {});
  const [prevInitialUnitsKey, setPrevInitialUnitsKey] =
    useState<string>(initialUnitsKey);
  const [prevInitialSchemesKey, setPrevInitialSchemesKey] =
    useState<string>(initialSchemesKey);
  const [unitOverrides, setUnitOverrides] = useState<Record<string, string>>(
    () => ({ ...(initialUnitOverrides ?? {}) }),
  );
  const [schemeOverrides, setSchemeOverrides] = useState<Record<string, string>>(
    () => ({ ...(initialSchemeOverrides ?? {}) }),
  );

  if (prevInitialUnit !== initialUnitCategory) {
    setPrevInitialUnit(initialUnitCategory);
    setSelectedUnitCategory(initialUnitCategory);
  }
  if (prevInitialPayMode !== initialPaymentMode) {
    setPrevInitialPayMode(initialPaymentMode);
    setSelectedPaymentMode(initialPaymentMode);
  }
  if (prevInitialUnitsKey !== initialUnitsKey) {
    setPrevInitialUnitsKey(initialUnitsKey);
    setUnitOverrides({ ...(initialUnitOverrides ?? {}) });
  }
  if (prevInitialSchemesKey !== initialSchemesKey) {
    setPrevInitialSchemesKey(initialSchemesKey);
    setSchemeOverrides({ ...(initialSchemeOverrides ?? {}) });
  }

  useEffect(() => {
    if (!replaceTrayAll || items.length === 0) return;
    replaceTrayAll(
      items.map((item) =>
        toCompareProjectRef({
          id: item.id,
          slug: item.slug,
          name: item.name,
          location: item.location,
          priceRange: item.priceRange,
          thumbnailUrl: item.thumbnailUrl,
        }),
      ),
    );
  }, [items, replaceTrayAll]);

  const openGroups: Record<GroupKey, boolean> = {
    pricing: groupOverrides.pricing ?? true,
    legal: groupOverrides.legal ?? true,
    density: groupOverrides.density ?? isDesktop,
    advisor: groupOverrides.advisor ?? isDesktop,
  };
  const allGroupsOpen = Object.values(openGroups).every(Boolean);

  const toggleGroup = (key: GroupKey) => {
    setGroupOverrides((prev) => ({
      ...prev,
      [key]: !(
        prev[key] ?? (key === "pricing" || key === "legal" ? true : isDesktop)
      ),
    }));
  };

  const handleToggleAllGroups = () => {
    const nextSecondary = !allGroupsOpen;
    setGroupOverrides({
      pricing: true,
      legal: nextSecondary,
      density: nextSecondary,
      advisor: nextSecondary,
    });
  };

  const unitCategoryOptions = getAvailableCompareUnitCategories(items);
  const comparisonView = applyUnitCategoryToComparison(
    items,
    selectedUnitCategory,
  );
  const effectiveUnitCategory = comparisonView.effectiveUnitCategory;
  const activeUnitLabel = comparisonView.activeUnitLabel;
  const matchedProjectCount = comparisonView.matchedProjectCount;
  const activeItems = comparisonView.items;
  const activePaymentMode: ComparePaymentMode =
    effectiveUnitCategory === "all" ? "none" : selectedPaymentMode;
  const baseBenchmark =
    effectiveUnitCategory === "all" ? benchmark : comparisonView.benchmark;

  const cashflowBySlug: Record<string, ProjectComparisonCashflowResult> = {};
  if (activePaymentMode !== "none") {
    for (const item of activeItems) {
      const breakdown = item.activeUnitBreakdown;
      if (!breakdown) continue;
      cashflowBySlug[item.slug] = evaluateComparisonItemCashflow({
        policySource: item.cashflowPolicySource ?? null,
        selectableUnits: breakdown.selectableUnits ?? [],
        representativeUnitId: breakdown.representativeUnitId ?? null,
        fallbackTotalPriceMin: breakdown.totalPriceRange?.min ?? null,
        paymentMode: activePaymentMode,
        unitOverrideId: unitOverrides[item.slug] ?? null,
        schemeOverrideCode: schemeOverrides[item.slug] ?? null,
      });
    }
  }
  const cashflowWinners = computeCashflowWinners(
    activeItems.map((item) => ({
      slug: item.slug,
      cashflow: cashflowBySlug[item.slug],
    })),
    activePaymentMode,
  );

  let activeBenchmark: ProjectComparisonBenchmark = baseBenchmark;
  if (activePaymentMode !== "none") {
    const bySlug = new Map(activeItems.map((item) => [item.slug, item]));
    let cashflowHighlight: ProjectComparisonHighlightItem | null = null;
    if (
      activePaymentMode === "htls_loan" &&
      cashflowWinners.bestMonthlyPaymentSlug
    ) {
      const winner = bySlug.get(cashflowWinners.bestMonthlyPaymentSlug);
      const cf = winner ? cashflowBySlug[winner.slug] : undefined;
      if (winner && cf?.postGraceMonthlyPayment !== null && cf?.postGraceMonthlyPayment !== undefined) {
        cashflowHighlight = {
          key: "policy",
          label: "Trả góp nhẹ nhất",
          projectSlug: winner.slug,
          projectName: winner.name,
          metric: formatCashflowMonthlyMillions(cf.postGraceMonthlyPayment, true),
        };
      }
    } else if (cashflowWinners.bestEffectivePriceSlug) {
      const winner = bySlug.get(cashflowWinners.bestEffectivePriceSlug);
      const cf = winner ? cashflowBySlug[winner.slug] : undefined;
      if (winner && cf?.totalPayableWithKpbt !== null && cf?.totalPayableWithKpbt !== undefined) {
        cashflowHighlight = {
          key: "policy",
          label: "Thực trả thấp nhất",
          projectSlug: winner.slug,
          projectName: winner.name,
          metric: formatCashflowBillion(cf.totalPayableWithKpbt),
        };
      }
    } else if (
      activePaymentMode !== "early_payment" &&
      cashflowWinners.bestEquitySlug
    ) {
      const winner = bySlug.get(cashflowWinners.bestEquitySlug);
      const cf = winner ? cashflowBySlug[winner.slug] : undefined;
      if (winner && cf?.primaryEquityRequired !== null && cf?.primaryEquityRequired !== undefined) {
        cashflowHighlight = {
          key: "policy",
          label: "Vốn ký HĐMB thấp nhất",
          projectSlug: winner.slug,
          projectName: winner.name,
          metric: formatCashflowBillion(cf.primaryEquityRequired),
        };
      }
    }

    if (cashflowHighlight) {
      const otherHighlights = baseBenchmark.highlights.filter(
        (h) => h.key !== "policy",
      );
      activeBenchmark = {
        ...baseBenchmark,
        highlights: [...otherHighlights, cashflowHighlight].slice(0, 3),
      };
    }
  }

  const navigateWithSlugs = (nextSlugs: string[]) => {
    const nextUnits = sanitizeCompareOverridesForSlugs(
      unitOverrides,
      nextSlugs,
      isValidUnitOverrideId,
    );
    const nextSchemes = sanitizeCompareOverridesForSlugs(
      schemeOverrides,
      nextSlugs,
      isValidSchemeCode,
    );
    setUnitOverrides(nextUnits);
    setSchemeOverrides(nextSchemes);
    router.push(
      buildCompareProjectsHref(
        nextSlugs,
        selectedUnitCategory,
        selectedUnitCategory === "all" ? "none" : selectedPaymentMode,
        nextUnits,
        nextSchemes,
      ),
    );
  };

  const handleSelectUnitCategory = (nextUnit: CompareUnitCategory) => {
    const nextPay: ComparePaymentMode =
      nextUnit === "all" ? "none" : selectedPaymentMode;
    setSelectedUnitCategory(nextUnit);
    setSelectedPaymentMode(nextPay);
    setUnitOverrides({});
    setSchemeOverrides({});
    router.replace(
      buildCompareProjectsHref(
        items.map((item) => item.slug),
        nextUnit,
        nextPay,
      ),
      { scroll: false },
    );
  };

  const handleSelectPaymentMode = (nextMode: ComparePaymentMode) => {
    setSelectedPaymentMode(nextMode);
    setSchemeOverrides({});
    const nextUnits =
      nextMode === "none" ? {} : unitOverrides;
    if (nextMode === "none") {
      setUnitOverrides({});
    }
    router.replace(
      buildCompareProjectsHref(
        items.map((item) => item.slug),
        effectiveUnitCategory,
        nextMode,
        nextUnits,
        {},
      ),
      { scroll: false },
    );
  };

  const handleSelectUnitOverride = (slug: string, unitId: string) => {
    const nextUnits = { ...unitOverrides, [slug]: unitId };
    const nextSchemes = { ...schemeOverrides };
    delete nextSchemes[slug];
    setUnitOverrides(nextUnits);
    setSchemeOverrides(nextSchemes);
    router.replace(
      buildCompareProjectsHref(
        items.map((item) => item.slug),
        effectiveUnitCategory,
        activePaymentMode,
        nextUnits,
        nextSchemes,
      ),
      { scroll: false },
    );
  };

  const handleSelectSchemeOverride = (slug: string, schemeCode: string) => {
    const nextSchemes = { ...schemeOverrides, [slug]: schemeCode };
    setSchemeOverrides(nextSchemes);
    router.replace(
      buildCompareProjectsHref(
        items.map((item) => item.slug),
        effectiveUnitCategory,
        activePaymentMode,
        unitOverrides,
        nextSchemes,
      ),
      { scroll: false },
    );
  };

  const handleRemoveSlug = (slug: string) => {
    const nextSlugs = items
      .filter((item) => item.slug !== slug)
      .map((item) => item.slug);
    if (nextSlugs.length === 0) {
      tray?.clearAll();
    }
    navigateWithSlugs(nextSlugs);
  };

  const handleAddSlug = (slugToAdd: string) => {
    if (!slugToAdd) return;
    const current = items.map((item) => item.slug);
    if (current.includes(slugToAdd) || current.length >= MAX_COMPARE_PROJECTS) {
      return;
    }
    setPickerSlug("");
    navigateWithSlugs([...current, slugToAdd]);
  };

  const handleReplaceSlug = (oldSlug: string, newSlug: string) => {
    if (!newSlug || newSlug === oldSlug) return;
    const updated = items.map((item) =>
      item.slug === oldSlug ? newSlug : item.slug,
    );
    navigateWithSlugs(Array.from(new Set(updated)));
  };

  const remainingOptions = availableProjects.filter(
    (option) => !items.some((item) => item.slug === option.slug),
  );

  // Mobile 390px: pair 2 columns cleanly when comparing 3 projects
  const mobilePairOptions: Array<{ label: string; pair: [number, number] }> =
    items.length === 3 && items[0] && items[1] && items[2]
      ? [
          {
            label: `${shortProjectName(items[0].name)} vs ${shortProjectName(items[1].name)}`,
            pair: [0, 1],
          },
          {
            label: `${shortProjectName(items[0].name)} vs ${shortProjectName(items[2].name)}`,
            pair: [0, 2],
          },
          {
            label: `${shortProjectName(items[1].name)} vs ${shortProjectName(items[2].name)}`,
            pair: [1, 2],
          },
        ]
      : [];

  const isColumnHiddenOnMobile = (index: number) =>
    items.length === 3 &&
    index !== mobilePair[0] &&
    index !== mobilePair[1];

  const handleSelectHighlight = (highlight: ProjectComparisonHighlightItem) => {
    if (activeItems.length === 3) {
      const winnerIndex = activeItems.findIndex(
        (item) => item.slug === highlight.projectSlug,
      );
      if (winnerIndex !== -1 && isColumnHiddenOnMobile(winnerIndex)) {
        setMobilePair([winnerIndex, winnerIndex === 0 ? 1 : 0]);
      }
    }
    const targetGroup: GroupKey =
      highlight.key === "legal" ? "legal" : "pricing";
    setGroupOverrides((prev) => ({
      ...prev,
      [targetGroup]: true,
    }));
    const targetId =
      targetGroup === "legal" ? "compare-legal" : "compare-pricing";
    if (typeof document !== "undefined") {
      document
        .getElementById(targetId)
        ?.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  const activePayLabel =
    activePaymentMode !== "none"
      ? COMPARE_PAYMENT_MODE_LABELS[activePaymentMode]
      : null;
  const comparePath = buildCompareProjectsHref(
    activeItems.map((item) => item.slug),
    effectiveUnitCategory,
    activePaymentMode,
    unitOverrides,
    schemeOverrides,
  );
  const suggestedPairs = buildSuggestedComparisonPairs(availableProjects, 3);
  const shareTitle = `So sánh dự án: ${activeItems.map((item) => item.name).join(" vs ")}${activeUnitLabel ? ` (${activeUnitLabel}${activePayLabel ? ` · ${activePayLabel}` : ""})` : ""}`;
  const shareConfig = {
    label: "Chia sẻ",
    title: shareTitle,
    path: comparePath,
    buildSummaryText: (absoluteUrl: string) =>
      `[Hồ Sơ Chung Cư] ${shareTitle}\n${absoluteUrl}`,
    copyLinkToast: "Đã sao chép liên kết so sánh dự án.",
    copySummaryToast: "Đã sao chép tóm tắt so sánh kèm liên kết.",
  };

  const selectedUnitsSummary =
    activePaymentMode !== "none"
      ? activeItems
          .map((item) => {
            const unitLabel = cashflowBySlug[item.slug]?.unit?.label;
            return unitLabel ? `${item.name}: ${unitLabel}` : "";
          })
          .filter(Boolean)
          .join(" | ")
      : "";
  const selectedSchemesSummary =
    activePaymentMode !== "none"
      ? activeItems
          .map((item) => {
            const cf = cashflowBySlug[item.slug];
            return cf?.schemeName ? `${item.name}: ${cf.schemeName}` : "";
          })
          .filter(Boolean)
          .join(" | ")
      : "";
  const estimatedPrimaryEquitySummary =
    activePaymentMode !== "none"
      ? activeItems
          .map((item) => {
            const eq = cashflowBySlug[item.slug]?.primaryEquityRequired;
            return eq !== null && eq !== undefined
              ? `${item.name}: ${formatCashflowBillion(eq)}`
              : "";
          })
          .filter(Boolean)
          .join(" | ")
      : "";
  const estimatedMonthlyPaymentSummary =
    activePaymentMode === "htls_loan"
      ? activeItems
          .map((item) => {
            const mp = cashflowBySlug[item.slug]?.postGraceMonthlyPayment;
            return mp !== null && mp !== undefined
              ? `${item.name}: ${formatCashflowMonthlyMillions(mp, true)}`
              : "";
          })
          .filter(Boolean)
          .join(" | ")
      : "";

  const interestData: Record<string, LeadInterestPrimitive> = {
    kind: "project_comparison_scenario",
    comparedSlugs: activeItems.map((item) => item.slug).join(","),
    comparedProjects: activeItems.map((item) => item.name).join(" vs "),
    projectCount: activeItems.length,
    unitCategory: effectiveUnitCategory,
    paymentMode: activePaymentMode,
    ...(selectedUnitsSummary ? { selectedUnits: selectedUnitsSummary } : {}),
    ...(selectedSchemesSummary ? { selectedSchemes: selectedSchemesSummary } : {}),
    ...(estimatedPrimaryEquitySummary
      ? { estimatedPrimaryEquity: estimatedPrimaryEquitySummary }
      : {}),
    ...(estimatedMonthlyPaymentSummary
      ? { estimatedMonthlyPayment: estimatedMonthlyPaymentSummary }
      : {}),
    averagePricePerSqm:
      activeBenchmark.averagePricePerSqm &&
      activeBenchmark.itemsWithPriceCount >= 2
        ? Math.round(activeBenchmark.averagePricePerSqm)
        : null,
  };

  const scenarioSummary = `Đối chiếu ${activeItems.length} dự án${activeUnitLabel ? ` (phân khúc ${activeUnitLabel}${activePayLabel ? ` · ${activePayLabel}` : ""})` : ""}: ${activeItems.map((item) => item.name).join(" · ")}${selectedSchemesSummary ? ` · Gói: ${selectedSchemesSummary}` : ""}${estimatedPrimaryEquitySummary ? ` · Vốn: ${estimatedPrimaryEquitySummary}` : ""}${estimatedMonthlyPaymentSummary ? ` · Trả góp: ${estimatedMonthlyPaymentSummary}` : ""}${activeBenchmark.averagePricePerSqm && activeBenchmark.itemsWithPriceCount >= 2 ? ` · Đơn giá tham chiếu TB ${formatMillionPerSqm(activeBenchmark.averagePricePerSqm)}` : ""}`;

  return (
    <main className="min-h-screen overflow-x-clip bg-tlc-canvas py-10 text-tlc-ink sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-tlc-muted">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="hover:text-tlc-bronze">
                Trang chủ
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/projects" className="hover:text-tlc-bronze">
                Dự án
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="font-medium text-tlc-ink">
              So sánh dự án
            </li>
          </ol>
        </nav>

        <header className="border-b border-tlc-border pb-6">
          <SectionHeading
            as="h1"
            subtitle={`Ma trận đối chiếu song song · Tối đa ${MAX_COMPARE_PROJECTS} dự án`}
            title="So sánh Dự án & Định vị Giá"
            badge={
              showMockData ? (
                <MockDataBadge />
              ) : null
            }
            description="Đặt lên cùng một bàn cân về khoảng giá thực tế, 6 mốc pháp lý gốc, mật độ thang máy và cảnh báo điểm trừ của từng dự án."
            descriptionClassName="hidden sm:block"
            actionsLayout="stack"
            className="mb-0 sm:mb-0"
            actions={
              <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:flex-nowrap">
                <Link
                  href="/projects"
                  className="inline-flex h-10 w-fit items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-elevated px-3.5 text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Danh mục
                </Link>
                {items.length >= 2 && (
                  <ShareButton
                    {...shareConfig}
                    variant="outline"
                    size="md"
                  />
                )}
              </div>
            }
          />
        </header>

        <ComparisonSelectorBar
          items={items}
          remainingOptions={remainingOptions}
          suggestedPairs={suggestedPairs}
          pickerSlug={pickerSlug}
          onPickerSlugChange={setPickerSlug}
          onAddSlug={handleAddSlug}
          onRemoveSlug={handleRemoveSlug}
          onSelectSlugs={navigateWithSlugs}
        />

        {items.length >= 2 && (
          <div className="mt-8 space-y-6">
            <ComparisonUnitFilterBar
              options={unitCategoryOptions}
              value={effectiveUnitCategory}
              totalProjectCount={items.length}
              onChange={handleSelectUnitCategory}
            />

            {effectiveUnitCategory !== "all" && (
              <ComparisonPaymentModeBar
                value={activePaymentMode}
                onChange={handleSelectPaymentMode}
              />
            )}

            <ComparisonHighlightsStrip
              highlights={activeBenchmark.highlights}
              onSelectHighlight={handleSelectHighlight}
            />

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[4px] border border-tlc-border bg-tlc-surface p-4">
              <div className="flex min-w-0 w-full flex-wrap items-center gap-3 md:w-auto">
                <label className="inline-flex cursor-pointer select-none items-center gap-2.5">
                  <input
                    type="checkbox"
                    checked={onlyDifferences}
                    onChange={(event) =>
                      setOnlyDifferences(event.target.checked)
                    }
                    className="size-4 accent-tlc-pine"
                  />
                  <span className="text-xs font-semibold text-tlc-ink">
                    Chỉ hiện tiêu chí có điểm khác biệt
                  </span>
                </label>

                <button
                  type="button"
                  onClick={handleToggleAllGroups}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-elevated px-3 text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                >
                  {allGroupsOpen ? (
                    <>
                      <ChevronUp
                        className="h-3.5 w-3.5 text-tlc-pine"
                        aria-hidden="true"
                      />
                      <span>Thu gọn</span>
                    </>
                  ) : (
                    <>
                      <ChevronDown
                        className="h-3.5 w-3.5 text-tlc-pine"
                        aria-hidden="true"
                      />
                      <span>Mở tất cả</span>
                    </>
                  )}
                </button>

                {mobilePairOptions.length > 0 && (
                  <div className="flex min-w-0 w-full flex-col gap-1.5 md:hidden">
                    <span className="text-[11px] font-semibold text-tlc-muted">
                      Cặp so sánh trên mobile:
                    </span>
                    <ScrollRail
                      wrapFrom="md"
                      fadeBgClassName="from-tlc-surface"
                      role="group"
                      aria-label="Chọn cặp dự án so sánh trên mobile"
                    >
                      {mobilePairOptions.map((option) => {
                        const active =
                          mobilePair[0] === option.pair[0] &&
                          mobilePair[1] === option.pair[1];
                        return (
                          <button
                            key={option.label}
                            type="button"
                            onClick={() => setMobilePair(option.pair)}
                            aria-pressed={active}
                            className={cn(
                              "cursor-pointer whitespace-nowrap rounded-[4px] border px-2.5 py-1 text-[11px] font-medium transition-colors",
                              active
                                ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                                : "border-tlc-border bg-tlc-canvas text-tlc-body",
                            )}
                          >
                            {option.label}
                          </button>
                        );
                      })}
                    </ScrollRail>
                  </div>
                )}
              </div>

              {effectiveUnitCategory !== "all" && matchedProjectCount < 2 ? (
                <p className="min-w-0 text-xs text-tlc-muted">
                  Chỉ{" "}
                  <span className="metric-value font-semibold text-tlc-ink">
                    {matchedProjectCount}/{items.length}
                  </span>{" "}
                  dự án có loại căn {activeUnitLabel}
                </p>
              ) : (
                activeBenchmark.averagePricePerSqm !== null &&
                (effectiveUnitCategory === "all" ||
                  activeBenchmark.itemsWithPriceCount >= 2) && (
                  <p className="min-w-0 text-xs text-tlc-muted">
                    Đơn giá tham chiếu TB
                    {activeUnitLabel ? ` (${activeUnitLabel})` : " nhóm"}:{" "}
                    <strong className="metric-value font-mono text-tlc-ink">
                      {formatVND(activeBenchmark.averagePricePerSqm)}/m²
                    </strong>{" "}
                    <span className="metric-value">
                      ({activeBenchmark.itemsWithPriceCount}/{items.length} dự
                      án có dữ liệu)
                    </span>
                  </p>
                )
              )}
            </div>

            <ComparisonTableGroups
              items={activeItems}
              benchmark={activeBenchmark}
              availableProjects={availableProjects}
              openGroups={openGroups}
              onlyDifferences={onlyDifferences}
              activeUnitCategory={effectiveUnitCategory}
              activeUnitLabel={activeUnitLabel}
              paymentMode={activePaymentMode}
              cashflowBySlug={cashflowBySlug}
              cashflowWinners={cashflowWinners}
              isColumnHiddenOnMobile={isColumnHiddenOnMobile}
              onToggleGroup={toggleGroup}
              onReplaceSlug={handleReplaceSlug}
              onSelectUnit={handleSelectUnitOverride}
              onSelectScheme={handleSelectSchemeOverride}
            />

            <div className="rounded-[4px] border border-tlc-border bg-tlc-surface px-4 pb-4">
              <ExportShareBar
                heading="Lưu & chia sẻ bảng đối chiếu"
                bordered
                size="md"
                pdfAction={
                  <ComparisonPdfButton
                    items={activeItems}
                    benchmark={activeBenchmark}
                    unitCategory={effectiveUnitCategory}
                    unitCategoryLabel={activeUnitLabel}
                    paymentMode={activePaymentMode}
                    cashflowBySlug={cashflowBySlug}
                    cashflowWinners={cashflowWinners}
                  />
                }
                image={{
                  label: "Lưu ảnh",
                  fileName: buildExportFileName(
                    "comparison",
                    `${activeItems.map((item) => item.slug).join("-vs-")}${effectiveUnitCategory !== "all" ? `-${effectiveUnitCategory}` : ""}${activePaymentMode !== "none" ? `-${activePaymentMode}` : ""}`,
                    "png",
                  ),
                  buildPayload: (): CompareSummaryCardPayload => ({
                    kind: "compare",
                    title: `So sánh ${activeItems.map((item) => item.name).join(" vs. ")}${activeUnitLabel ? ` · ${activeUnitLabel}` : ""}${activePayLabel ? ` · ${activePayLabel}` : ""}`,
                    subtitle: activeUnitLabel
                      ? activePayLabel
                        ? `Đối chiếu ${activeUnitLabel} (${activePayLabel}): giá thực trả, vốn cần chuẩn bị, pháp lý gốc và điểm lưu ý`
                        : `Đối chiếu phân khúc ${activeUnitLabel}: tổng tiền dự kiến, pháp lý gốc và điểm cần lưu ý`
                      : "Đối chiếu nhanh giá thực tế, hồ sơ pháp lý gốc và điểm cần lưu ý của từng dự án",
                    badge: activeUnitLabel
                      ? activePayLabel
                        ? `${activeItems.length} dự án · ${activePayLabel}`
                        : `So sánh ${activeItems.length} dự án · ${activeUnitLabel}`
                      : `So sánh ${activeItems.length} dự án`,
                    projects: activeItems.slice(0, 3).map((item) => {
                      const cashflowLabel = buildCompareSummaryCashflowLine(
                        cashflowBySlug[item.slug],
                        activePaymentMode,
                      );
                      return {
                        name: item.name,
                        priceLabel: activeUnitLabel
                          ? item.activeUnitBreakdown?.totalPriceLabel ||
                            (item.referencePricePerSqm
                              ? `~${formatMillionPerSqm(item.referencePricePerSqm)}`
                              : `Không có ${activeUnitLabel}`)
                          : item.priceRange?.trim() ||
                            (item.referencePricePerSqm
                              ? `~${formatMillionPerSqm(item.referencePricePerSqm)}`
                              : "Đang cập nhật"),
                        legalLabel:
                          item.legalVerifiedCount !== null &&
                          item.legalApplicableCount !== null
                            ? `${item.legalVerifiedCount}/${item.legalApplicableCount} mốc pháp lý đã xác minh`
                            : item.legalStatus?.trim() || "Chưa cập nhật hồ sơ",
                        ...(cashflowLabel ? { cashflowLabel } : {}),
                        cautionLabel:
                          item.cons[0] ||
                          item.notSuitableFor[0] ||
                          "Cần đối chiếu hồ sơ pháp lý gốc và bảng phí vận hành thực tế trước khi đặt cọc.",
                      };
                    }),
                    warning:
                      "Mức giá và trạng thái pháp lý có thể thay đổi theo từng đợt mở bán. Hãy kiểm tra văn bản gốc và dòng tiền trước khi xuống tiền.",
                  }),
                }}
                share={shareConfig}
              />
            </div>

            <CtaPanel
              headingAs="h2"
              align="auto"
              tone="surface"
              title="Cần cố vấn đối chiếu chuyên sâu theo khẩu vị vốn của anh/chị?"
              description={
                <span className="hidden sm:inline">
                  Gửi trực tiếp danh sách {activeItems.length} dự án
                  {activeUnitLabel ? ` (phân khúc ${activeUnitLabel})` : ""} đang
                  đặt lên bàn cân để nhận bảng tính dòng tiền và lưu ý pháp lý
                  riêng.
                </span>
              }
              actions={
                <PrivateContactFormClient
                  mockConfig={leadMockConfig}
                  sourcePath="/projects/compare"
                  interestData={interestData}
                  scenarioSummary={scenarioSummary}
                  defaultMessage={`Tôi muốn cố vấn phân tích chọn 1 trong ${activeItems.length} dự án${activeUnitLabel ? ` (phân khúc ${activeUnitLabel})` : ""}: ${activeItems.map((item) => item.name).join(", ")}.`}
                  triggerLabel={`Nhờ cố vấn chọn 1 trong ${activeItems.length} dự án`}
                  triggerVariant="primary"
                  triggerClassName="w-full"
                />
              }
            />
          </div>
        )}
      </div>
    </main>
  );
}
