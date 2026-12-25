"use client";

import Link from "next/link";
import { ArrowLeft, ChevronDown, ChevronUp } from "lucide-react";

import { ExportShareBar } from "@/components/ui/export-share-bar";
import { CtaPanel } from "@/components/ui/layout-compositions";
import { ScrollRail } from "@/components/ui/layout-primitives";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { SectionHeading } from "@/components/ui/section-heading";
import { ShareButton } from "@/components/ui/share-button";
import { formatVND } from "@/features/investment/calculator";
import { PrivateContactFormClient } from "@/features/leads/components/PrivateContactFormClient";
import {
  buildSuggestedComparisonPairs,
  MAX_COMPARE_PROJECTS,
  type CompareUnitCategory,
  type ProjectComparisonBenchmark,
  type ProjectComparisonItem,
} from "@/features/projects/compare";
import {
  formatCashflowBillion,
  formatCashflowMonthlyMillions,
  type ComparePaymentMode,
} from "@/features/projects/compare-cashflow";
import { ComparisonPdfButton } from "@/features/projects/components/ComparisonPdfButton";
import {
  buildCompareSummaryCardPayload,
  buildComparisonLeadContext,
  buildComparisonShareConfig,
} from "@/features/projects/components/compare/comparison-export-builders";
import { ComparisonAdvisorStrip } from "@/features/projects/components/compare/ComparisonAdvisorStrip";
import { ComparisonBudgetBar } from "@/features/projects/components/compare/ComparisonBudgetBar";
import { ComparisonHighlightsStrip } from "@/features/projects/components/compare/ComparisonHighlightsStrip";
import { ComparisonPaymentModeBar } from "@/features/projects/components/compare/ComparisonPaymentModeBar";
import { ComparisonSelectorBar } from "@/features/projects/components/compare/ComparisonSelectorBar";
import { ComparisonTableGroups } from "@/features/projects/components/compare/ComparisonTableGroups";
import type { AvailableCompareOption } from "@/features/projects/components/compare/ComparisonTablePrimitives";
import { ComparisonUnitFilterBar } from "@/features/projects/components/compare/ComparisonUnitFilterBar";
import { useComparisonMatrixState } from "@/features/projects/components/compare/useComparisonMatrixState";
import { CATALOG_DISPLAY_LIMITS } from "@/features/projects/display-limits";
import { buildExportFileName } from "@/lib/export/brand-contract";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";
import { cn } from "@/lib/utils";

interface ProjectComparisonMatrixProps {
  items: readonly ProjectComparisonItem[];
  benchmark: ProjectComparisonBenchmark;
  availableProjects: readonly AvailableCompareOption[];
  initialUnitCategory?: CompareUnitCategory;
  initialPaymentMode?: ComparePaymentMode;
  initialUnitOverrides?: Readonly<Record<string, string>>;
  initialSchemeOverrides?: Readonly<Record<string, string>>;
  initialBudgetEquity?: number | null;
  initialBudgetMonthly?: number | null;
  showMockData?: boolean;
  leadMockConfig: LeadMockUiConfig;
}

export function ProjectComparisonMatrix({
  items,
  benchmark,
  availableProjects,
  initialUnitCategory = "all",
  initialPaymentMode = "none",
  initialUnitOverrides,
  initialSchemeOverrides,
  initialBudgetEquity = null,
  initialBudgetMonthly = null,
  showMockData = false,
  leadMockConfig,
}: ProjectComparisonMatrixProps) {
  const state = useComparisonMatrixState({
    items,
    benchmark,
    availableProjects,
    initialUnitCategory,
    initialPaymentMode,
    initialUnitOverrides,
    initialSchemeOverrides,
    initialBudgetEquity,
    initialBudgetMonthly,
  });

  const {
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
  } = state;

  const suggestedPairs = buildSuggestedComparisonPairs(
    availableProjects,
    CATALOG_DISPLAY_LIMITS.compareSuggestedPairs,
  );
  const { activePayLabel, shareConfig } = buildComparisonShareConfig({
    activeItems,
    effectiveUnitCategory,
    activeUnitLabel,
    activePaymentMode,
    unitOverrides,
    schemeOverrides,
  });
  const { interestData, scenarioSummary } = buildComparisonLeadContext({
    activeItems,
    activeBenchmark,
    effectiveUnitCategory,
    activeUnitLabel,
    activePaymentMode,
    activePayLabel,
    cashflowBySlug,
  });

  const budgetContextParts: string[] = [];
  if (buyerEquityBudget !== null && buyerEquityBudget > 0) {
    budgetContextParts.push(formatCashflowBillion(buyerEquityBudget));
  }
  if (buyerMonthlyBudget !== null && buyerMonthlyBudget > 0) {
    budgetContextParts.push(
      formatCashflowMonthlyMillions(buyerMonthlyBudget, true).replace(/^~/, ""),
    );
  }
  const budgetContextHint =
    items.length < 2
      ? "Chọn 2 dự án để chấm vừa túi tiền"
      : effectiveUnitCategory === "all"
        ? "Chọn loại căn để bật gợi ý phương án"
        : "Chọn phương án thanh toán để xem gợi ý";
  const showBudgetContextBanner =
    hasActiveBudget &&
    (items.length < 2 ||
      effectiveUnitCategory === "all" ||
      activePaymentMode === "none");
  const budgetContextBanner = showBudgetContextBanner ? (
    <div
      role="status"
      className={cn(
        "flex items-center justify-between gap-2",
        items.length >= 2
          ? "px-3.5 py-2 sm:px-4"
          : "rounded-[4px] border border-tlc-border bg-tlc-surface px-4 py-2.5",
      )}
    >
      <p className="tabular-nums min-w-0 flex-1 text-xs text-tlc-ink">
        <span className="font-semibold">
          Ngân sách: {budgetContextParts.join(" · ")}
        </span>
        <span className="text-tlc-muted"> — {budgetContextHint}</span>
      </p>
      <button
        type="button"
        onClick={() => handleBudgetChange(null, null)}
        className="inline-flex h-7 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-elevated px-2.5 text-[11px] font-medium text-tlc-muted transition-colors hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-canvas"
      >
        Xóa mức
      </button>
    </div>
  ) : null;

  return (
    <main className="min-h-screen overflow-x-clip bg-tlc-canvas py-6 text-tlc-ink sm:py-8">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-3 text-xs text-tlc-muted">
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

        <header className="border-b border-tlc-border pb-4">
          <SectionHeading
            as="h1"
            subtitle={`Ma trận đối chiếu song song · Tối đa ${MAX_COMPARE_PROJECTS} dự án`}
            title="So sánh Dự án & Định vị Giá"
            badge={showMockData ? <MockDataBadge /> : null}
            description={
              items.length < 2
                ? "Đặt lên cùng một bàn cân về khoảng giá thực tế, 6 mốc pháp lý gốc, mật độ thang máy và cảnh báo điểm trừ của từng dự án."
                : undefined
            }
            descriptionClassName="hidden sm:block"
            actionsLayout="stack"
            className="mb-0 sm:mb-0"
            actions={
              <div className="flex w-full flex-wrap items-center gap-2.5 sm:w-auto sm:flex-nowrap">
                <Link
                  href="/projects"
                  className="inline-flex h-9 w-fit items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-elevated px-3.5 text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Danh mục
                </Link>
                {items.length >= 2 && (
                  <ShareButton {...shareConfig} variant="outline" size="sm" />
                )}
              </div>
            }
          />
        </header>

        {items.length < 2 && (
          <>
            {budgetContextBanner && (
              <div className="mt-4">{budgetContextBanner}</div>
            )}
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
          </>
        )}

        {items.length >= 2 && (
          <div className="mt-4 space-y-3">
            <div className="divide-y divide-tlc-border rounded-[4px] border border-tlc-border bg-tlc-surface">
              <ComparisonSelectorBar
                embedded
                items={items}
                remainingOptions={remainingOptions}
                suggestedPairs={suggestedPairs}
                pickerSlug={pickerSlug}
                onPickerSlugChange={setPickerSlug}
                onAddSlug={handleAddSlug}
                onRemoveSlug={handleRemoveSlug}
                onSelectSlugs={navigateWithSlugs}
              />

              <ComparisonUnitFilterBar
                embedded
                options={unitCategoryOptions}
                value={effectiveUnitCategory}
                totalProjectCount={items.length}
                onChange={handleSelectUnitCategory}
              />

              {effectiveUnitCategory !== "all" && (
                <ComparisonPaymentModeBar
                  embedded
                  value={activePaymentMode}
                  onChange={handleSelectPaymentMode}
                />
              )}

              {budgetContextBanner}

              {effectiveUnitCategory !== "all" &&
                activePaymentMode !== "none" && (
                  <ComparisonBudgetBar
                    embedded
                    paymentMode={activePaymentMode}
                    equityBudget={buyerEquityBudget}
                    monthlyBudget={buyerMonthlyBudget}
                    onChange={handleBudgetChange}
                  />
                )}
            </div>

            {hasActiveBudget && activePaymentMode !== "none" ? (
              <ComparisonAdvisorStrip
                items={activeItems}
                adviceBySlug={crossPaymentAdviceBySlug}
                activePaymentMode={activePaymentMode}
                activeSchemeBySlug={activeSchemeBySlug}
                onApplyOption={handleApplyRecommendedOption}
                onSelectUnitCategory={handleSelectUnitCategory}
              />
            ) : (
              <ComparisonHighlightsStrip
                highlights={activeBenchmark.highlights}
                onSelectHighlight={handleSelectHighlight}
              />
            )}

            <div className="space-y-2">
              <div className="flex flex-col gap-2 py-0.5 md:flex-row md:items-center md:justify-between">
                <div className="flex flex-wrap items-center gap-3">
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
                </div>

                {mobilePairOptions.length > 0 && (
                  <div className="flex min-w-0 w-full flex-col gap-1.5 md:hidden">
                    <span className="text-[11px] font-semibold text-tlc-muted">
                      Cặp so sánh trên mobile:
                    </span>
                    <ScrollRail
                      wrapFrom="md"
                      fadeBgClassName="from-tlc-canvas"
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
            </div>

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
                  buildPayload: () =>
                    buildCompareSummaryCardPayload({
                      activeItems,
                      activeUnitLabel,
                      activePaymentMode,
                      activePayLabel,
                      cashflowBySlug,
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
