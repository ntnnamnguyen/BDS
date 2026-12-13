"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowRight, Scale, Trash2, X } from "lucide-react";

import { MAX_COMPARE_PROJECTS } from "@/features/projects/compare";
import { useOptionalCompareTray } from "@/features/projects/components/CompareTrayContext";

export function CompareTrayBar() {
  const pathname = usePathname();
  const tray = useOptionalCompareTray();

  if (!tray || tray.items.length === 0 || pathname === "/projects/compare") {
    return null;
  }

  const compareHref = `/projects/compare?slugs=${tray.items
    .map((item) => encodeURIComponent(item.slug))
    .join(",")}`;
  const ready = tray.items.length >= 2;
  const emptySlotCount = Math.max(0, MAX_COMPARE_PROJECTS - tray.items.length);
  const isCatalogPage = pathname === "/projects";

  if (!isCatalogPage) {
    return (
      <div className="fixed right-4 bottom-4 z-50 flex items-center gap-2.5 rounded-[8px] border border-tlc-pine-border bg-tlc-scrim/95 px-3.5 py-2.5 text-tlc-on-scrim shadow-xl backdrop-blur-md">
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
      className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-5xl rounded-[10px] border border-tlc-pine-border bg-tlc-scrim/95 px-4 py-3.5 text-tlc-on-scrim shadow-2xl backdrop-blur-md sm:px-5 sm:py-4"
    >
      <div className="flex flex-col gap-3.5 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2">
          <div className="mr-1 flex items-center gap-2 text-xs font-semibold text-tlc-bronze">
            <Scale className="h-4 w-4" aria-hidden="true" />
            <span>
              So sánh ({tray.items.length}/{MAX_COMPARE_PROJECTS})
            </span>
          </div>

          {tray.items.map((item) => (
            <div
              key={item.slug}
              className="flex items-center gap-2 rounded-[6px] border border-white/20 bg-white/10 px-3 py-1.5 text-xs"
            >
              <span className="max-w-[160px] truncate font-medium text-white">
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

        <div className="flex shrink-0 flex-wrap items-center gap-2.5">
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
