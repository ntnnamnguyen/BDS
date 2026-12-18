import React from "react";
import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";

interface PaginationBarProps {
  page: number;
  totalPages: number;
  total: number;
  itemLabel: string;
  hrefForPage: (page: number) => string;
}

function PaginationControl({
  enabled,
  href,
  children,
}: {
  enabled: boolean;
  href: string;
  children: React.ReactNode;
}) {
  if (!enabled) {
    return (
      <span
        aria-disabled="true"
        className="inline-flex items-center gap-1 rounded-lg border border-slate-100 bg-slate-50 px-3 py-1.5 text-xs font-semibold text-slate-300"
      >
        {children}
      </span>
    );
  }

  return (
    <Link
      href={href}
      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50"
    >
      {children}
    </Link>
  );
}

export function PaginationBar({
  page,
  totalPages,
  total,
  itemLabel,
  hrefForPage,
}: PaginationBarProps) {
  if (total === 0) return null;

  const safeTotalPages = Math.max(1, totalPages);

  return (
    <nav
      aria-label="Phân trang"
      className="flex flex-wrap items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm text-slate-600"
    >
      <p className="text-xs text-slate-500">
        Trang <strong className="text-slate-800">{page}</strong> /{" "}
        <strong className="text-slate-800">{safeTotalPages}</strong> · Tổng{" "}
        <strong className="text-slate-800">{total}</strong> {itemLabel}
      </p>
      <div className="flex items-center gap-2">
        <PaginationControl enabled={page > 1} href={hrefForPage(page - 1)}>
          <ChevronLeft size={14} aria-hidden="true" />
          Trang trước
        </PaginationControl>
        <PaginationControl
          enabled={page < safeTotalPages}
          href={hrefForPage(page + 1)}
        >
          Trang sau
          <ChevronRight size={14} aria-hidden="true" />
        </PaginationControl>
      </div>
    </nav>
  );
}
