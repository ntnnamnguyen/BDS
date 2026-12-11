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
      <div className="fixed right-4 bottom-4 z-50 flex items-center gap-2 border border-luxury-bronze/50 bg-luxury-ink/95 px-3.5 py-2.5 text-white shadow-xl backdrop-blur-md">
        <Scale className="h-3.5 w-3.5 text-luxury-bronze" aria-hidden="true" />
        <Link
          href={ready ? compareHref : "/projects"}
          className="text-[10px] font-semibold uppercase tracking-[0.18em] text-white hover:text-luxury-bronze"
        >
          {ready
            ? `Đối chiếu (${tray.items.length}/${MAX_COMPARE_PROJECTS})`
            : `So sánh (${tray.items.length}/${MAX_COMPARE_PROJECTS})`}
        </Link>
        <button
          type="button"
          onClick={tray.clearAll}
          aria-label="Xóa danh sách so sánh"
          className="text-white/60 hover:text-white cursor-pointer"
        >
          <X className="h-3.5 w-3.5" aria-hidden="true" />
        </button>
      </div>
    );
  }

  return (
    <aside
      aria-label="Khay chọn dự án so sánh"
      className="fixed inset-x-4 bottom-4 z-50 mx-auto max-w-5xl border border-luxury-bronze/40 bg-luxury-ink/95 px-5 py-4 text-white shadow-2xl backdrop-blur-md"
    >
      <div className="flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-1 flex-wrap items-center gap-2.5">
          <div className="mr-1 flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-luxury-bronze">
            <Scale className="h-4 w-4" aria-hidden="true" />
            <span>
              So sánh ({tray.items.length}/{MAX_COMPARE_PROJECTS})
            </span>
          </div>

          {tray.items.map((item) => (
            <div
              key={item.slug}
              className="flex items-center gap-2 border border-white/20 bg-white/10 px-3 py-1.5 text-xs"
            >
              <span className="max-w-[160px] truncate font-medium text-white">
                {item.name}
              </span>
              <button
                type="button"
                onClick={() => tray.removeItem(item.slug)}
                aria-label={`Bỏ ${item.name} khỏi danh sách so sánh`}
                className="text-white/70 transition-colors hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          ))}

          {Array.from({ length: emptySlotCount }).map((_, idx) => (
            <span
              key={`empty-${idx}`}
              className="hidden border border-dashed border-white/20 px-3 py-1.5 text-[11px] text-white/50 sm:inline-block"
            >
              + Thêm dự án
            </span>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <button
            type="button"
            onClick={tray.clearAll}
            className="inline-flex items-center gap-1.5 border border-white/20 px-3 py-2 text-[10px] font-semibold uppercase tracking-widest text-white/80 transition-colors hover:border-white/50 hover:text-white cursor-pointer"
          >
            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
            Xóa chọn
          </button>

          {ready ? (
            <Link
              href={compareHref}
              className="inline-flex items-center gap-2 bg-luxury-bronze px-5 py-2 text-[10px] font-semibold uppercase tracking-[0.2em] text-white transition-colors hover:bg-white hover:text-luxury-ink"
            >
              <span>
                Đối chiếu ngay ({tray.items.length}/{MAX_COMPARE_PROJECTS})
              </span>
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          ) : (
            <span className="border border-white/20 bg-white/5 px-4 py-2 text-[10px] uppercase tracking-widest text-white/70">
              Chọn thêm ít nhất 1 dự án ({tray.items.length}/{MAX_COMPARE_PROJECTS})
            </span>
          )}
        </div>
      </div>
    </aside>
  );
}
