"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore } from "react";
import { ArrowLeft, ChevronDown, ChevronUp } from "lucide-react";

import { ExportShareBar } from "@/components/ui/export-share-bar";
import { CtaPanel } from "@/components/ui/layout-compositions";
import { ScrollRail } from "@/components/ui/layout-primitives";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { SectionHeading } from "@/components/ui/section-heading";
import { formatVND } from "@/features/investment/calculator";
import {
  PrivateContactFormClient,
  type LeadInterestPrimitive,
} from "@/features/leads/components/PrivateContactFormClient";
import {
  buildCompareProjectsHref,
  MAX_COMPARE_PROJECTS,
  type ProjectComparisonBenchmark,
  type ProjectComparisonItem,
} from "@/features/projects/compare";
import { ComparisonPdfButton } from "@/features/projects/components/ComparisonPdfButton";
import { ComparisonSelectorBar } from "@/features/projects/components/compare/ComparisonSelectorBar";
import { ComparisonTableGroups } from "@/features/projects/components/compare/ComparisonTableGroups";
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
  showMockData = false,
  leadMockConfig,
}: ProjectComparisonMatrixProps) {
  const router = useRouter();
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

  const openGroups: Record<GroupKey, boolean> = {
    pricing: groupOverrides.pricing ?? true,
    legal: groupOverrides.legal ?? isDesktop,
    density: groupOverrides.density ?? isDesktop,
    advisor: groupOverrides.advisor ?? isDesktop,
  };
  const allGroupsOpen = Object.values(openGroups).every(Boolean);

  const toggleGroup = (key: GroupKey) => {
    setGroupOverrides((prev) => ({
      ...prev,
      [key]: !(prev[key] ?? (key === "pricing" ? true : isDesktop)),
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

  const navigateWithSlugs = (nextSlugs: string[]) => {
    router.push(buildCompareProjectsHref(nextSlugs));
  };

  const handleRemoveSlug = (slug: string) => {
    navigateWithSlugs(
      items.filter((item) => item.slug !== slug).map((item) => item.slug),
    );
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

  const comparePath = buildCompareProjectsHref(items.map((item) => item.slug));

  const interestData: Record<string, LeadInterestPrimitive> = {
    kind: "project_comparison_scenario",
    comparedSlugs: items.map((item) => item.slug).join(","),
    comparedProjects: items.map((item) => item.name).join(" vs "),
    projectCount: items.length,
    averagePricePerSqm: benchmark.averagePricePerSqm
      ? Math.round(benchmark.averagePricePerSqm)
      : null,
  };

  const scenarioSummary = `Đối chiếu ${items.length} dự án: ${items.map((item) => item.name).join(" · ")}${benchmark.averagePricePerSqm ? ` · Đơn giá tham chiếu TB ${formatMillionPerSqm(benchmark.averagePricePerSqm)}` : ""}`;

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
              <div className="flex w-full flex-col gap-2.5 sm:w-auto sm:flex-row sm:items-center">
                <Link
                  href="/projects"
                  className="inline-flex h-10 w-fit items-center gap-1.5 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-elevated px-3.5 text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Danh mục
                </Link>
                {items.length > 0 && (
                  <ExportShareBar
                    size="md"
                    pdfAction={
                      items.length >= 2 ? (
                        <ComparisonPdfButton
                          items={items}
                          benchmark={benchmark}
                        />
                      ) : undefined
                    }
                    image={
                      items.length >= 2
                        ? {
                            label: "Lưu ảnh",
                            fileName: buildExportFileName(
                              "comparison",
                              items.map((item) => item.slug).join("-vs-"),
                              "png",
                            ),
                            buildPayload: (): CompareSummaryCardPayload => ({
                              kind: "compare",
                              title: `So sánh ${items.map((item) => item.name).join(" vs. ")}`,
                              subtitle:
                                "Đối chiếu nhanh giá thực tế, hồ sơ pháp lý gốc và điểm cần lưu ý của từng dự án",
                              badge: `So sánh ${items.length} dự án`,
                              projects: items.slice(0, 3).map((item) => ({
                                name: item.name,
                                priceLabel:
                                  item.priceRange?.trim() ||
                                  (item.referencePricePerSqm
                                    ? `~${formatMillionPerSqm(item.referencePricePerSqm)}`
                                    : "Đang cập nhật"),
                                legalLabel:
                                  item.legalVerifiedCount !== null &&
                                  item.legalApplicableCount !== null
                                    ? `${item.legalVerifiedCount}/${item.legalApplicableCount} mốc pháp lý đã xác minh`
                                    : item.legalStatus?.trim() ||
                                      "Chưa cập nhật hồ sơ",
                                cautionLabel:
                                  item.cons[0] ||
                                  item.notSuitableFor[0] ||
                                  "Cần đối chiếu hồ sơ pháp lý gốc và bảng phí vận hành thực tế trước khi đặt cọc.",
                              })),
                              warning:
                                "Mức giá và trạng thái pháp lý có thể thay đổi theo từng đợt mở bán. Hãy kiểm tra văn bản gốc và dòng tiền trước khi xuống tiền.",
                            }),
                          }
                        : undefined
                    }
                    share={{
                      label: "Chia sẻ",
                      title: `So sánh dự án: ${items.map((item) => item.name).join(" vs ")}`,
                      path: comparePath,
                      buildSummaryText: (absoluteUrl) =>
                        `[Thế Nam Advisory] So sánh dự án: ${items.map((item) => item.name).join(" vs ")}\n${absoluteUrl}`,
                      copyLinkToast: "Đã sao chép liên kết so sánh dự án.",
                      copySummaryToast:
                        "Đã sao chép tóm tắt so sánh kèm liên kết.",
                    }}
                  />
                )}
              </div>
            }
          />
        </header>

        <ComparisonSelectorBar
          items={items}
          remainingOptions={remainingOptions}
          pickerSlug={pickerSlug}
          onPickerSlugChange={setPickerSlug}
          onAddSlug={handleAddSlug}
          onRemoveSlug={handleRemoveSlug}
        />

        {items.length >= 2 && (
          <div className="mt-8 space-y-6">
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

              {benchmark.averagePricePerSqm !== null && (
                <p className="min-w-0 text-xs text-tlc-muted">
                  Đơn giá tham chiếu TB nhóm:{" "}
                  <strong className="metric-value font-mono text-tlc-ink">
                    {formatVND(benchmark.averagePricePerSqm)}/m²
                  </strong>{" "}
                  <span className="metric-value">
                    ({benchmark.itemsWithPriceCount}/{items.length} dự án có dữ
                    liệu)
                  </span>
                </p>
              )}
            </div>

            <ComparisonTableGroups
              items={items}
              benchmark={benchmark}
              availableProjects={availableProjects}
              openGroups={openGroups}
              onlyDifferences={onlyDifferences}
              isColumnHiddenOnMobile={isColumnHiddenOnMobile}
              onToggleGroup={toggleGroup}
              onReplaceSlug={handleReplaceSlug}
            />

            <CtaPanel
              headingAs="h2"
              align="auto"
              tone="surface"
              title="Cần cố vấn đối chiếu chuyên sâu theo khẩu vị vốn của anh/chị?"
              description={
                <span className="hidden sm:inline">
                  Gửi trực tiếp danh sách {items.length} dự án đang đặt lên bàn
                  cân để nhận bảng tính dòng tiền và lưu ý pháp lý riêng.
                </span>
              }
              actions={
                <PrivateContactFormClient
                  mockConfig={leadMockConfig}
                  sourcePath="/projects/compare"
                  interestData={interestData}
                  scenarioSummary={scenarioSummary}
                  defaultMessage={`Tôi muốn cố vấn phân tích chọn 1 trong ${items.length} dự án: ${items.map((item) => item.name).join(", ")}.`}
                  triggerLabel={`Nhờ cố vấn chọn 1 trong ${items.length} dự án`}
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
