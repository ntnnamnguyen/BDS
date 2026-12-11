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
  Scale,
  ShieldAlert,
  X,
} from "lucide-react";

import { MockDataBadge } from "@/components/ui/mock-data-badge";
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
import { getProjectImageSource } from "@/features/projects/image";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";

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

function formatDate(value: string | null | undefined): string {
  if (!value) return "Chưa cập nhật";
  const parsed = new Date(value);
  if (Number.isNaN(parsed.getTime())) return "Chưa cập nhật";
  return new Intl.DateTimeFormat("vi-VN", {
    dateStyle: "medium",
    timeZone: "Asia/Ho_Chi_Minh",
  }).format(parsed);
}

function formatMillionPerSqm(value: number): string {
  const millions = value / 1_000_000;
  return `${millions.toFixed(1).replace(/\.0$/, "")} tr/m²`;
}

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

  const remainingOptions = availableProjects.filter(
    (option) => !items.some((item) => item.slug === option.slug),
  );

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

  return (
    <main className="min-h-screen bg-luxury-base pt-28 pb-24">
      <div className="container mx-auto px-6">
        <nav aria-label="Breadcrumb" className="mb-8 text-xs text-luxury-stone">
          <ol className="flex flex-wrap items-center gap-2">
            <li>
              <Link href="/" className="hover:text-luxury-ink">
                Trang chủ
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li>
              <Link href="/projects" className="hover:text-luxury-ink">
                Dự án
              </Link>
            </li>
            <li aria-hidden="true">/</li>
            <li aria-current="page" className="text-luxury-ink">
              So sánh dự án
            </li>
          </ol>
        </nav>

        <header className="flex flex-col gap-6 border-b border-luxury-taupe/40 pb-10 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl space-y-3">
            <div className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.28em] text-luxury-bronze">
              <Scale className="h-3.5 w-3.5" aria-hidden="true" />
              <span>Đối chiếu trực diện tối đa {MAX_COMPARE_PROJECTS} dự án</span>
            </div>
            <h1 className="font-serif text-4xl font-light text-luxury-ink md:text-5xl">
              Bảng So sánh Dự án &amp; Định vị Giá
            </h1>
            {showMockData && (
              <MockDataBadge className="border-amber-700/30 bg-amber-50 text-amber-800" />
            )}
            <p className="font-sans text-sm leading-relaxed text-luxury-stone">
              Tổng hợp dữ liệu trực tiếp từ hồ sơ thẩm định từng dự án: đơn giá
              tham chiếu, mức độ hoàn thiện 6 cột mốc pháp lý, mật độ vận hành
              tòa tháp và tiêu chí loại trừ khách quan.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            <Link
              href="/projects"
              className="inline-flex items-center gap-2 border border-luxury-taupe px-4 py-2.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-luxury-ink hover:border-luxury-bronze"
            >
              <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
              Quay lại danh mục
            </Link>
            {items.length >= 2 && (
              <PrivateContactFormClient
                mockConfig={leadMockConfig}
                sourcePath="/projects/compare"
                interestData={interestData}
                scenarioSummary={scenarioSummary}
                defaultMessage={`Tôi đang đặt ${items.map((i) => i.name).join(", ")} lên bàn cân và muốn nhận phân tích đối chiếu chuyên sâu.`}
                triggerLabel={`Nhờ cố vấn phân tích chọn 1 trong ${items.length} dự án này`}
                triggerVariant="primary"
              />
            )}
          </div>
        </header>

        {/* Thanh chọn / thêm bớt dự án đang so sánh */}
        <section
          aria-label="Quản lý danh sách dự án so sánh"
          className="mt-8 flex flex-wrap items-center justify-between gap-4 border border-luxury-taupe/35 bg-white/60 p-5"
        >
          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-[10px] font-semibold uppercase tracking-widest text-luxury-stone">
              Đang đối chiếu ({items.length}/{MAX_COMPARE_PROJECTS}):
            </span>
            {items.map((item) => (
              <span
                key={item.slug}
                className="inline-flex items-center gap-2 border border-luxury-ink/20 bg-white px-3 py-1.5 text-xs font-medium text-luxury-ink"
              >
                {item.name}
                <button
                  type="button"
                  onClick={() => handleRemoveSlug(item.slug)}
                  aria-label={`Bỏ ${item.name}`}
                  className="text-luxury-stone hover:text-luxury-ink cursor-pointer"
                >
                  <X className="h-3.5 w-3.5" aria-hidden="true" />
                </button>
              </span>
            ))}
            {items.length === 0 && (
              <span className="text-xs italic text-luxury-stone">
                {remainingOptions.length >= 2
                  ? "Chưa chọn dự án nào. Chọn ít nhất 2 dự án bên cạnh để bắt đầu."
                  : "Hiện chưa có đủ dự án đã xuất bản trong danh mục để đối chiếu."}
              </span>
            )}
          </div>

          {items.length < MAX_COMPARE_PROJECTS && remainingOptions.length > 0 && (
            <div className="flex items-center gap-2">
              <select
                aria-label="Chọn dự án thêm vào bảng so sánh"
                value={pickerSlug}
                onChange={(e) => setPickerSlug(e.target.value)}
                className="h-9 border border-luxury-taupe bg-white px-3 text-xs text-luxury-ink focus:border-luxury-bronze focus:outline-none"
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
                className="inline-flex h-9 items-center gap-1 bg-luxury-ink px-4 text-[10px] font-semibold uppercase tracking-widest text-white hover:bg-luxury-bronze disabled:opacity-40 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" aria-hidden="true" />
                Thêm
              </button>
            </div>
          )}
        </section>

        {items.length < 2 ? (
          <section className="mt-12 border border-luxury-taupe/35 bg-white p-10 text-center space-y-5">
            <h2 className="font-serif text-2xl text-luxury-ink">
              {remainingOptions.length === 0 && items.length === 0
                ? "Chưa có dữ liệu dự án đã xuất bản để so sánh"
                : items.length === 0
                  ? "Chọn từ 2 đến 3 dự án để đối chiếu song song"
                  : `Đã chọn "${items[0]?.name}". Hãy thêm ít nhất 1 dự án nữa để bắt đầu so sánh.`}
            </h2>
            <p className="mx-auto max-w-xl text-sm text-luxury-stone">
              {remainingOptions.length > 0
                ? 'Anh/chị có thể chọn trực tiếp từ danh sách phía trên hoặc quay lại danh mục dự án và nhấn nút "So sánh" trên từng thẻ dự án.'
                : "Vui lòng quay lại danh mục dự án hoặc xuất bản thêm dự án trong Admin."}
            </p>
            <div className="flex flex-wrap justify-center gap-3 pt-2">
              {remainingOptions.slice(0, 4).map((opt) => (
                <button
                  key={opt.slug}
                  type="button"
                  onClick={() => handleAddSlug(opt.slug)}
                  className="inline-flex items-center gap-1.5 border border-luxury-taupe bg-[#FAF9F6] px-4 py-2 text-xs font-medium text-luxury-ink hover:border-luxury-bronze cursor-pointer"
                >
                  <Plus className="h-3.5 w-3.5 text-luxury-bronze" aria-hidden="true" />
                  {opt.name}
                </button>
              ))}
            </div>
          </section>
        ) : (
          <div className="mt-10 space-y-8">
            {/* Thanh nhảy nhanh & định vị giá trung bình nhóm */}
            <div className="flex flex-wrap items-center justify-between gap-4 border-y border-luxury-taupe/30 py-4">
              <div className="flex flex-wrap items-center gap-2 text-[10px] font-semibold uppercase tracking-widest">
                <a
                  href="#compare-pricing"
                  className="border border-luxury-taupe/50 bg-white px-3 py-1.5 text-luxury-ink hover:border-luxury-bronze"
                >
                  1. Định giá &amp; Lợi suất
                </a>
                <a
                  href="#compare-legal"
                  className="border border-luxury-taupe/50 bg-white px-3 py-1.5 text-luxury-ink hover:border-luxury-bronze"
                >
                  2. Pháp lý &amp; Kiểm chứng
                </a>
                <a
                  href="#compare-density"
                  className="border border-luxury-taupe/50 bg-white px-3 py-1.5 text-luxury-ink hover:border-luxury-bronze"
                >
                  3. Quy hoạch Tòa &amp; Mật độ
                </a>
                <a
                  href="#compare-advisor"
                  className="border border-luxury-taupe/50 bg-white px-3 py-1.5 text-luxury-ink hover:border-luxury-bronze"
                >
                  4. Ưu / Nhược &amp; Loại trừ
                </a>
              </div>

              {benchmark.averagePricePerSqm !== null && (
                <p className="text-xs text-luxury-stone">
                  Đơn giá tham chiếu trung bình nhóm đang so:{" "}
                  <strong className="text-luxury-ink">
                    {formatVND(benchmark.averagePricePerSqm)}/m²
                  </strong>{" "}
                  ({benchmark.itemsWithPriceCount}/{items.length} dự án có dữ liệu)
                </p>
              )}
            </div>

            {/* Bảng ma trận so sánh (sticky project header trên desktop + sticky cột tiêu chí) */}
            <div className="overflow-x-auto lg:overflow-x-visible border border-luxury-taupe/35 bg-white">
              <table className="w-full border-collapse text-left lg:table-fixed">
                <thead className="border-b border-luxury-taupe/40 bg-[#FAF9F6] lg:sticky lg:top-20 lg:z-30 lg:bg-[#FAF9F6]/95 lg:backdrop-blur-md">
                  <tr>
                    <th className="sticky left-0 z-20 w-48 min-w-[160px] border-r border-luxury-taupe/30 bg-[#FAF9F6] p-4 align-bottom lg:w-52">
                      <span className="text-[10px] font-semibold uppercase tracking-[0.2em] text-luxury-bronze">
                        Tiêu chí đối chiếu
                      </span>
                    </th>
                    {items.map((item) => (
                      <th
                        key={item.slug}
                        className="min-w-[210px] border-r border-luxury-taupe/20 p-4 align-top last:border-r-0 lg:min-w-0"
                      >
                        <div className="flex items-start gap-3">
                          <div className="relative h-12 w-12 shrink-0 overflow-hidden bg-luxury-taupe">
                            <Image
                              src={getProjectImageSource(item.thumbnailUrl)}
                              alt={item.name}
                              fill
                              sizes="48px"
                              className="object-cover"
                            />
                          </div>
                          <div className="min-w-0 flex-1 space-y-1">
                            <p className="text-[10px] uppercase tracking-widest text-luxury-stone truncate">
                              {item.location || "Hà Nội"}
                            </p>
                            <Link
                              href={`/projects/${item.slug}`}
                              className="block break-words font-serif text-base font-medium text-luxury-ink hover:text-luxury-bronze lg:text-lg"
                            >
                              {item.name}
                            </Link>
                            <span className="inline-block border border-luxury-taupe/40 bg-white px-2 py-0.5 text-[9px] font-semibold uppercase tracking-widest text-luxury-stone">
                              {item.salesStatusLabel}
                            </span>
                          </div>
                        </div>
                      </th>
                    ))}
                  </tr>
                </thead>

                <tbody className="divide-y divide-luxury-taupe/25 text-xs text-luxury-ink">
                  {/* NHÓM 1: ĐỊNH GIÁ & LỢI SUẤT */}
                  <tr id="compare-pricing" className="bg-[#F6F1EA]/70">
                    <td colSpan={items.length + 1} className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleGroup("pricing")}
                        className="flex w-full items-center justify-between text-left text-[11px] font-semibold uppercase tracking-[0.2em] text-luxury-ink cursor-pointer"
                      >
                        <span>1. Định giá &amp; Lợi suất</span>
                        {openGroups.pricing ? (
                          <ChevronUp className="h-4 w-4 text-luxury-bronze" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-luxury-bronze" />
                        )}
                      </button>
                    </td>
                  </tr>
                  {openGroups.pricing && (
                    <>
                      <tr>
                        <th scope="row" className="sticky left-0 z-10 border-r border-luxury-taupe/25 bg-white p-4 font-medium text-luxury-stone">
                          Khoảng giá công bố
                        </th>
                        {items.map((item) => (
                          <td key={item.slug} className="border-r border-luxury-taupe/15 p-4 last:border-r-0">
                            <p className="font-serif text-base text-luxury-ink">
                              {item.priceRange || "Chưa đủ dữ liệu"}
                            </p>
                            <p className="mt-1 text-[11px] text-luxury-stone">
                              Cập nhật: {formatDate(item.priceAsOf)}
                            </p>
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <th scope="row" className="sticky left-0 z-10 border-r border-luxury-taupe/25 bg-white p-4 font-medium text-luxury-stone">
                          Đơn giá tham chiếu (từ Mặt bằng)
                        </th>
                        {items.map((item) => {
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
                            <td key={item.slug} className="border-r border-luxury-taupe/15 p-4 last:border-r-0">
                              {item.referencePricePerSqm ? (
                                <div className="space-y-2">
                                  <div className="flex items-baseline justify-between gap-2">
                                    <span className="font-semibold text-luxury-ink">
                                      {formatMillionPerSqm(item.referencePricePerSqm)}
                                    </span>
                                    {deltaPct !== null && (
                                      <span
                                        className={`text-[10px] font-semibold ${
                                          deltaPct > 0
                                            ? "text-amber-800"
                                            : deltaPct < 0
                                              ? "text-emerald-800"
                                              : "text-luxury-stone"
                                        }`}
                                      >
                                        {deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`} vs TB
                                      </span>
                                    )}
                                  </div>
                                  <div className="h-2 w-full bg-[#EFEAE1]">
                                    <div
                                      className="h-full bg-luxury-bronze"
                                      style={{ width: `${barWidth}%` }}
                                    />
                                  </div>
                                  {item.pricePerSqmRange &&
                                    item.pricePerSqmRange.min !==
                                      item.pricePerSqmRange.max && (
                                      <p className="text-[11px] text-luxury-stone">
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
                                <span className="italic text-luxury-stone">
                                  Chưa gán đơn giá theo căn
                                </span>
                              )}
                            </td>
                          );
                        })}
                      </tr>
                      <tr>
                        <th scope="row" className="sticky left-0 z-10 border-r border-luxury-taupe/25 bg-white p-4 font-medium text-luxury-stone">
                          Lợi suất thuê dự kiến
                        </th>
                        {items.map((item) => (
                          <td key={item.slug} className="border-r border-luxury-taupe/15 p-4 last:border-r-0">
                            <p className="font-semibold text-luxury-ink">
                              {item.expectedYield || "Chưa đủ dữ liệu"}
                            </p>
                            {item.yieldAssumptions && (
                              <p className="mt-1 text-[11px] leading-relaxed text-luxury-stone">
                                {item.yieldAssumptions}
                              </p>
                            )}
                          </td>
                        ))}
                      </tr>
                    </>
                  )}

                  {/* NHÓM 2: PHÁP LÝ & KIỂM CHỨNG */}
                  <tr id="compare-legal" className="bg-[#F6F1EA]/70">
                    <td colSpan={items.length + 1} className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleGroup("legal")}
                        className="flex w-full items-center justify-between text-left text-[11px] font-semibold uppercase tracking-[0.2em] text-luxury-ink cursor-pointer"
                      >
                        <span>2. Pháp lý &amp; Kiểm chứng</span>
                        {openGroups.legal ? (
                          <ChevronUp className="h-4 w-4 text-luxury-bronze" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-luxury-bronze" />
                        )}
                      </button>
                    </td>
                  </tr>
                  {openGroups.legal && (
                    <>
                      <tr>
                        <th scope="row" className="sticky left-0 z-10 border-r border-luxury-taupe/25 bg-white p-4 font-medium text-luxury-stone">
                          Hồ sơ 6 cột mốc pháp lý
                        </th>
                        {items.map((item) => (
                          <td key={item.slug} className="border-r border-luxury-taupe/15 p-4 last:border-r-0">
                            {item.legalVerifiedCount !== null &&
                            item.legalApplicableCount !== null ? (
                              <div className="space-y-2">
                                <p className="font-semibold text-emerald-900">
                                  {item.legalVerifiedCount}/{item.legalApplicableCount}{" "}
                                  cột mốc đã xác minh
                                </p>
                                <div className="h-2 w-full bg-[#EFEAE1]">
                                  <div
                                    className="h-full bg-emerald-800"
                                    style={{
                                      width: `${item.legalCompletionPercent ?? 0}%`,
                                    }}
                                  />
                                </div>
                              </div>
                            ) : (
                              <span className="inline-block border border-luxury-taupe/40 bg-[#FAF9F6] px-2.5 py-1 text-[10px] uppercase tracking-wider text-luxury-stone">
                                Đang chuẩn hóa 6 mốc
                              </span>
                            )}
                            <p className="mt-2 text-[11px] text-luxury-stone">
                              {item.legalStatus || "Chưa xác minh"}
                            </p>
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <th scope="row" className="sticky left-0 z-10 border-r border-luxury-taupe/25 bg-white p-4 font-medium text-luxury-stone">
                          Ngày kiểm tra pháp lý
                        </th>
                        {items.map((item) => (
                          <td key={item.slug} className="border-r border-luxury-taupe/15 p-4 last:border-r-0">
                            {formatDate(item.legalCheckedAt)}
                          </td>
                        ))}
                      </tr>
                    </>
                  )}

                  {/* NHÓM 3: QUY HOẠCH TÒA & MẬT ĐỘ SỐNG */}
                  <tr id="compare-density" className="bg-[#F6F1EA]/70">
                    <td colSpan={items.length + 1} className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleGroup("density")}
                        className="flex w-full items-center justify-between text-left text-[11px] font-semibold uppercase tracking-[0.2em] text-luxury-ink cursor-pointer"
                      >
                        <span>3. Quy hoạch Tòa &amp; Mật độ sống</span>
                        {openGroups.density ? (
                          <ChevronUp className="h-4 w-4 text-luxury-bronze" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-luxury-bronze" />
                        )}
                      </button>
                    </td>
                  </tr>
                  {openGroups.density && (
                    <>
                      <tr>
                        <th scope="row" className="sticky left-0 z-10 border-r border-luxury-taupe/25 bg-white p-4 font-medium text-luxury-stone">
                          Phân khu &amp; Số tòa tháp
                        </th>
                        {items.map((item) => (
                          <td key={item.slug} className="border-r border-luxury-taupe/15 p-4 last:border-r-0">
                            {item.towerCount > 0 ? (
                              <div>
                                <p className="font-semibold text-luxury-ink">
                                  {item.zoneCount} phân khu · {item.towerCount} tòa/tiểu khu
                                </p>
                                {item.floorsSummary && (
                                  <p className="mt-1 text-[11px] text-luxury-stone">
                                    {item.floorsSummary}
                                  </p>
                                )}
                              </div>
                            ) : (
                              <span className="italic text-luxury-stone">
                                Chưa có dữ liệu mặt bằng tòa
                              </span>
                            )}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <th scope="row" className="sticky left-0 z-10 border-r border-luxury-taupe/25 bg-white p-4 font-medium text-luxury-stone">
                          Mật độ căn / sàn &amp; Thang máy
                        </th>
                        {items.map((item) => (
                          <td key={item.slug} className="border-r border-luxury-taupe/15 p-4 last:border-r-0">
                            <p className="font-medium text-luxury-ink">
                              {item.unitDensitySummary || "Chưa công bố mật độ"}
                            </p>
                            <p className="mt-1 text-[11px] text-luxury-stone">
                              {item.elevatorSummary || "Chưa có thông số thang máy"}
                            </p>
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <th scope="row" className="sticky left-0 z-10 border-r border-luxury-taupe/25 bg-white p-4 font-medium text-luxury-stone">
                          Dải diện tích &amp; Loại hình
                        </th>
                        {items.map((item) => (
                          <td key={item.slug} className="border-r border-luxury-taupe/15 p-4 last:border-r-0">
                            <p className="font-semibold text-luxury-ink">
                              {item.areaRangeLabel || "Chưa cập nhật"}
                            </p>
                            {item.unitTypes.length > 0 && (
                              <p className="mt-1 text-[11px] text-luxury-stone">
                                {item.unitTypes.join(" · ")}
                              </p>
                            )}
                          </td>
                        ))}
                      </tr>
                    </>
                  )}

                  {/* NHÓM 4: NHẬN ĐỊNH CỐ VẤN */}
                  <tr id="compare-advisor" className="bg-[#F6F1EA]/70">
                    <td colSpan={items.length + 1} className="px-5 py-3">
                      <button
                        type="button"
                        onClick={() => toggleGroup("advisor")}
                        className="flex w-full items-center justify-between text-left text-[11px] font-semibold uppercase tracking-[0.2em] text-luxury-ink cursor-pointer"
                      >
                        <span>4. Ưu điểm, Rủi ro &amp; Đối tượng không phù hợp</span>
                        {openGroups.advisor ? (
                          <ChevronUp className="h-4 w-4 text-luxury-bronze" />
                        ) : (
                          <ChevronDown className="h-4 w-4 text-luxury-bronze" />
                        )}
                      </button>
                    </td>
                  </tr>
                  {openGroups.advisor && (
                    <>
                      <tr>
                        <th scope="row" className="sticky left-0 z-10 border-r border-luxury-taupe/25 bg-white p-4 font-medium text-luxury-stone">
                          Mục tiêu phù hợp
                        </th>
                        {items.map((item) => (
                          <td key={item.slug} className="border-r border-luxury-taupe/15 p-4 last:border-r-0">
                            {item.investmentTarget || "Đang cập nhật"}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <th scope="row" className="sticky left-0 z-10 border-r border-luxury-taupe/25 bg-white p-4 font-medium text-emerald-900">
                          Ưu điểm nổi bật
                        </th>
                        {items.map((item) => (
                          <td key={item.slug} className="border-r border-luxury-taupe/15 p-4 align-top last:border-r-0">
                            {item.pros.length > 0 ? (
                              <ul className="space-y-1.5">
                                {item.pros.map((pro) => (
                                  <li key={pro}>• {pro}</li>
                                ))}
                              </ul>
                            ) : (
                              <span className="italic text-luxury-stone">
                                Chưa có dữ liệu
                              </span>
                            )}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <th scope="row" className="sticky left-0 z-10 border-r border-luxury-taupe/25 bg-white p-4 font-medium text-rose-900">
                          Lưu ý rủi ro
                        </th>
                        {items.map((item) => (
                          <td key={item.slug} className="border-r border-luxury-taupe/15 p-4 align-top last:border-r-0">
                            {item.cons.length > 0 ? (
                              <ul className="space-y-1.5">
                                {item.cons.map((con) => (
                                  <li key={con}>• {con}</li>
                                ))}
                              </ul>
                            ) : (
                              <span className="italic text-luxury-stone">
                                Chưa có dữ liệu
                              </span>
                            )}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <th scope="row" className="sticky left-0 z-10 border-r border-luxury-taupe/25 bg-white p-4 font-medium text-luxury-ink">
                          <span className="inline-flex items-center gap-1.5">
                            <ShieldAlert
                              className="h-3.5 w-3.5 text-luxury-bronze"
                              aria-hidden="true"
                            />
                            Không phù hợp với
                          </span>
                        </th>
                        {items.map((item) => (
                          <td key={item.slug} className="border-r border-luxury-taupe/15 bg-[#FAF9F6]/70 p-4 align-top last:border-r-0">
                            {item.notSuitableFor.length > 0 ? (
                              <ul className="space-y-1.5 text-luxury-ink/85">
                                {item.notSuitableFor.map((note) => (
                                  <li key={note}>• {note}</li>
                                ))}
                              </ul>
                            ) : (
                              <span className="italic text-luxury-stone">
                                Chưa bổ sung tiêu chí loại trừ
                              </span>
                            )}
                          </td>
                        ))}
                      </tr>
                      <tr>
                        <th scope="row" className="sticky left-0 z-10 border-r border-luxury-taupe/25 bg-white p-4 font-medium text-luxury-stone">
                          Hồ sơ chi tiết
                        </th>
                        {items.map((item) => (
                          <td key={item.slug} className="border-r border-luxury-taupe/15 p-4 last:border-r-0">
                            <Link
                              href={`/projects/${item.slug}`}
                              className="inline-block border-b border-luxury-bronze pb-0.5 text-[11px] font-semibold uppercase tracking-widest text-luxury-bronze hover:text-luxury-ink"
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

            <div className="flex flex-wrap items-center justify-between gap-4 border border-luxury-bronze/25 bg-white p-6 md:p-8">
              <div className="max-w-xl space-y-1">
                <h2 className="font-serif text-2xl text-luxury-ink">
                  Cần cố vấn đối chiếu chuyên sâu theo khẩu vị vốn của anh/chị?
                </h2>
                <p className="text-xs leading-relaxed text-luxury-stone">
                  Gửi trực tiếp danh sách {items.length} dự án đang đặt lên bàn cân
                  để nhận bảng phân tích dòng tiền, pháp lý và điểm rơi thanh khoản.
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
