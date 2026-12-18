"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useSyncExternalStore, type ReactNode } from "react";
import {
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Plus,
  ShieldAlert,
  X,
} from "lucide-react";

import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { SectionHeading } from "@/components/ui/section-heading";
import { SummaryImageButton } from "@/components/ui/summary-image-button";
import { ZaloShareButton } from "@/components/ui/zalo-share-button";
import { formatVND } from "@/features/investment/calculator";
import {
  PrivateContactFormClient,
  type LeadInterestPrimitive,
} from "@/features/leads/components/PrivateContactFormClient";
import {
  MAX_COMPARE_PROJECTS,
  type ProjectComparisonBenchmark,
  type ProjectComparisonItem,
} from "@/features/projects/compare";
import { ComparisonPdfButton } from "@/features/projects/components/ComparisonPdfButton";
import { getProjectImageSource } from "@/features/projects/image";
import { formatViDate } from "@/lib/format";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";
import type { CompareSummaryCardPayload } from "@/lib/share/summary-card";
import { cn } from "@/lib/utils";

interface AvailableCompareOption {
  slug: string;
  name: string;
  location: string | null;
}

interface ProjectComparisonMatrixProps {
  items: readonly ProjectComparisonItem[];
  benchmark: ProjectComparisonBenchmark;
  availableProjects: readonly AvailableCompareOption[];
  showMockData?: boolean;
  leadMockConfig: LeadMockUiConfig;
}

type GroupKey = "pricing" | "legal" | "density" | "advisor";

const formatDate = (value: string | null | undefined): string =>
  formatViDate(value, "Chưa cập nhật");

function formatMillionPerSqm(value: number): string {
  const millions = value / 1_000_000;
  return `${millions.toFixed(1).replace(/\.0$/, "")} tr/m²`;
}

function hasRowDifference(values: readonly (string | null | undefined)[]): boolean {
  const normalized = values.map((v) => (v ?? "").trim());
  return new Set(normalized).size > 1;
}

function shortProjectName(name: string): string {
  const trimmed = name.trim();
  if (trimmed.length <= 14) return trimmed;
  const words = trimmed.split(/\s+/);
  if (words.length >= 2) {
    const twoWords = `${words[0]} ${words[1]}`;
    if (twoWords.length <= 16) return twoWords;
  }
  return `${trimmed.slice(0, 13)}…`;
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

const MOBILE_ROW_TH_BASE =
  "block w-full border-b border-r-0 border-tlc-border bg-tlc-surface/70 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.04em] md:sticky md:left-0 md:z-10 md:table-cell md:w-auto md:border-b-0 md:border-r md:bg-tlc-elevated md:p-3.5 md:text-xs md:normal-case md:tracking-normal";

const MOBILE_DATA_TD_BASE =
  "block border-r border-tlc-border p-3 last:border-r-0 md:table-cell md:p-3.5";

function ComparisonGroupHeaderRow({
  id,
  title,
  colSpan,
  isOpen,
  onToggle,
}: {
  id: string;
  title: string;
  colSpan: number;
  isOpen: boolean;
  onToggle: () => void;
}) {
  return (
    <tr id={id} role="row" className="block bg-tlc-surface md:table-row">
      <td
        role="cell"
        colSpan={colSpan}
        className="block w-full px-4 py-3 md:table-cell"
      >
        <button
          type="button"
          aria-expanded={isOpen}
          onClick={onToggle}
          className="flex w-full cursor-pointer items-center justify-between text-left text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-ink"
        >
          <span>{title}</span>
          {isOpen ? (
            <ChevronUp className="h-4 w-4 text-tlc-pine" aria-hidden="true" />
          ) : (
            <ChevronDown className="h-4 w-4 text-tlc-pine" aria-hidden="true" />
          )}
        </button>
      </td>
    </tr>
  );
}

function ComparisonDataRow({
  label,
  labelClassName,
  cellClassName,
  items,
  isColumnHiddenOnMobile,
  renderCell,
}: {
  label: ReactNode;
  labelClassName?: string;
  cellClassName?: string;
  items: readonly ProjectComparisonItem[];
  isColumnHiddenOnMobile: (index: number) => boolean;
  renderCell: (item: ProjectComparisonItem) => ReactNode;
}) {
  const isSingleItem = items.length === 1;
  return (
    <tr
      role="row"
      className={cn(
        "grid md:table-row",
        isSingleItem ? "grid-cols-1" : "grid-cols-2",
      )}
    >
      <th
        role="rowheader"
        scope="row"
        className={cn(
          MOBILE_ROW_TH_BASE,
          isSingleItem ? "col-span-1" : "col-span-2",
          labelClassName,
        )}
      >
        {label}
      </th>
      {items.map((item, idx) => (
        <td
          key={item.slug}
          role="cell"
          className={cn(
            MOBILE_DATA_TD_BASE,
            cellClassName,
            isColumnHiddenOnMobile(idx) && "hidden md:table-cell",
          )}
        >
          {renderCell(item)}
        </td>
      ))}
    </tr>
  );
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
    const clean = nextSlugs.slice(0, MAX_COMPARE_PROJECTS);
    if (clean.length === 0) {
      router.push("/projects/compare");
      return;
    }
    router.push(
      `/projects/compare?slugs=${clean.map((s) => encodeURIComponent(s)).join(",")}`,
    );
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
    const current = items.map((item) => item.slug);
    const updated = current.map((slug) => (slug === oldSlug ? newSlug : slug));
    navigateWithSlugs(Array.from(new Set(updated)));
  };

  const remainingOptions = availableProjects.filter(
    (option) => !items.some((item) => item.slug === option.slug),
  );

  // Mobile 390px: hiển thị 2 cột rõ nét khi đang so sánh 3 dự án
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

  const mobileGridColsClass =
    items.length === 1 ? "grid-cols-1" : "grid-cols-2";

  const interestData: Record<string, LeadInterestPrimitive> = {
    kind: "project_comparison_scenario",
    comparedSlugs: items.map((i) => i.slug).join(","),
    comparedProjects: items.map((i) => i.name).join(" vs "),
    projectCount: items.length,
    averagePricePerSqm: benchmark.averagePricePerSqm
      ? Math.round(benchmark.averagePricePerSqm)
      : null,
  };

  const scenarioSummary = `Đối chiếu ${items.length} dự án: ${items.map((i) => i.name).join(" · ")}${benchmark.averagePricePerSqm ? ` · Đơn giá tham chiếu TB ${formatMillionPerSqm(benchmark.averagePricePerSqm)}` : ""}`;

  const showRow = (values: readonly (string | null | undefined)[]) =>
    !onlyDifferences || hasRowDifference(values);

  return (
    <main className="min-h-screen overflow-x-clip bg-tlc-canvas py-10 text-tlc-ink sm:py-14">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <nav aria-label="Breadcrumb" className="mb-6 text-xs text-tlc-muted">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="hover:text-tlc-pine">
                Trang chủ
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/projects" className="hover:text-tlc-pine">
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
            title="Bảng So sánh Dự án & Định vị Giá"
            badge={
              showMockData ? (
                <MockDataBadge className="border-amber-600/30 bg-tlc-warn-bg text-tlc-warn" />
              ) : null
            }
            description="Đặt lên cùng một bàn cân về khoảng giá thực tế, 6 mốc pháp lý gốc, mật độ thang máy và cảnh báo điểm trừ của từng dự án."
            className="mb-0 sm:mb-0"
            actions={
              <>
                <Link
                  href="/projects"
                  className="inline-flex h-10 items-center gap-1.5 rounded-[6px] border border-tlc-border bg-tlc-elevated px-3.5 text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                >
                  <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
                  Danh mục
                </Link>
                {items.length > 0 && (
                  <ZaloShareButton
                    label="Copy link so sánh (Zalo)"
                    path={`/projects/compare?slugs=${items.map((item) => encodeURIComponent(item.slug)).join(",")}`}
                    messagePrefix={`[Thế Nam Advisory] So sánh dự án: ${items.map((item) => item.name).join(" vs ")}`}
                    toastMessage="Đã copy link so sánh gửi Zalo."
                  />
                )}
                {items.length >= 2 && (
                  <SummaryImageButton
                    label="Lưu ảnh tóm tắt"
                    variant="subtle"
                    fileName={`the-nam-so-sanh-${items.map((item) => item.slug).join("-vs-")}.png`}
                    buildPayload={(): CompareSummaryCardPayload => ({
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
                            : item.legalStatus?.trim() || "Chưa cập nhật hồ sơ",
                        cautionLabel:
                          item.cons[0] ||
                          item.notSuitableFor[0] ||
                          "Cần đối chiếu hồ sơ pháp lý gốc và bảng phí vận hành thực tế trước khi đặt cọc.",
                      })),
                      warning:
                        "Mức giá và trạng thái pháp lý có thể thay đổi theo từng đợt mở bán. Hãy kiểm tra văn bản gốc và dòng tiền trước khi xuống tiền.",
                    })}
                  />
                )}
                <ComparisonPdfButton items={items} benchmark={benchmark} />
              </>
            }
          />
        </header>

        {/* Thanh chọn / thêm bớt dự án đang so sánh */}
        <section
          aria-label="Quản lý danh sách dự án so sánh"
          className="mt-6 flex flex-wrap items-center justify-between gap-4 rounded-[10px] border border-tlc-border bg-tlc-surface p-4 sm:p-5"
        >
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-bold uppercase tracking-[0.05em] text-tlc-muted">
              Đang đối chiếu ({items.length}/{MAX_COMPARE_PROJECTS}):
            </span>
            {items.map((item) => (
              <span
                key={item.slug}
                className="inline-flex items-center gap-2 rounded-[6px] border border-tlc-border bg-tlc-elevated px-3 py-1.5 text-xs font-semibold text-tlc-ink"
              >
                {item.name}
                <button
                  type="button"
                  onClick={() => handleRemoveSlug(item.slug)}
                  aria-label={`Bỏ ${item.name}`}
                  className="cursor-pointer text-tlc-muted transition-colors hover:text-tlc-risk"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </span>
            ))}
            {items.length === 0 && (
              <span className="text-xs text-tlc-muted">
                {remainingOptions.length >= 2
                  ? "Chưa chọn dự án nào. Chọn ít nhất 2 dự án bên cạnh để bắt đầu."
                  : "Hiện chưa có đủ dự án đã xuất bản trong danh mục để đối chiếu."}
              </span>
            )}
          </div>

          {items.length < MAX_COMPARE_PROJECTS && remainingOptions.length > 0 && (
            <div className="flex w-full min-w-0 flex-wrap items-center gap-2 sm:w-auto sm:flex-nowrap">
              <select
                aria-label="Chọn dự án thêm vào bảng so sánh"
                value={pickerSlug}
                onChange={(e) => setPickerSlug(e.target.value)}
                className="min-h-10 min-w-0 max-w-full flex-1 rounded-[6px] border border-tlc-border bg-tlc-canvas px-3 py-2 text-xs font-medium leading-5 text-tlc-ink focus:border-tlc-pine focus:outline-none sm:w-64 sm:flex-initial"
              >
                <option value="">+ Chọn dự án để thêm...</option>
                {remainingOptions.map((opt) => (
                  <option key={opt.slug} value={opt.slug}>
                    {opt.name}
                    {opt.location ? ` (${opt.location})` : ""}
                  </option>
                ))}
              </select>
              <button
                type="button"
                disabled={!pickerSlug}
                onClick={() => handleAddSlug(pickerSlug)}
                className="inline-flex h-10 cursor-pointer items-center gap-1 rounded-[6px] bg-tlc-pine px-4 text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover disabled:opacity-40"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Thêm
              </button>
            </div>
          )}
        </section>

        {items.length < 2 ? (
          <section className="mt-8 space-y-5 rounded-[10px] border border-tlc-border bg-tlc-surface p-8 text-center sm:p-10">
            <h2 className="font-heading text-2xl font-semibold text-tlc-ink">
              {remainingOptions.length === 0 && items.length === 0
                ? "Chưa có dữ liệu dự án đã xuất bản để so sánh"
                : items.length === 0
                  ? "Chọn từ 2 đến 3 dự án để đối chiếu song song"
                  : `Đã chọn "${items[0]?.name}". Hãy thêm ít nhất 1 dự án nữa để bắt đầu so sánh.`}
            </h2>
            <p className="mx-auto max-w-xl text-sm text-tlc-body">
              {remainingOptions.length > 0
                ? 'Anh/chị có thể bấm nhanh một dự án gợi ý bên dưới hoặc quay lại danh mục và nhấn "+ So sánh".'
                : "Vui lòng quay lại danh mục dự án hoặc xuất bản thêm dự án trong Admin."}
            </p>
            <div className="flex flex-wrap justify-center gap-2.5 pt-2">
              {remainingOptions.slice(0, 5).map((opt) => (
                <button
                  key={opt.slug}
                  type="button"
                  onClick={() => handleAddSlug(opt.slug)}
                  className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[6px] border border-tlc-border bg-tlc-elevated px-4 text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
                >
                  <Plus className="h-3.5 w-3.5 text-tlc-pine" aria-hidden="true" />
                  {opt.name}
                </button>
              ))}
            </div>
          </section>
        ) : (
          <div className="mt-8 space-y-6">
            {/* Thanh điều khiển: Diff-Only toggle + Jump Links + Mobile Pair Switcher */}
            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[10px] border border-tlc-border bg-tlc-surface p-4">
              <div className="flex flex-wrap items-center gap-3">
                <label className="inline-flex cursor-pointer items-center gap-2.5 select-none">
                  <input
                    type="checkbox"
                    checked={onlyDifferences}
                    onChange={(e) => setOnlyDifferences(e.target.checked)}
                    className="size-4 accent-tlc-pine"
                  />
                  <span className="text-xs font-semibold text-tlc-ink">
                    Chỉ hiện tiêu chí có điểm khác biệt
                  </span>
                </label>

                <button
                  type="button"
                  onClick={handleToggleAllGroups}
                  className="inline-flex h-8 cursor-pointer items-center gap-1.5 rounded-[6px] border border-tlc-border bg-tlc-elevated px-3 text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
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
                  <div className="flex flex-wrap items-center gap-1.5 md:hidden">
                    <span className="text-[11px] font-semibold text-tlc-muted">
                      Cặp so sánh:
                    </span>
                    {mobilePairOptions.map((opt) => {
                      const active =
                        mobilePair[0] === opt.pair[0] &&
                        mobilePair[1] === opt.pair[1];
                      return (
                        <button
                          key={opt.label}
                          type="button"
                          onClick={() => setMobilePair(opt.pair)}
                          className={cn(
                            "rounded-full border px-2.5 py-1 text-[11px] font-semibold",
                            active
                              ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                              : "border-tlc-border bg-tlc-canvas text-tlc-body",
                          )}
                        >
                          {opt.label}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>

              {benchmark.averagePricePerSqm !== null && (
                <p className="text-xs text-tlc-muted">
                  Đơn giá tham chiếu TB nhóm:{" "}
                  <strong className="tabular-nums text-tlc-ink">
                    {formatVND(benchmark.averagePricePerSqm)}/m²
                  </strong>{" "}
                  ({benchmark.itemsWithPriceCount}/{items.length} dự án có dữ
                  liệu)
                </p>
              )}
            </div>

            {/* Ma trận so sánh */}
            <div className="overflow-x-clip rounded-[10px] border border-tlc-border bg-tlc-elevated">
              <table
                role="table"
                className="block w-full border-collapse text-left md:table md:table-fixed"
              >
                <thead
                  role="rowgroup"
                  className="sticky top-[68px] z-20 block border-b border-tlc-border bg-tlc-surface/95 backdrop-blur-md md:table-header-group lg:z-30"
                >
                  <tr
                    role="row"
                    className={cn("grid md:table-row", mobileGridColsClass)}
                  >
                    <th
                      role="columnheader"
                      scope="col"
                      className="hidden w-36 border-r border-tlc-border bg-tlc-surface/95 p-3.5 align-bottom md:table-cell md:w-44 lg:w-52"
                    >
                      <span className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
                        Tiêu chí thẩm định
                      </span>
                    </th>
                    {items.map((item, idx) => {
                      const isLowRise = item.productType === "LOW_RISE";
                      const switchOptions = availableProjects.filter(
                        (opt) =>
                          opt.slug === item.slug ||
                          !items.some((other) => other.slug === opt.slug),
                      );
                      return (
                        <th
                          key={item.slug}
                          role="columnheader"
                          scope="col"
                          className={cn(
                            "block border-r border-tlc-border p-2.5 align-top last:border-r-0 md:table-cell md:p-3.5",
                            isColumnHiddenOnMobile(idx) && "hidden md:table-cell",
                          )}
                        >
                          <div className="space-y-1.5 md:space-y-2.5">
                            <div className="flex items-start gap-2.5">
                              <div className="relative hidden h-11 w-11 shrink-0 overflow-hidden rounded-[6px] bg-tlc-media sm:block">
                                <Image
                                  src={getProjectImageSource(item.thumbnailUrl)}
                                  alt={item.name}
                                  fill
                                  sizes="44px"
                                  className="object-cover"
                                />
                              </div>
                              <div className="min-w-0 flex-1 space-y-1">
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span
                                    className={cn(
                                      "rounded-full border px-2 py-0.5 text-[10px] font-bold uppercase tracking-[0.05em]",
                                      isLowRise
                                        ? "border-tlc-bronze-border bg-tlc-bronze-tint text-tlc-bronze"
                                        : "border-tlc-pine-border bg-tlc-pine-tint text-tlc-pine",
                                    )}
                                  >
                                    {item.productTypeLabel}
                                  </span>
                                  <span className="text-[10px] text-tlc-muted truncate">
                                    {item.salesStatusLabel}
                                  </span>
                                </div>
                                <Link
                                  href={`/projects/${item.slug}`}
                                  className="block break-words font-heading text-sm font-semibold text-tlc-ink hover:text-tlc-pine sm:text-base"
                                >
                                  {item.name}
                                </Link>
                              </div>
                            </div>

                            {/* Dropdown Đổi dự án ▾ trực tiếp tại đầu cột */}
                            {switchOptions.length > 1 && (
                              <select
                                aria-label={`Đổi dự án ở cột ${item.name}`}
                                value={item.slug}
                                onChange={(e) =>
                                  handleReplaceSlug(item.slug, e.target.value)
                                }
                                className="min-h-8 w-full min-w-0 rounded-[6px] border border-tlc-border bg-tlc-canvas px-2 py-1.5 text-[11px] font-medium leading-4 text-tlc-body focus:border-tlc-pine focus:outline-none"
                              >
                                {switchOptions.map((opt) => (
                                  <option key={opt.slug} value={opt.slug}>
                                    {opt.slug === item.slug
                                      ? `Đổi dự án: ${opt.name}`
                                      : `→ Chuyển sang: ${opt.name}`}
                                  </option>
                                ))}
                              </select>
                            )}
                          </div>
                        </th>
                      );
                    })}
                  </tr>
                </thead>

                <tbody
                  role="rowgroup"
                  className="block divide-y divide-tlc-border text-xs text-tlc-ink md:table-row-group"
                >
                  {/* NHÓM 1: ĐỊNH GIÁ & LỢI SUẤT */}
                  <ComparisonGroupHeaderRow
                    id="compare-pricing"
                    title="1. Định giá & Lợi suất"
                    colSpan={items.length + 1}
                    isOpen={openGroups.pricing}
                    onToggle={() => toggleGroup("pricing")}
                  />
                  {openGroups.pricing && (
                    <>
                      {showRow(items.map((i) => i.priceRange)) && (
                        <ComparisonDataRow
                          label="Khoảng giá công bố"
                          labelClassName="md:font-medium text-tlc-muted"
                          items={items}
                          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                          renderCell={(item) => (
                            <>
                              <p className="font-mono text-sm font-semibold tabular-nums text-tlc-ink sm:text-[15px]">
                                {item.priceRange || "Chưa đủ dữ liệu"}
                              </p>
                              <p className="mt-1 text-[11px] text-tlc-muted">
                                Cập nhật: {formatDate(item.priceAsOf)}
                              </p>
                            </>
                          )}
                        />
                      )}
                      {showRow(
                        items.map((i) =>
                          i.referencePricePerSqm
                            ? String(i.referencePricePerSqm)
                            : "",
                        ),
                      ) && (
                        <ComparisonDataRow
                          label="Đơn giá tham chiếu (Mặt bằng)"
                          labelClassName="md:font-medium text-tlc-muted"
                          items={items}
                          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                          renderCell={(item) => {
                            const maxRef = benchmark.maxPricePerSqm ?? 0;
                            const barWidth =
                              item.referencePricePerSqm && maxRef > 0
                                ? Math.max(
                                    18,
                                    Math.round(
                                      (item.referencePricePerSqm / maxRef) * 100,
                                    ),
                                  )
                                : 0;
                            const deltaPct =
                              item.referencePricePerSqm &&
                              benchmark.averagePricePerSqm
                                ? Math.round(
                                    ((item.referencePricePerSqm -
                                      benchmark.averagePricePerSqm) /
                                      benchmark.averagePricePerSqm) *
                                      100,
                                  )
                                : null;

                            return item.referencePricePerSqm ? (
                              <div className="space-y-2">
                                <div className="flex flex-wrap items-baseline justify-between gap-2">
                                  <span className="font-bold tabular-nums text-tlc-ink">
                                    {formatMillionPerSqm(
                                      item.referencePricePerSqm,
                                    )}
                                  </span>
                                  {deltaPct !== null && (
                                    <span
                                      className={cn(
                                        "text-[11px] font-semibold tabular-nums",
                                        deltaPct > 0
                                          ? "text-tlc-warn"
                                          : deltaPct < 0
                                            ? "text-tlc-safe"
                                            : "text-tlc-muted",
                                      )}
                                    >
                                      {deltaPct > 0
                                        ? `+${deltaPct}%`
                                        : `${deltaPct}%`}{" "}
                                      vs TB
                                    </span>
                                  )}
                                </div>
                                <div className="h-2 w-full overflow-hidden rounded-full bg-tlc-subtle">
                                  <div
                                    className="h-full rounded-full bg-tlc-pine"
                                    style={{ width: `${barWidth}%` }}
                                  />
                                </div>
                                {item.pricePerSqmRange &&
                                  item.pricePerSqmRange.min !==
                                    item.pricePerSqmRange.max && (
                                    <p className="text-[11px] tabular-nums text-tlc-muted">
                                      Biên độ:{" "}
                                      {formatMillionPerSqm(
                                        item.pricePerSqmRange.min,
                                      )}{" "}
                                      –{" "}
                                      {formatMillionPerSqm(
                                        item.pricePerSqmRange.max,
                                      )}
                                    </p>
                                  )}
                              </div>
                            ) : (
                              <span className="italic text-tlc-muted">
                                Chưa gán đơn giá theo căn
                              </span>
                            );
                          }}
                        />
                      )}
                      {showRow(items.map((i) => i.expectedYield)) && (
                        <ComparisonDataRow
                          label="Lợi suất thuê dự kiến"
                          labelClassName="md:font-medium text-tlc-muted"
                          items={items}
                          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                          renderCell={(item) => (
                            <>
                              <p className="font-semibold text-tlc-ink">
                                {item.expectedYield || "Chưa đủ dữ liệu"}
                              </p>
                              {item.yieldAssumptions && (
                                <p className="mt-1 text-[11px] leading-relaxed text-tlc-muted">
                                  {item.yieldAssumptions}
                                </p>
                              )}
                            </>
                          )}
                        />
                      )}
                    </>
                  )}

                  {/* NHÓM 2: PHÁP LÝ & KIỂM CHỨNG */}
                  <ComparisonGroupHeaderRow
                    id="compare-legal"
                    title="2. Pháp lý & Kiểm chứng"
                    colSpan={items.length + 1}
                    isOpen={openGroups.legal}
                    onToggle={() => toggleGroup("legal")}
                  />
                  {openGroups.legal && (
                    <>
                      {showRow(
                        items.map(
                          (i) =>
                            `${i.legalVerifiedCount ?? ""}-${i.legalStatus ?? ""}`,
                        ),
                      ) && (
                        <ComparisonDataRow
                          label="Hồ sơ 6 cột mốc pháp lý"
                          labelClassName="md:font-medium text-tlc-muted"
                          items={items}
                          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                          renderCell={(item) => (
                            <>
                              {item.legalVerifiedCount !== null &&
                              item.legalApplicableCount !== null ? (
                                <div className="space-y-1.5">
                                  <p className="font-semibold tabular-nums text-tlc-safe">
                                    {item.legalVerifiedCount}/
                                    {item.legalApplicableCount} cột mốc đã xác
                                    minh
                                  </p>
                                  <div className="h-2 w-full overflow-hidden rounded-full bg-tlc-subtle">
                                    <div
                                      className="h-full rounded-full bg-tlc-safe"
                                      style={{
                                        width: `${item.legalCompletionPercent ?? 0}%`,
                                      }}
                                    />
                                  </div>
                                </div>
                              ) : (
                                <span className="inline-block rounded-full border border-tlc-border bg-tlc-surface px-2.5 py-0.5 text-[10px] font-semibold text-tlc-muted">
                                  Đang chuẩn hóa 6 mốc
                                </span>
                              )}
                              <p className="mt-2 text-[11px] text-tlc-body">
                                {item.legalStatus || "Chưa xác minh"}
                              </p>
                            </>
                          )}
                        />
                      )}
                      {showRow(items.map((i) => formatDate(i.legalCheckedAt))) && (
                        <ComparisonDataRow
                          label="Ngày kiểm tra pháp lý"
                          labelClassName="md:font-medium text-tlc-muted"
                          cellClassName="tabular-nums text-tlc-body"
                          items={items}
                          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                          renderCell={(item) => formatDate(item.legalCheckedAt)}
                        />
                      )}
                    </>
                  )}

                  {/* NHÓM 3: QUY HOẠCH TÒA & MẬT ĐỘ */}
                  <ComparisonGroupHeaderRow
                    id="compare-density"
                    title="3. Quy hoạch & Mật độ sống"
                    colSpan={items.length + 1}
                    isOpen={openGroups.density}
                    onToggle={() => toggleGroup("density")}
                  />
                  {openGroups.density && (
                    <>
                      {showRow(
                        items.map(
                          (i) =>
                            `${i.zoneCount}-${i.towerCount}-${i.floorsSummary ?? ""}`,
                        ),
                      ) && (
                        <ComparisonDataRow
                          label="Phân khu & Quy mô"
                          labelClassName="md:font-medium text-tlc-muted"
                          items={items}
                          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                          renderCell={(item) =>
                            item.towerCount > 0 ? (
                              <div>
                                <p className="font-semibold text-tlc-ink">
                                  {item.zoneCount} phân khu · {item.towerCount}{" "}
                                  tòa/tiểu khu
                                </p>
                                {item.floorsSummary && (
                                  <p className="mt-1 text-[11px] text-tlc-muted">
                                    {item.floorsSummary}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="italic text-tlc-muted">
                                Chưa có dữ liệu mặt bằng
                              </span>
                            )
                          }
                        />
                      )}
                      {showRow(
                        items.map(
                          (i) =>
                            `${i.unitDensitySummary ?? ""}-${i.elevatorSummary ?? ""}`,
                        ),
                      ) && (
                        <ComparisonDataRow
                          label="Mật độ & Thang máy"
                          labelClassName="md:font-medium text-tlc-muted"
                          items={items}
                          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                          renderCell={(item) => (
                            <>
                              <p className="font-medium text-tlc-ink">
                                {item.unitDensitySummary || "Chưa công bố mật độ"}
                              </p>
                              <p className="mt-1 text-[11px] text-tlc-muted">
                                {item.elevatorSummary || "Chưa có thông số thang"}
                              </p>
                            </>
                          )}
                        />
                      )}
                      {showRow(items.map((i) => i.areaRangeLabel)) && (
                        <ComparisonDataRow
                          label="Dải diện tích & Loại hình"
                          labelClassName="md:font-medium text-tlc-muted"
                          items={items}
                          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                          renderCell={(item) => (
                            <>
                              <p className="font-semibold text-tlc-ink">
                                {item.areaRangeLabel || "Chưa cập nhật"}
                              </p>
                              {item.unitTypes.length > 0 && (
                                <p className="mt-1 text-[11px] text-tlc-muted">
                                  {item.unitTypes.join(" · ")}
                                </p>
                              )}
                            </>
                          )}
                        />
                      )}
                    </>
                  )}

                  {/* NHÓM 4: NHẬN ĐỊNH CỐ VẤN */}
                  <ComparisonGroupHeaderRow
                    id="compare-advisor"
                    title="4. Ưu điểm, Rủi ro & Đối tượng không phù hợp"
                    colSpan={items.length + 1}
                    isOpen={openGroups.advisor}
                    onToggle={() => toggleGroup("advisor")}
                  />
                  {openGroups.advisor && (
                    <>
                      {showRow(items.map((i) => i.investmentTarget)) && (
                        <ComparisonDataRow
                          label="Mục tiêu phù hợp"
                          labelClassName="md:font-medium text-tlc-muted"
                          cellClassName="text-tlc-body"
                          items={items}
                          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                          renderCell={(item) =>
                            item.investmentTarget || "Đang cập nhật"
                          }
                        />
                      )}
                      {showRow(items.map((i) => i.pros.join("|"))) && (
                        <ComparisonDataRow
                          label="Ưu điểm nổi bật"
                          labelClassName="font-semibold text-tlc-safe"
                          cellClassName="align-top"
                          items={items}
                          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                          renderCell={(item) =>
                            item.pros.length > 0 ? (
                              <ul className="space-y-1.5 text-tlc-body">
                                {item.pros.map((pro) => (
                                  <li key={pro}>• {pro}</li>
                                ))}
                              </ul>
                            ) : (
                              <span className="italic text-tlc-muted">
                                Chưa có dữ liệu
                              </span>
                            )
                          }
                        />
                      )}
                      {showRow(items.map((i) => i.cons.join("|"))) && (
                        <ComparisonDataRow
                          label="Lưu ý rủi ro"
                          labelClassName="font-semibold text-tlc-warn"
                          cellClassName="align-top"
                          items={items}
                          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                          renderCell={(item) =>
                            item.cons.length > 0 ? (
                              <ul className="space-y-1.5 text-tlc-body">
                                {item.cons.map((con) => (
                                  <li key={con}>• {con}</li>
                                ))}
                              </ul>
                            ) : (
                              <span className="italic text-tlc-muted">
                                Chưa có dữ liệu
                              </span>
                            )
                          }
                        />
                      )}
                      {showRow(items.map((i) => i.notSuitableFor.join("|"))) && (
                        <ComparisonDataRow
                          label={
                            <span className="inline-flex items-center gap-1.5">
                              <ShieldAlert
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              Không phù hợp nếu
                            </span>
                          }
                          labelClassName="font-semibold text-tlc-risk"
                          cellClassName="bg-tlc-risk-bg/60 align-top"
                          items={items}
                          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                          renderCell={(item) =>
                            item.notSuitableFor.length > 0 ? (
                              <ul className="space-y-1.5 text-tlc-ink">
                                {item.notSuitableFor.map((note) => (
                                  <li key={note}>• {note}</li>
                                ))}
                              </ul>
                            ) : (
                              <span className="italic text-tlc-muted">
                                Chưa bổ sung tiêu chí loại trừ
                              </span>
                            )
                          }
                        />
                      )}
                      <ComparisonDataRow
                        label="Hồ sơ chi tiết"
                        labelClassName="md:font-medium text-tlc-muted"
                        items={items}
                        isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                        renderCell={(item) => (
                          <Link
                            href={`/projects/${item.slug}`}
                            className="font-semibold text-tlc-pine hover:underline"
                          >
                            Xem phân tích &amp; dòng tiền →
                          </Link>
                        )}
                      />
                    </>
                  )}
                </tbody>
              </table>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-4 rounded-[10px] border border-tlc-border bg-tlc-surface p-6 sm:p-8">
              <div className="max-w-xl space-y-1.5">
                <h2 className="font-heading text-xl font-semibold text-tlc-ink sm:text-2xl">
                  Cần cố vấn đối chiếu chuyên sâu theo khẩu vị vốn của anh/chị?
                </h2>
                <p className="text-xs leading-relaxed text-tlc-body sm:text-sm">
                  Gửi trực tiếp danh sách {items.length} dự án đang đặt lên bàn
                  cân để nhận bảng tính dòng tiền và lưu ý pháp lý riêng.
                </p>
              </div>
              <PrivateContactFormClient
                mockConfig={leadMockConfig}
                sourcePath="/projects/compare"
                interestData={interestData}
                scenarioSummary={scenarioSummary}
                defaultMessage={`Tôi muốn cố vấn phân tích chọn 1 trong ${items.length} dự án: ${items.map((i) => i.name).join(", ")}.`}
                triggerLabel={`Nhờ cố vấn phân tích chọn 1 trong ${items.length} dự án này`}
                triggerVariant="primary"
              />
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
