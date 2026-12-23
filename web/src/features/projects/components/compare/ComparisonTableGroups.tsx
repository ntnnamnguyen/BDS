"use client";

import { ResponsiveImage } from "@/components/ui/responsive-image";
import Link from "next/link";
import { ChevronDown, ShieldAlert } from "lucide-react";

import type {
  ProjectComparisonBenchmark,
  ProjectComparisonItem,
} from "@/features/projects/compare";
import { ProductTypeBadge } from "@/features/projects/components/ProductTypeBadge";
import {
  ComparisonDataRow,
  ComparisonGroupHeaderRow,
  formatMillionPerSqm,
  hasRowDifference,
  type AvailableCompareOption,
  type GroupKey,
} from "@/features/projects/components/compare/ComparisonTablePrimitives";
import { getProjectImageSource } from "@/features/projects/image";
import { formatViDate } from "@/lib/format";
import { cn } from "@/lib/utils";

interface ComparisonTableGroupsProps {
  items: readonly ProjectComparisonItem[];
  benchmark: ProjectComparisonBenchmark;
  availableProjects: readonly AvailableCompareOption[];
  openGroups: Record<GroupKey, boolean>;
  onlyDifferences: boolean;
  isColumnHiddenOnMobile: (index: number) => boolean;
  onToggleGroup: (key: GroupKey) => void;
  onReplaceSlug: (oldSlug: string, newSlug: string) => void;
}

/** Side-by-side comparison matrix table covering pricing, legal, density, and advisor notes. */
export function ComparisonTableGroups({
  items,
  benchmark,
  availableProjects,
  openGroups,
  onlyDifferences,
  isColumnHiddenOnMobile,
  onToggleGroup,
  onReplaceSlug,
}: ComparisonTableGroupsProps) {
  const showRow = (values: readonly (string | null | undefined)[]) =>
    !onlyDifferences || hasRowDifference(values);
  const mobileGridColsClass =
    items.length === 1 ? "grid-cols-1" : "grid-cols-2";

  return (
    <div className="overflow-x-clip rounded-none border border-tlc-border bg-tlc-elevated dark:bg-tlc-surface">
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
              <span className="font-sans text-xs font-semibold text-tlc-pine">
                Tiêu chí thẩm định
              </span>
            </th>
            {items.map((item, columnIndex) => {
              const switchOptions = availableProjects.filter(
                (option) =>
                  option.slug === item.slug ||
                  !items.some((other) => other.slug === option.slug),
              );
              return (
                <th
                  key={item.slug}
                  role="columnheader"
                  scope="col"
                  className={cn(
                    "block min-w-0 border-r border-tlc-border p-2.5 align-top last:border-r-0 md:table-cell md:p-3.5",
                    isColumnHiddenOnMobile(columnIndex) &&
                      "hidden md:table-cell",
                  )}
                >
                  <div className="space-y-1.5 md:space-y-2.5">
                    <div className="flex items-start gap-2.5">
                      <div className="relative hidden h-11 w-11 shrink-0 overflow-hidden rounded-none bg-tlc-media sm:block">
                        <ResponsiveImage
                          src={getProjectImageSource(item.thumbnailUrl)}
                          alt={item.name}
                          preset="thumb"
                          fill
                          sizes="44px"
                          className="rounded-none object-cover"
                        />
                      </div>
                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex flex-wrap items-center gap-1.5">
                          <ProductTypeBadge
                            productType={item.productType}
                            className="px-2 py-0.5"
                          />
                          <span className="min-w-0 break-words text-[11px] text-tlc-muted">
                            {item.salesStatusLabel}
                          </span>
                        </div>
                        <Link
                          href={`/projects/${item.slug}`}
                          className="block min-w-0 break-words font-heading text-sm font-medium text-tlc-ink hover:text-tlc-pine sm:text-base"
                        >
                          {item.name}
                        </Link>
                      </div>
                    </div>

                    {switchOptions.length > 1 && (
                      <div className="relative min-w-0">
                        <select
                          aria-label={`Đổi dự án ở cột ${item.name}`}
                          value={item.slug}
                          onChange={(event) =>
                            onReplaceSlug(item.slug, event.target.value)
                          }
                          className="min-h-8 w-full min-w-0 appearance-none rounded-[4px] border border-tlc-border bg-tlc-canvas py-1.5 pl-2 pr-8 text-[11px] font-medium leading-4 text-tlc-body focus:border-tlc-pine focus:outline-none"
                        >
                          {switchOptions.map((option) => (
                            <option key={option.slug} value={option.slug}>
                              {option.slug === item.slug
                                ? `Đổi dự án: ${option.name}`
                                : `→ Chuyển sang: ${option.name}`}
                            </option>
                          ))}
                        </select>
                        <ChevronDown
                          className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-tlc-muted"
                          aria-hidden="true"
                        />
                      </div>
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
          <ComparisonGroupHeaderRow
            id="compare-pricing"
            title="1. Định giá & Lợi suất"
            colSpan={items.length + 1}
            isOpen={openGroups.pricing}
            onToggle={() => onToggleGroup("pricing")}
          />
          {openGroups.pricing && (
            <>
              {showRow(items.map((item) => item.priceRange)) && (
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
                        Cập nhật: {formatViDate(item.priceAsOf)}
                      </p>
                    </>
                  )}
                />
              )}
              {showRow(
                items.map((item) =>
                  item.referencePricePerSqm
                    ? String(item.referencePricePerSqm)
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
                      item.referencePricePerSqm && benchmark.averagePricePerSqm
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
                            {formatMillionPerSqm(item.referencePricePerSqm)}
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
                              {deltaPct > 0 ? `+${deltaPct}%` : `${deltaPct}%`}{" "}
                              vs TB
                            </span>
                          )}
                        </div>
                        <div className="h-[3px] w-full overflow-hidden rounded-none bg-tlc-subtle">
                          <div
                            className="h-full rounded-none bg-tlc-pine"
                            style={{ width: `${barWidth}%` }}
                          />
                        </div>
                        {item.pricePerSqmRange &&
                          item.pricePerSqmRange.min !==
                            item.pricePerSqmRange.max && (
                            <p className="text-[11px] tabular-nums text-tlc-muted">
                              Biên độ:{" "}
                              {formatMillionPerSqm(item.pricePerSqmRange.min)} –{" "}
                              {formatMillionPerSqm(item.pricePerSqmRange.max)}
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
              {showRow(items.map((item) => item.expectedYield)) && (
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

          <ComparisonGroupHeaderRow
            id="compare-legal"
            title="2. Pháp lý & Kiểm chứng"
            colSpan={items.length + 1}
            isOpen={openGroups.legal}
            onToggle={() => onToggleGroup("legal")}
          />
          {openGroups.legal && (
            <>
              {showRow(
                items.map(
                  (item) =>
                    `${item.legalVerifiedCount ?? ""}-${item.legalStatus ?? ""}`,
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
                            {item.legalApplicableCount} cột mốc đã xác minh
                          </p>
                          <div className="h-[3px] w-full overflow-hidden rounded-none bg-tlc-subtle">
                            <div
                              className="h-full rounded-none bg-tlc-safe"
                              style={{
                                width: `${item.legalCompletionPercent ?? 0}%`,
                              }}
                            />
                          </div>
                        </div>
                      ) : (
                        <span className="inline-block rounded-[4px] border border-tlc-border bg-tlc-surface px-2 py-0.5 text-[11px] font-medium text-tlc-muted">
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
              {showRow(
                items.map((item) => formatViDate(item.legalCheckedAt)),
              ) && (
                <ComparisonDataRow
                  label="Ngày kiểm tra pháp lý"
                  labelClassName="md:font-medium text-tlc-muted"
                  cellClassName="tabular-nums text-tlc-body"
                  items={items}
                  isColumnHiddenOnMobile={isColumnHiddenOnMobile}
                  renderCell={(item) => formatViDate(item.legalCheckedAt)}
                />
              )}
            </>
          )}

          <ComparisonGroupHeaderRow
            id="compare-density"
            title="3. Quy hoạch & Mật độ sống"
            colSpan={items.length + 1}
            isOpen={openGroups.density}
            onToggle={() => onToggleGroup("density")}
          />
          {openGroups.density && (
            <>
              {showRow(
                items.map(
                  (item) =>
                    `${item.zoneCount}-${item.towerCount}-${item.floorsSummary ?? ""}`,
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
                  (item) =>
                    `${item.unitDensitySummary ?? ""}-${item.elevatorSummary ?? ""}`,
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
              {showRow(items.map((item) => item.areaRangeLabel)) && (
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

          <ComparisonGroupHeaderRow
            id="compare-advisor"
            title="4. Ưu điểm, Rủi ro & Đối tượng không phù hợp"
            colSpan={items.length + 1}
            isOpen={openGroups.advisor}
            onToggle={() => onToggleGroup("advisor")}
          />
          {openGroups.advisor && (
            <>
              {showRow(items.map((item) => item.investmentTarget)) && (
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
              {showRow(items.map((item) => item.pros.join("|"))) && (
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
              {showRow(items.map((item) => item.cons.join("|"))) && (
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
              {showRow(items.map((item) => item.notSuitableFor.join("|"))) && (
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
  );
}
