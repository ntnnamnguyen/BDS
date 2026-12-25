"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";

import type {
  ProjectComparisonBenchmark,
  ProjectComparisonItem,
} from "@/features/projects/compare";
import type { ProjectComparisonCashflowResult } from "@/features/projects/compare-cashflow";
import {
  ComparisonDataRow,
  hasRowDifference,
} from "@/features/projects/components/compare/ComparisonTablePrimitives";
import { getSalesStatusLabel } from "@/features/projects/schemas";
import { formatViDate } from "@/lib/format";

interface ComparisonLegalRowsProps {
  items: readonly ProjectComparisonItem[];
  benchmark: ProjectComparisonBenchmark;
  onlyDifferences: boolean;
  isColumnHiddenOnMobile: (index: number) => boolean;
}

/** Group 2 rows covering progress, handover, legal dossier milestones, and verification date. */
export function ComparisonLegalRows({
  items,
  benchmark,
  onlyDifferences,
  isColumnHiddenOnMobile,
}: ComparisonLegalRowsProps) {
  const showRow = (values: readonly (string | null | undefined)[]) =>
    !onlyDifferences || hasRowDifference(values);

  return (
    <>
      {showRow(items.map((item) => item.salesStatusLabel)) && (
        <ComparisonDataRow
          label="Tiến độ & Bàn giao"
          labelClassName="md:font-medium text-tlc-muted"
          items={items}
          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
          renderCell={(item) => {
            const statusLabel = getSalesStatusLabel(item.salesStatus);
            const distinctHandover =
              item.handoverLabel && item.handoverLabel !== statusLabel
                ? item.handoverLabel
                : null;
            return (
              <>
                <p className="font-semibold text-tlc-ink">{statusLabel}</p>
                {distinctHandover && (
                  <p className="mt-1 text-[11px] text-tlc-muted">
                    {distinctHandover}
                  </p>
                )}
              </>
            );
          }}
        />
      )}
      {showRow(
        items.map(
          (item) => `${item.legalVerifiedCount ?? ""}-${item.legalStatus ?? ""}`,
        ),
      ) && (
        <ComparisonDataRow
          label="Hồ sơ 6 cột mốc pháp lý"
          labelClassName="md:font-medium text-tlc-muted"
          items={items}
          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
          renderCell={(item) => {
            const isBestLegal = item.slug === benchmark.bestLegalSlug;
            return (
              <>
                {item.legalVerifiedCount !== null &&
                item.legalApplicableCount !== null ? (
                  <div className="space-y-2">
                    <p className="font-semibold tabular-nums text-tlc-safe">
                      {item.legalVerifiedCount}/{item.legalApplicableCount} cột
                      mốc đã xác minh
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
                <div className="mt-2 flex flex-wrap items-center gap-2">
                  {isBestLegal && (
                    <span className="inline-block rounded-[4px] border border-tlc-safe/30 bg-tlc-safe-bg px-1.5 py-0.5 text-[10px] font-semibold text-tlc-safe">
                      Xác minh cao nhất
                    </span>
                  )}
                  <p className="text-[11px] text-tlc-body">
                    {item.legalStatus || "Chưa xác minh"}
                  </p>
                </div>
              </>
            );
          }}
        />
      )}
      {showRow(items.map((item) => formatViDate(item.legalCheckedAt))) && (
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
  );
}

interface ComparisonDensityRowsProps {
  items: readonly ProjectComparisonItem[];
  onlyDifferences: boolean;
  isUnitFiltered: boolean;
  activeUnitLabel: string | null;
  isColumnHiddenOnMobile: (index: number) => boolean;
}

/** Group 3 rows covering location, zones/towers, density/elevators, and unit area range. */
export function ComparisonDensityRows({
  items,
  onlyDifferences,
  isUnitFiltered,
  activeUnitLabel,
  isColumnHiddenOnMobile,
}: ComparisonDensityRowsProps) {
  const showRow = (values: readonly (string | null | undefined)[]) =>
    !onlyDifferences || hasRowDifference(values);

  return (
    <>
      {showRow(items.map((item) => item.location)) && (
        <ComparisonDataRow
          label="Vị trí / Khu vực"
          labelClassName="md:font-medium text-tlc-muted"
          cellClassName="font-medium text-tlc-ink"
          items={items}
          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
          renderCell={(item) => item.location || "Đang cập nhật"}
        />
      )}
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
                  {item.zoneCount} phân khu · {item.towerCount} tòa/tiểu khu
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
          renderCell={(item) =>
            isUnitFiltered && !item.activeUnitBreakdown ? (
              <span className="italic text-tlc-muted">
                Không có loại căn {activeUnitLabel}
              </span>
            ) : (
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
            )
          }
        />
      )}
    </>
  );
}

interface ComparisonAdvisorRowsProps {
  items: readonly ProjectComparisonItem[];
  onlyDifferences: boolean;
  isUnitFiltered: boolean;
  activeUnitLabel: string | null;
  isCashflowActive: boolean;
  cashflowBySlug?: Readonly<Record<string, ProjectComparisonCashflowResult>>;
  isColumnHiddenOnMobile: (index: number) => boolean;
}

/** Group 4 rows covering target buyer, pros, cons, exclusion criteria, and detail deep links. */
export function ComparisonAdvisorRows({
  items,
  onlyDifferences,
  isUnitFiltered,
  activeUnitLabel,
  isCashflowActive,
  cashflowBySlug,
  isColumnHiddenOnMobile,
}: ComparisonAdvisorRowsProps) {
  const showRow = (values: readonly (string | null | undefined)[]) =>
    !onlyDifferences || hasRowDifference(values);

  return (
    <>
      {showRow(items.map((item) => item.investmentTarget)) && (
        <ComparisonDataRow
          label="Mục tiêu phù hợp"
          labelClassName="md:font-medium text-tlc-muted"
          cellClassName="text-tlc-body"
          items={items}
          isColumnHiddenOnMobile={isColumnHiddenOnMobile}
          renderCell={(item) => item.investmentTarget || "Đang cập nhật"}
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
              <span className="italic text-tlc-muted">Chưa có dữ liệu</span>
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
              <span className="italic text-tlc-muted">Chưa có dữ liệu</span>
            )
          }
        />
      )}
      {showRow(items.map((item) => item.notSuitableFor.join("|"))) && (
        <ComparisonDataRow
          label={
            <span className="inline-flex items-center gap-1.5">
              <ShieldAlert className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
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
        renderCell={(item) => {
          const cf = isCashflowActive ? cashflowBySlug?.[item.slug] : undefined;
          const unitId =
            cf?.unit?.id ?? item.activeUnitBreakdown?.representativeUnitId;
          const hasDeepLinkCashflow =
            isCashflowActive &&
            cf &&
            !cf.unavailableReason &&
            typeof cf.listedPriceWithVat === "number" &&
            cf.listedPriceWithVat > 0;
          if (
            isUnitFiltered &&
            item.hasFinancialLab &&
            (Boolean(unitId) || hasDeepLinkCashflow)
          ) {
            const params = new URLSearchParams({
              tab: "financial-lab",
            });
            if (unitId) {
              params.set("unitId", unitId);
            }
            if (hasDeepLinkCashflow && cf) {
              if (cf.schemeCode) {
                params.set("flScheme", cf.schemeCode);
              }
              if (
                typeof cf.listedPriceWithVat === "number" &&
                cf.listedPriceWithVat > 0
              ) {
                params.set("flPrice", String(Math.round(cf.listedPriceWithVat)));
              }
              if (typeof cf.htlsLtvPercent === "number") {
                params.set("flLtv", String(Math.round(cf.htlsLtvPercent)));
              }
              const rentParam =
                typeof cf.estimatedRentMonthly === "number" &&
                cf.estimatedRentMonthly > 0
                  ? Math.round(cf.estimatedRentMonthly)
                  : 0;
              params.set("flRent", String(rentParam));
            }
            const linkLabel =
              isCashflowActive && cf?.schemeCode
                ? "Mở lịch đóng tiền chi tiết →"
                : `Tính dòng tiền căn ${activeUnitLabel} →`;
            return (
              <div className="space-y-1.5">
                <Link
                  href={`/projects/${item.slug}?${params.toString()}`}
                  className="block font-semibold text-tlc-pine hover:underline"
                >
                  {linkLabel}
                </Link>
                <Link
                  href={`/projects/${item.slug}`}
                  className="block text-[11px] text-tlc-muted hover:text-tlc-ink hover:underline"
                >
                  Xem hồ sơ dự án
                </Link>
              </div>
            );
          }
          return (
            <Link
              href={`/projects/${item.slug}`}
              className="font-semibold text-tlc-pine hover:underline"
            >
              Xem phân tích &amp; dòng tiền →
            </Link>
          );
        }}
      />
    </>
  );
}
