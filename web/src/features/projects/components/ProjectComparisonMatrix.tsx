"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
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

const MOBILE_ROW_TH_BASE =
  "col-span-2 block w-full border-b border-r-0 border-tlc-border bg-tlc-surface/70 px-3.5 py-2 text-[11px] font-bold uppercase tracking-[0.04em] md:sticky md:left-0 md:z-10 md:table-cell md:w-auto md:border-b-0 md:border-r md:bg-tlc-elevated md:p-3.5 md:text-xs md:normal-case md:tracking-normal";

const MOBILE_DATA_TD_BASE =
  "block border-r border-tlc-border p-3 last:border-r-0 md:table-cell md:p-3.5";

export function ProjectComparisonMatrix({
  items,
  benchmark,
  availableProjects,
  showMockData = false,
  leadMockConfig,
}: ProjectComparisonMatrixProps) {
  const router = useRouter();
  const [openGroups, setOpenGroups] = useState<Record<GroupKey, boolean>>({
    pricing: true,
    legal: true,
    density: true,
    advisor: true,
  });
  const [pickerSlug, setPickerSlug] = useState<string>("");
  const [onlyDifferences, setOnlyDifferences] = useState<boolean>(false);
  const [mobilePair, setMobilePair] = useState<[number, number]>([0, 1]);

  const toggleGroup = (key: GroupKey) => {
    setOpenGroups((prev) => ({ ...prev, [key]: !prev[key] }));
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
                <ComparisonPdfButton items={items} benchmark={benchmark} />
                {items.length >= 2 && (
                  <PrivateContactFormClient
                    mockConfig={leadMockConfig}
                    sourcePath="/projects/compare"
                    interestData={interestData}
                    scenarioSummary={scenarioSummary}
                    defaultMessage={`Tôi đang đặt ${items.map((i) => i.name).join(", ")} lên bàn cân và muốn nhận phân tích đối chiếu chuyên sâu.`}
                    triggerLabel={`Tư vấn (${items.length} dự án)`}
                    triggerVariant="primary"
                  />
                )}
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
            <div className="overflow-x-visible rounded-[10px] border border-tlc-border bg-tlc-elevated md:overflow-x-auto lg:overflow-x-visible">
              <table className="block w-full border-collapse text-left md:table md:table-fixed">
                <thead className="block border-b border-tlc-border bg-tlc-surface md:table-header-group lg:sticky lg:top-[68px] lg:z-30 lg:bg-tlc-surface/95 lg:backdrop-blur-md">
                  <tr className="grid grid-cols-2 md:table-row">
                    <th className="hidden w-36 border-r border-tlc-border bg-tlc-surface p-3.5 align-bottom sm:w-44 md:sticky md:left-0 md:z-20 md:table-cell lg:w-52">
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
                          className={cn(
                            "block border-r border-tlc-border p-3 align-top last:border-r-0 md:table-cell md:p-3.5",
                            isColumnHiddenOnMobile(idx) && "hidden md:table-cell",
                          )}
                        >
                          <div className="space-y-2.5">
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

                <tbody className="block divide-y divide-tlc-border text-xs text-tlc-ink md:table-row-group">
                  {/* NHÓM 1: ĐỊNH GIÁ & LỢI SUẤT */}
                  <tr id="compare-pricing" className="block bg-tlc-surface md:table-row">
                    <td colSpan={items.length + 1} className="block w-full px-4 py-3 md:table-cell">
                      <button
                        type="button"
                        onClick={() => toggleGroup("pricing")}
                        className="flex w-full cursor-pointer items-center justify-between text-left text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-ink"
                      >
                        <span>1. Định giá &amp; Lợi suất</span>
                        {openGroups.pricing ? (
                          <ChevronUp className="h-4 w-4 text-tlc-pine" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-tlc-pine" />
                        )}
                      </button>
                    </td>
                  </tr>
                  {openGroups.pricing && (
                    <>
                      {showRow(items.map((i) => i.priceRange)) && (
                        <tr className="grid grid-cols-2 md:table-row">
                          <th
                            scope="row"
                            className={cn(MOBILE_ROW_TH_BASE, "md:font-medium text-tlc-muted")}
                          >
                            Khoảng giá công bố
                          </th>
                          {items.map((item, idx) => (
                            <td
                              key={item.slug}
                              className={cn(
                                MOBILE_DATA_TD_BASE,
                                isColumnHiddenOnMobile(idx) && "hidden md:table-cell",
                              )}
                            >
                              <p className="font-heading text-sm font-bold tabular-nums text-tlc-ink sm:text-base">
                                {item.priceRange || "Chưa đủ dữ liệu"}
                              </p>
                              <p className="mt-1 text-[11px] text-tlc-muted">
                                Cập nhật: {formatDate(item.priceAsOf)}
                              </p>
                            </td>
                          ))}
                        </tr>
                      )}
                      {showRow(
                        items.map((i) =>
                          i.referencePricePerSqm
                            ? String(i.referencePricePerSqm)
                            : "",
                        ),
                      ) && (
                        <tr className="grid grid-cols-2 md:table-row">
                          <th
                            scope="row"
                            className={cn(MOBILE_ROW_TH_BASE, "md:font-medium text-tlc-muted")}
                          >
                            Đơn giá tham chiếu (Mặt bằng)
                          </th>
                          {items.map((item, idx) => {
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

                            return (
                              <td
                                key={item.slug}
                                className={cn(
                                  MOBILE_DATA_TD_BASE,
                                  isColumnHiddenOnMobile(idx) &&
                                    "hidden md:table-cell",
                                )}
                              >
                                {item.referencePricePerSqm ? (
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
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      )}
                      {showRow(items.map((i) => i.expectedYield)) && (
                        <tr className="grid grid-cols-2 md:table-row">
                          <th
                            scope="row"
                            className={cn(MOBILE_ROW_TH_BASE, "md:font-medium text-tlc-muted")}
                          >
                            Lợi suất thuê dự kiến
                          </th>
                          {items.map((item, idx) => (
                            <td
                              key={item.slug}
                              className={cn(
                                MOBILE_DATA_TD_BASE,
                                isColumnHiddenOnMobile(idx) && "hidden md:table-cell",
                              )}
                            >
                              <p className="font-semibold text-tlc-ink">
                                {item.expectedYield || "Chưa đủ dữ liệu"}
                              </p>
                              {item.yieldAssumptions && (
                                <p className="mt-1 text-[11px] leading-relaxed text-tlc-muted">
                                  {item.yieldAssumptions}
                                </p>
                              )}
                            </td>
                          ))}
                        </tr>
                      )}
                    </>
                  )}

                  {/* NHÓM 2: PHÁP LÝ & KIỂM CHỨNG */}
                  <tr id="compare-legal" className="block bg-tlc-surface md:table-row">
                    <td colSpan={items.length + 1} className="block w-full px-4 py-3 md:table-cell">
                      <button
                        type="button"
                        onClick={() => toggleGroup("legal")}
                        className="flex w-full cursor-pointer items-center justify-between text-left text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-ink"
                      >
                        <span>2. Pháp lý &amp; Kiểm chứng</span>
                        {openGroups.legal ? (
                          <ChevronUp className="h-4 w-4 text-tlc-pine" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-tlc-pine" />
                        )}
                      </button>
                    </td>
                  </tr>
                  {openGroups.legal && (
                    <>
                      {showRow(
                        items.map(
                          (i) =>
                            `${i.legalVerifiedCount ?? ""}-${i.legalStatus ?? ""}`,
                        ),
                      ) && (
                        <tr className="grid grid-cols-2 md:table-row">
                          <th
                            scope="row"
                            className={cn(MOBILE_ROW_TH_BASE, "md:font-medium text-tlc-muted")}
                          >
                            Hồ sơ 6 cột mốc pháp lý
                          </th>
                          {items.map((item, idx) => (
                            <td
                              key={item.slug}
                              className={cn(
                                MOBILE_DATA_TD_BASE,
                                isColumnHiddenOnMobile(idx) && "hidden md:table-cell",
                              )}
                            >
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
                            </td>
                          ))}
                        </tr>
                      )}
                      {showRow(items.map((i) => formatDate(i.legalCheckedAt))) && (
                        <tr className="grid grid-cols-2 md:table-row">
                          <th
                            scope="row"
                            className={cn(MOBILE_ROW_TH_BASE, "md:font-medium text-tlc-muted")}
                          >
                            Ngày kiểm tra pháp lý
                          </th>
                          {items.map((item, idx) => (
                            <td
                              key={item.slug}
                              className={cn(
                                MOBILE_DATA_TD_BASE,
                                "tabular-nums text-tlc-body",
                                isColumnHiddenOnMobile(idx) && "hidden md:table-cell",
                              )}
                            >
                              {formatDate(item.legalCheckedAt)}
                            </td>
                          ))}
                        </tr>
                      )}
                    </>
                  )}

                  {/* NHÓM 3: QUY HOẠCH TÒA & MẬT ĐỘ */}
                  <tr id="compare-density" className="block bg-tlc-surface md:table-row">
                    <td colSpan={items.length + 1} className="block w-full px-4 py-3 md:table-cell">
                      <button
                        type="button"
                        onClick={() => toggleGroup("density")}
                        className="flex w-full cursor-pointer items-center justify-between text-left text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-ink"
                      >
                        <span>3. Quy hoạch &amp; Mật độ sống</span>
                        {openGroups.density ? (
                          <ChevronUp className="h-4 w-4 text-tlc-pine" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-tlc-pine" />
                        )}
                      </button>
                    </td>
                  </tr>
                  {openGroups.density && (
                    <>
                      {showRow(
                        items.map(
                          (i) => `${i.zoneCount}-${i.towerCount}-${i.floorsSummary ?? ""}`,
                        ),
                      ) && (
                        <tr className="grid grid-cols-2 md:table-row">
                          <th
                            scope="row"
                            className={cn(MOBILE_ROW_TH_BASE, "md:font-medium text-tlc-muted")}
                          >
                            Phân khu &amp; Quy mô
                          </th>
                          {items.map((item, idx) => (
                            <td
                              key={item.slug}
                              className={cn(
                                MOBILE_DATA_TD_BASE,
                                isColumnHiddenOnMobile(idx) && "hidden md:table-cell",
                              )}
                            >
                              {item.towerCount > 0 ? (
                                <div>
                                  <p className="font-semibold text-tlc-ink">
                                    {item.zoneCount} phân khu ·{" "}
                                    {item.towerCount} tòa/tiểu khu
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
                              )}
                            </td>
                          ))}
                        </tr>
                      )}
                      {showRow(
                        items.map(
                          (i) => `${i.unitDensitySummary ?? ""}-${i.elevatorSummary ?? ""}`,
                        ),
                      ) && (
                        <tr className="grid grid-cols-2 md:table-row">
                          <th
                            scope="row"
                            className={cn(MOBILE_ROW_TH_BASE, "md:font-medium text-tlc-muted")}
                          >
                            Mật độ &amp; Thang máy
                          </th>
                          {items.map((item, idx) => (
                            <td
                              key={item.slug}
                              className={cn(
                                MOBILE_DATA_TD_BASE,
                                isColumnHiddenOnMobile(idx) && "hidden md:table-cell",
                              )}
                            >
                              <p className="font-medium text-tlc-ink">
                                {item.unitDensitySummary || "Chưa công bố mật độ"}
                              </p>
                              <p className="mt-1 text-[11px] text-tlc-muted">
                                {item.elevatorSummary || "Chưa có thông số thang"}
                              </p>
                            </td>
                          ))}
                        </tr>
                      )}
                      {showRow(items.map((i) => i.areaRangeLabel)) && (
                        <tr className="grid grid-cols-2 md:table-row">
                          <th
                            scope="row"
                            className={cn(MOBILE_ROW_TH_BASE, "md:font-medium text-tlc-muted")}
                          >
                            Dải diện tích &amp; Loại hình
                          </th>
                          {items.map((item, idx) => (
                            <td
                              key={item.slug}
                              className={cn(
                                MOBILE_DATA_TD_BASE,
                                isColumnHiddenOnMobile(idx) && "hidden md:table-cell",
                              )}
                            >
                              <p className="font-semibold text-tlc-ink">
                                {item.areaRangeLabel || "Chưa cập nhật"}
                              </p>
                              {item.unitTypes.length > 0 && (
                                <p className="mt-1 text-[11px] text-tlc-muted">
                                  {item.unitTypes.join(" · ")}
                                </p>
                              )}
                            </td>
                          ))}
                        </tr>
                      )}
                    </>
                  )}

                  {/* NHÓM 4: NHẬN ĐỊNH CỐ VẤN */}
                  <tr id="compare-advisor" className="block bg-tlc-surface md:table-row">
                    <td colSpan={items.length + 1} className="block w-full px-4 py-3 md:table-cell">
                      <button
                        type="button"
                        onClick={() => toggleGroup("advisor")}
                        className="flex w-full cursor-pointer items-center justify-between text-left text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-ink"
                      >
                        <span>4. Ưu điểm, Rủi ro &amp; Đối tượng không phù hợp</span>
                        {openGroups.advisor ? (
                          <ChevronUp className="h-4 w-4 text-tlc-pine" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-tlc-pine" />
                        )}
                      </button>
                    </td>
                  </tr>
                  {openGroups.advisor && (
                    <>
                      {showRow(items.map((i) => i.investmentTarget)) && (
                        <tr className="grid grid-cols-2 md:table-row">
                          <th
                            scope="row"
                            className={cn(MOBILE_ROW_TH_BASE, "md:font-medium text-tlc-muted")}
                          >
                            Mục tiêu phù hợp
                          </th>
                          {items.map((item, idx) => (
                            <td
                              key={item.slug}
                              className={cn(
                                MOBILE_DATA_TD_BASE,
                                "text-tlc-body",
                                isColumnHiddenOnMobile(idx) && "hidden md:table-cell",
                              )}
                            >
                              {item.investmentTarget || "Đang cập nhật"}
                            </td>
                          ))}
                        </tr>
                      )}
                      {showRow(items.map((i) => i.pros.join("|"))) && (
                        <tr className="grid grid-cols-2 md:table-row">
                          <th
                            scope="row"
                            className={cn(MOBILE_ROW_TH_BASE, "font-semibold text-tlc-safe")}
                          >
                            Ưu điểm nổi bật
                          </th>
                          {items.map((item, idx) => (
                            <td
                              key={item.slug}
                              className={cn(
                                MOBILE_DATA_TD_BASE,
                                "align-top",
                                isColumnHiddenOnMobile(idx) && "hidden md:table-cell",
                              )}
                            >
                              {item.pros.length > 0 ? (
                                <ul className="space-y-1.5 text-tlc-body">
                                  {item.pros.map((pro) => (
                                    <li key={pro}>• {pro}</li>
                                  ))}
                                </ul>
                              ) : (
                                <span className="italic text-tlc-muted">
                                  Chưa có dữ liệu
                                </span>
                              )}
                            </td>
                          ))}
                        </tr>
                      )}
                      {showRow(items.map((i) => i.cons.join("|"))) && (
                        <tr className="grid grid-cols-2 md:table-row">
                          <th
                            scope="row"
                            className={cn(MOBILE_ROW_TH_BASE, "font-semibold text-tlc-warn")}
                          >
                            Lưu ý rủi ro
                          </th>
                          {items.map((item, idx) => (
                            <td
                              key={item.slug}
                              className={cn(
                                MOBILE_DATA_TD_BASE,
                                "align-top",
                                isColumnHiddenOnMobile(idx) && "hidden md:table-cell",
                              )}
                            >
                              {item.cons.length > 0 ? (
                                <ul className="space-y-1.5 text-tlc-body">
                                  {item.cons.map((con) => (
                                    <li key={con}>• {con}</li>
                                  ))}
                                </ul>
                              ) : (
                                <span className="italic text-tlc-muted">
                                  Chưa có dữ liệu
                                </span>
                              )}
                            </td>
                          ))}
                        </tr>
                      )}
                      {showRow(items.map((i) => i.notSuitableFor.join("|"))) && (
                        <tr className="grid grid-cols-2 md:table-row">
                          <th
                            scope="row"
                            className={cn(MOBILE_ROW_TH_BASE, "font-semibold text-tlc-risk")}
                          >
                            <span className="inline-flex items-center gap-1.5">
                              <ShieldAlert
                                className="h-3.5 w-3.5 shrink-0"
                                aria-hidden="true"
                              />
                              Không phù hợp nếu
                            </span>
                          </th>
                          {items.map((item, idx) => (
                            <td
                              key={item.slug}
                              className={cn(
                                MOBILE_DATA_TD_BASE,
                                "bg-tlc-risk-bg/60 align-top",
                                isColumnHiddenOnMobile(idx) && "hidden md:table-cell",
                              )}
                            >
                              {item.notSuitableFor.length > 0 ? (
                                <ul className="space-y-1.5 text-tlc-ink">
                                  {item.notSuitableFor.map((note) => (
                                    <li key={note}>• {note}</li>
                                  ))}
                                </ul>
                              ) : (
                                <span className="italic text-tlc-muted">
                                  Chưa bổ sung tiêu chí loại trừ
                                </span>
                              )}
                            </td>
                          ))}
                        </tr>
                      )}
                      <tr className="grid grid-cols-2 md:table-row">
                        <th
                          scope="row"
                          className={cn(MOBILE_ROW_TH_BASE, "md:font-medium text-tlc-muted")}
                        >
                          Hồ sơ chi tiết
                        </th>
                        {items.map((item, idx) => (
                          <td
                            key={item.slug}
                            className={cn(
                              MOBILE_DATA_TD_BASE,
                              isColumnHiddenOnMobile(idx) && "hidden md:table-cell",
                            )}
                          >
                            <Link
                              href={`/projects/${item.slug}`}
                              className="font-semibold text-tlc-pine hover:underline"
                            >
                              Xem phân tích &amp; dòng tiền →
                            </Link>
                          </td>
                        ))}
                      </tr>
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
