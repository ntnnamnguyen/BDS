"use client";

import Image from "next/image";
import Link from "next/link";
import { Check, Scale } from "lucide-react";

import { useOptionalCompareTray } from "@/features/projects/components/CompareTrayContext";
import { getProjectImageSource } from "@/features/projects/image";
import { getSalesStatusLabel, type SalesStatus } from "@/features/projects/schemas";

interface ProjectProps {
  projectId?: string;
  title: string;
  location: string;
  price: string;
  image: string;
  slug: string;
  salesStatus?: SalesStatus | null;
  expectedYield?: string | null;
  legalSummaryLabel?: string | null;
  enableCompare?: boolean;
}

const STATUS_STYLES: Record<string, string> = {
  OPEN_FOR_SALE: "bg-luxury-bronze text-white",
  COMING_SOON: "bg-luxury-ink text-white",
  HANDED_OVER: "bg-luxury-stone/60 text-white",
};

export function ProjectCard({
  projectId,
  title,
  location,
  price,
  image,
  slug,
  salesStatus,
  expectedYield,
  legalSummaryLabel,
  enableCompare = false,
}: ProjectProps) {
  const tray = useOptionalCompareTray();
  const statusLabel = getSalesStatusLabel(salesStatus ?? null);
  const statusStyle = salesStatus
    ? STATUS_STYLES[salesStatus] ?? "bg-luxury-stone/60 text-white"
    : null;
  const selectedForCompare = tray ? tray.isSelected(slug) : false;

  return (
    <div className="relative group">
      {enableCompare && tray && (
        <button
          type="button"
          onClick={() =>
            tray.toggleItem({
              id: projectId ?? slug,
              slug,
              name: title,
              location,
              priceRange: price,
              thumbnailUrl: image,
            })
          }
          aria-pressed={selectedForCompare}
          aria-label={
            selectedForCompare
              ? `Bỏ chọn so sánh ${title}`
              : `Thêm ${title} vào so sánh`
          }
          className={`absolute top-4 right-4 z-10 inline-flex items-center gap-1.5 border px-2.5 py-1 font-sans text-[10px] font-semibold uppercase tracking-widest transition-colors cursor-pointer ${
            selectedForCompare
              ? "border-luxury-ink bg-luxury-ink text-white shadow-sm"
              : "border-white/60 bg-white/90 text-luxury-ink hover:border-luxury-bronze hover:text-luxury-bronze"
          }`}
        >
          {selectedForCompare ? (
            <Check className="h-3 w-3" aria-hidden="true" />
          ) : (
            <Scale className="h-3 w-3" aria-hidden="true" />
          )}
          <span>{selectedForCompare ? "Đã chọn" : "So sánh"}</span>
        </button>
      )}

      <Link
        href={`/projects/${slug}`}
        className="block cursor-pointer"
        aria-label={`Xem chi tiết: ${title}`}
      >
        <div className="relative aspect-[4/3] overflow-hidden bg-luxury-taupe">
          <Image
            src={getProjectImageSource(image)}
            alt={title}
            fill
            sizes="(min-width: 1024px) 33vw, (min-width: 768px) 50vw, 100vw"
            className="object-cover transition-transform duration-700 group-hover:scale-105"
          />
          <div className="absolute inset-0 bg-black/5 transition-colors duration-500 group-hover:bg-transparent" />

          {/* Status badge góc trên trái */}
          {statusStyle && (
            <span
              className={`absolute top-4 left-4 px-3 py-1 font-sans text-[11px] font-medium uppercase tracking-[0.14em] ${statusStyle}`}
            >
              {statusLabel}
            </span>
          )}
        </div>

        <div className="mt-5 space-y-2">
          <p className="font-sans text-[11px] font-medium uppercase tracking-[0.16em] text-luxury-stone">
            {location}
          </p>
          <h3 className="font-serif text-2xl text-luxury-ink transition-colors group-hover:text-luxury-bronze">
            {title}
          </h3>
          <p className="font-sans text-sm text-luxury-stone">{price}</p>
          {(legalSummaryLabel || expectedYield) && (
            <div className="flex flex-wrap items-center gap-2 pt-1.5">
              {legalSummaryLabel && (
                <span className="border border-luxury-taupe/70 bg-white/70 px-2.5 py-0.5 font-sans text-[11px] font-medium text-luxury-ink">
                  {legalSummaryLabel}
                </span>
              )}
              {expectedYield && (
                <span className="border border-luxury-bronze/40 bg-luxury-bronze/5 px-2.5 py-0.5 font-sans text-[11px] font-medium text-luxury-bronze">
                  Yield: {expectedYield}
                </span>
              )}
            </div>
          )}
        </div>
      </Link>
    </div>
  );
}
