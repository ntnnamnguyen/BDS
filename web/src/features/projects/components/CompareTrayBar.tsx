"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, ChevronDown, ChevronUp, Scale, Trash2, X } from "lucide-react";

import { MAX_COMPARE_PROJECTS } from "@/features/projects/compare";
import { useOptionalCompareTray } from "@/features/projects/components/CompareTrayContext";
import { cn } from "@/lib/utils";

export function CompareTrayBar() {
  const pathname = usePathname();
  const tray = useOptionalCompareTray();
  const [mobileExpanded, setMobileExpanded] = useState(false);

  if (!tray || tray.items.length === 0 || pathname === "/projects/compare") {
    return null;
  }

  const compareHref = `/projects/compare?slugs=${tray.items
    .map((item) => encodeURIComponent(item.slug))
    .join(",")}`;
  const ready = tray.items.length >= 2;
  const emptySlotCount = Math.max(0, MAX_COMPARE_PROJECTS - tray.items.length);
  const isCatalogPage = pathname === "/projects";
  const isProjectDetailPage =
    pathname.startsWith("/projects/") && pathname !== "/projects/compare";

  if (!isCatalogPage) {
    return (
      <div
        className={cn(
          "fixed z-50 flex items-center gap-2 rounded-[8px] border border-tlc-pine-border bg-tlc-scrim/95 px-3 py-2 text-tlc-on-scrim shadow-xl backdrop-blur-md md:right-4 md:gap-2.5 md:px-3.5 md:py-2.5",
          isProjectDetailPage
            ? "right-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] md:bottom-4"
            : "right-4 bottom-4",
        )}
      >
        <Scale className="h-4 w-4 text-tlc-bronze" aria-hidden="true" />
        <Link
          href={ready ? compareHref : "/projects"}
          className="text-xs font-semibold text-tlc-on-scrim transition-colors hover:text-tlc-bronze"
        >
          {ready
            ? `Đối chiếu (${tray.items.length}/${MAX_COMPARE_PROJECTS})`
            : `So sánh (${tray.items.length}/${MAX_COMPARE_PROJECTS})`}
        </Link>
        <button
          type="button"
          onClick={tray.clearAll}
          aria-label="Xóa danh sách so sánh"
          className="cursor-pointer rounded p-1 text-white/70 transition-colors hover:text-white"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Khay chọn dự án so sánh"
      className="fixed inset-x-3 bottom-3 z-50 mx-auto max-w-5xl rounded-[10px] border border-tlc-pine-border bg-tlc-scrim/95 px-3.5 py-2.5 text-tlc-on-scrim shadow-2xl backdrop-blur-md sm:inset-x-4 sm:bottom-4 sm:px-5 sm:py-4"
    >
      {/* Thanh rút gọn 1 dòng trên Mobile (< lg) */}
      <div className="flex items-center justify-between gap-2 lg:hidden">
        <button
          type="button"
          onClick={() => setMobileExpanded((prev) => !prev)}
          aria-expanded={mobileExpanded}
          className="flex min-w-0 cursor-pointer items-center gap-1.5 text-xs font-semibold text-tlc-bronze"
        >
          <Scale className="h-4 w-4 shrink-0" aria-hidden="true" />
          <span className="truncate">
            So sánh ({tray.items.length}/{MAX_COMPARE_PROJECTS})
          </span>
          {mobileExpanded ? (
            <ChevronDown className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          ) : (
            <ChevronUp className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          )}
        </button>

        <div className="flex shrink-0 items-center gap-1.5">
          {ready ? (
            <Link
              href={compareHref}
              className="inline-flex h-8 items-center gap-1.5 rounded-[6px] bg-tlc-pine px-3 text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
            >
              <span>Đối chiếu</span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <span className="inline-flex h-8 items-center rounded-[6px] border border-white/20 bg-white/10 px-2.5 text-[11px] text-white/80">
              +1 dự án nữa
            </span>
          )}
          <button
            type="button"
            onClick={tray.clearAll}
            aria-label="Xóa danh sách so sánh"
            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-[6px] border border-white/20 text-white/75 transition-colors hover:border-white/50 hover:text-white"
          >
            <X className="h-3.5 w-3.5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {/* Chi tiết chip: luôn mở trên lg+, mở theo toggle trên mobile */}
      <div
        className={
          mobileExpanded
            ? "mt-2.5 flex flex-col gap-3 border-t border-white/15 pt-2.5 lg:mt-0 lg:flex-row lg:items-center lg:justify-between lg:border-t-0 lg:pt-0"
            : "hidden lg:flex lg:flex-row lg:items-center lg:justify-between lg:gap-3.5"
        }
      >
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="mr-1 hidden items-center gap-2 text-xs font-semibold text-tlc-bronze lg:flex">
            <Scale className="h-4 w-4" aria-hidden="true" />
            <span>
              So sánh ({tray.items.length}/{MAX_COMPARE_PROJECTS})
            </span>
          </div>

          {tray.items.map((item) => (
            <div
              key={item.slug}
              className="flex items-center gap-2 rounded-[6px] border border-white/20 bg-white/10 px-2.5 py-1 text-xs sm:px-3 sm:py-1.5"
            >
              <span className="max-w-[140px] truncate font-medium text-white sm:max-w-[160px]">
                {item.name}
              </span>
              <button
                type="button"
                onClick={() => tray.removeItem(item.slug)}
                aria-label={`Bỏ ${item.name} khỏi danh sách so sánh`}
                className="cursor-pointer text-white/70 transition-colors hover:text-white"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}

          {Array.from({ length: emptySlotCount }).map((_, idx) => (
            <span
              key={`empty-${idx}`}
              className="hidden rounded-[6px] border border-dashed border-white/25 px-3 py-1.5 text-xs text-white/60 sm:inline-block"
            >
              + Thêm dự án
            </span>
          ))}
        </div>

        <div className="hidden shrink-0 flex-wrap items-center gap-2.5 lg:flex">
          <button
            type="button"
            onClick={tray.clearAll}
            className="inline-flex h-10 cursor-pointer items-center gap-1.5 rounded-[6px] border border-white/25 px-3 text-xs font-medium text-white/85 transition-colors hover:border-white/60 hover:text-white"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Xóa chọn
          </button>

          {ready ? (
            <Link
              href={compareHref}
              className="inline-flex h-10 items-center gap-2 rounded-[6px] bg-tlc-pine px-4 text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
            >
              <span>
                Đối chiếu ngay ({tray.items.length}/{MAX_COMPARE_PROJECTS})
              </span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <span className="inline-flex h-10 items-center rounded-[6px] border border-white/20 bg-white/10 px-4 text-xs text-white/80">
              Chọn thêm ít nhất 1 dự án ({tray.items.length}/{MAX_COMPARE_PROJECTS})
            </span>
          )}
        </div>
      </div>
    </aside>
  );
}
