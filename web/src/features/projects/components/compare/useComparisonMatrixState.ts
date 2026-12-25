"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState, useSyncExternalStore } from "react";

import {
  applyUnitCategoryToComparison,
  buildCompareProjectsHref,
  getAvailableCompareUnitCategories,
  MAX_COMPARE_PROJECTS,
  type CompareUnitCategory,
  type ProjectComparisonBenchmark,
  type ProjectComparisonHighlightItem,
  type ProjectComparisonItem,
} from "@/features/projects/compare";
import {
  COMPARE_PAYMENT_MODE_LABELS,
  computeCashflowWinners,
  evaluateComparisonItemCashflow,
  isValidSchemeCode,
  isValidUnitOverrideId,
  sanitizeCompareOverridesForSlugs,
  type ActiveComparePaymentMode,
  type CompareBudgetAssessment,
  type ComparePaymentMode,
  type ProjectComparisonCashflowResult,
} from "@/features/projects/compare-cashflow";
import {
  evaluateProjectCrossPaymentAdvice,
  toCompareBudgetAssessment,
  type CompareProjectCrossPaymentAdvice,
} from "@/features/projects/compare-advisor";
import {
  evaluateCompareBudgetFit,
  matchComparableUnitsByArea,
} from "@/features/projects/compare-decision";
import {
  toCompareProjectRef,
  useOptionalCompareTray,
} from "@/features/projects/components/CompareTrayContext";
import { buildActiveBenchmarkWithCashflow } from "@/features/projects/components/compare/comparison-export-builders";
import {
  shortProjectName,
  type AvailableCompareOption,
  type GroupKey,
} from "@/features/projects/components/compare/ComparisonTablePrimitives";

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

function appendBudgetParams(
  href: string,
  equityBudget: number | null,
  monthlyBudget: number | null,
): string {
  const extras: string[] = [];
  if (
    typeof equityBudget === "number" &&
    Number.isFinite(equityBudget) &&
    equityBudget > 0
  ) {
    extras.push(`budgetEq=${Math.round(equityBudget)}`);
  }
  if (
    typeof monthlyBudget === "number" &&
    Number.isFinite(monthlyBudget) &&
    monthlyBudget > 0
  ) {
    extras.push(`budgetPay=${Math.round(monthlyBudget)}`);
  }
  if (extras.length === 0) return href;
  return `${href}${href.includes("?") ? "&" : "?"}${extras.join("&")}`;
}

interface UseComparisonMatrixStateInput {
  items: readonly ProjectComparisonItem[];
  benchmark: ProjectComparisonBenchmark;
  availableProjects: readonly AvailableCompareOption[];
  initialUnitCategory: CompareUnitCategory;
  initialPaymentMode: ComparePaymentMode;
  initialUnitOverrides?: Readonly<Record<string, string>>;
  initialSchemeOverrides?: Readonly<Record<string, string>>;
  initialBudgetEquity?: number | null;
  initialBudgetMonthly?: number | null;
}

/** Manages comparison matrix filters, overrides, URL navigation, tray sync, and cashflow calculations. */
export function useComparisonMatrixState({
  items,
  benchmark,
  availableProjects,
  initialUnitCategory,
  initialPaymentMode,
  initialUnitOverrides,
  initialSchemeOverrides,
  initialBudgetEquity = null,
  initialBudgetMonthly = null,
}: UseComparisonMatrixStateInput) {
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
  const [prevInitialBudgetEquity, setPrevInitialBudgetEquity] = useState<
    number | null
  >(initialBudgetEquity);
  const [buyerEquityBudget, setBuyerEquityBudget] = useState<number | null>(
    initialBudgetEquity,
  );
  const [prevInitialBudgetMonthly, setPrevInitialBudgetMonthly] = useState<
    number | null
  >(initialBudgetMonthly);
  const [buyerMonthlyBudget, setBuyerMonthlyBudget] = useState<number | null>(
    initialBudgetMonthly,
  );

  // Render-time prop sync when URL-derived initial state changes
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
  if (prevInitialBudgetEquity !== initialBudgetEquity) {
    setPrevInitialBudgetEquity(initialBudgetEquity);
    setBuyerEquityBudget(initialBudgetEquity);
  }
  if (prevInitialBudgetMonthly !== initialBudgetMonthly) {
    setPrevInitialBudgetMonthly(initialBudgetMonthly);
    setBuyerMonthlyBudget(initialBudgetMonthly);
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

  const hasActiveBudget =
    (buyerEquityBudget !== null && buyerEquityBudget > 0) ||
    (buyerMonthlyBudget !== null && buyerMonthlyBudget > 0);

  const cashflowBySlug: Record<string, ProjectComparisonCashflowResult> = {};
  const budgetAssessments: Record<string, CompareBudgetAssessment> = {};
  const crossPaymentAdviceBySlug: Record<
    string,
    CompareProjectCrossPaymentAdvice
  > = {};
  const activeSchemeBySlug: Record<string, string | null> = {};

  if (activePaymentMode !== "none") {
    const autoMatchedUnits =
      effectiveUnitCategory !== "all"
        ? matchComparableUnitsByArea(activeItems)
        : {};
    for (const item of activeItems) {
      const breakdown = item.activeUnitBreakdown;
      if (!breakdown) continue;
      const effectiveUnitId =
        unitOverrides[item.slug] ?? autoMatchedUnits[item.slug] ?? null;
      const evaluated = evaluateComparisonItemCashflow({
        policySource: item.cashflowPolicySource ?? null,
        selectableUnits: breakdown.selectableUnits ?? [],
        representativeUnitId: breakdown.representativeUnitId ?? null,
        fallbackTotalPriceMin: breakdown.totalPriceRange?.min ?? null,
        paymentMode: activePaymentMode,
        unitOverrideId: effectiveUnitId,
        schemeOverrideCode: schemeOverrides[item.slug] ?? null,
      });
      activeSchemeBySlug[item.slug] = evaluated.schemeCode;

      if (hasActiveBudget) {
        const advice = evaluateProjectCrossPaymentAdvice({
          item,
          activeUnitCategory: effectiveUnitCategory,
          currentPaymentMode: activePaymentMode,
          currentUnitId: effectiveUnitId,
          currentSchemeCode: evaluated.schemeCode,
          budget: {
            maxEquityUntilContract: buyerEquityBudget,
            maxMonthlyPayment: buyerMonthlyBudget,
          },
        });
        crossPaymentAdviceBySlug[item.slug] = advice;

        const budgetAssessment = toCompareBudgetAssessment(
          advice.currentModeCandidate,
          activePaymentMode,
        );
        budgetAssessments[item.slug] = budgetAssessment;

        const isDifferentFromCurrent =
          advice.recommendedMode !== null &&
          advice.recommendedMode !== activePaymentMode &&
          (advice.tier === "safe_fit" || advice.tier === "tight_fit");

        cashflowBySlug[item.slug] = {
          ...evaluated,
          budgetAssessment,
          ...(advice.recommendedMode
            ? {
                crossPaymentRecommendation: {
                  recommendedMode: advice.recommendedMode,
                  recommendedSchemeCode: advice.recommendedSchemeCode,
                  recommendedModeLabel:
                    COMPARE_PAYMENT_MODE_LABELS[advice.recommendedMode],
                  tierLabel: advice.tierLabel,
                  isDifferentFromCurrent,
                },
              }
            : {}),
        };
      } else {
        const budgetAssessment = evaluateCompareBudgetFit(
          evaluated,
          {
            maxEquityUntilContract: buyerEquityBudget,
            maxMonthlyPayment: buyerMonthlyBudget,
          },
          activePaymentMode,
        );
        budgetAssessments[item.slug] = budgetAssessment;
        cashflowBySlug[item.slug] = {
          ...evaluated,
          budgetAssessment,
        };
      }
    }
  }
  const cashflowWinners = computeCashflowWinners(
    activeItems.map((item) => ({
      slug: item.slug,
      cashflow: cashflowBySlug[item.slug],
    })),
    activePaymentMode,
  );

  const activeBenchmark = buildActiveBenchmarkWithCashflow({
    baseBenchmark,
    activeItems,
    activePaymentMode,
    cashflowBySlug,
    cashflowWinners,
  });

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
      appendBudgetParams(
        buildCompareProjectsHref(
          nextSlugs,
          selectedUnitCategory,
          selectedUnitCategory === "all" ? "none" : selectedPaymentMode,
          nextUnits,
          nextSchemes,
        ),
        buyerEquityBudget,
        buyerMonthlyBudget,
      ),
    );
  };

  const handleSelectUnitCategory = (nextUnit: CompareUnitCategory) => {
    let nextPay: ComparePaymentMode =
      nextUnit === "all" ? "none" : selectedPaymentMode;
    if (nextUnit !== "all" && nextPay === "none" && hasActiveBudget) {
      nextPay =
        buyerMonthlyBudget !== null && buyerMonthlyBudget > 0
          ? "htls_loan"
          : "installment";
    }
    setSelectedUnitCategory(nextUnit);
    setSelectedPaymentMode(nextPay);
    setUnitOverrides({});
    setSchemeOverrides({});
    router.replace(
      appendBudgetParams(
        buildCompareProjectsHref(
          items.map((item) => item.slug),
          nextUnit,
          nextPay,
        ),
        buyerEquityBudget,
        buyerMonthlyBudget,
      ),
      { scroll: false },
    );
  };

  const handleApplyRecommendedOption = (
    slug: string,
    mode: ActiveComparePaymentMode,
    schemeCode: string | null,
    unitId?: string,
  ) => {
    const nextUnits =
      unitId && isValidUnitOverrideId(unitId)
        ? { ...unitOverrides, [slug]: unitId }
        : unitOverrides;
    const isSwitchingMode = mode !== activePaymentMode;
    const nextSchemes: Record<string, string> = isSwitchingMode
      ? schemeCode && isValidSchemeCode(schemeCode)
        ? { [slug]: schemeCode }
        : {}
      : schemeCode && isValidSchemeCode(schemeCode)
        ? { ...schemeOverrides, [slug]: schemeCode }
        : { ...schemeOverrides };

    setSelectedPaymentMode(mode);
    setUnitOverrides(nextUnits);
    setSchemeOverrides(nextSchemes);
    router.replace(
      appendBudgetParams(
        buildCompareProjectsHref(
          items.map((item) => item.slug),
          effectiveUnitCategory,
          mode,
          nextUnits,
          nextSchemes,
        ),
        buyerEquityBudget,
        buyerMonthlyBudget,
      ),
      { scroll: false },
    );
  };

  const handleSelectPaymentMode = (nextMode: ComparePaymentMode) => {
    setSelectedPaymentMode(nextMode);
    setSchemeOverrides({});
    const nextUnits = nextMode === "none" ? {} : unitOverrides;
    if (nextMode === "none") {
      setUnitOverrides({});
    }
    router.replace(
      appendBudgetParams(
        buildCompareProjectsHref(
          items.map((item) => item.slug),
          effectiveUnitCategory,
          nextMode,
          nextUnits,
          {},
        ),
        buyerEquityBudget,
        buyerMonthlyBudget,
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
      appendBudgetParams(
        buildCompareProjectsHref(
          items.map((item) => item.slug),
          effectiveUnitCategory,
          activePaymentMode,
          nextUnits,
          nextSchemes,
        ),
        buyerEquityBudget,
        buyerMonthlyBudget,
      ),
      { scroll: false },
    );
  };

  const handleSelectSchemeOverride = (slug: string, schemeCode: string) => {
    const nextSchemes = { ...schemeOverrides, [slug]: schemeCode };
    setSchemeOverrides(nextSchemes);
    router.replace(
      appendBudgetParams(
        buildCompareProjectsHref(
          items.map((item) => item.slug),
          effectiveUnitCategory,
          activePaymentMode,
          unitOverrides,
          nextSchemes,
        ),
        buyerEquityBudget,
        buyerMonthlyBudget,
      ),
      { scroll: false },
    );
  };

  const handleBudgetChange = (
    nextEquity: number | null,
    nextMonthly: number | null,
  ) => {
    setBuyerEquityBudget(nextEquity);
    setBuyerMonthlyBudget(nextMonthly);
    router.replace(
      appendBudgetParams(
        buildCompareProjectsHref(
          items.map((item) => item.slug),
          effectiveUnitCategory,
          activePaymentMode,
          unitOverrides,
          schemeOverrides,
        ),
        nextEquity,
        nextMonthly,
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
    items.length === 3 && index !== mobilePair[0] && index !== mobilePair[1];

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

  return {
    pickerSlug,
    setPickerSlug,
    onlyDifferences,
    setOnlyDifferences,
    mobilePair,
    setMobilePair,
    openGroups,
    allGroupsOpen,
    toggleGroup,
    handleToggleAllGroups,
    unitCategoryOptions,
    effectiveUnitCategory,
    activeUnitLabel,
    matchedProjectCount,
    activeItems,
    activePaymentMode,
    unitOverrides,
    schemeOverrides,
    buyerEquityBudget,
    buyerMonthlyBudget,
    hasActiveBudget,
    budgetAssessments,
    crossPaymentAdviceBySlug,
    activeSchemeBySlug,
    cashflowBySlug,
    cashflowWinners,
    activeBenchmark,
    remainingOptions,
    mobilePairOptions,
    isColumnHiddenOnMobile,
    navigateWithSlugs,
    handleSelectUnitCategory,
    handleSelectPaymentMode,
    handleSelectUnitOverride,
    handleSelectSchemeOverride,
    handleBudgetChange,
    handleApplyRecommendedOption,
    handleRemoveSlug,
    handleAddSlug,
    handleReplaceSlug,
    handleSelectHighlight,
  };
}
