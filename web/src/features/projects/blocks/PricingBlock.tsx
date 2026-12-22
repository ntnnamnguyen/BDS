'use client';

import { ChevronDown } from 'lucide-react';

import { DataTableShell } from '@/components/ui/data-table-shell';
import {
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import type { PricingBlockData } from '@/features/projects/schemas';
import { formatCompactVnd } from '@/lib/format';
import { cn } from '@/lib/utils';

type PricingStatus = PricingBlockData['priceList'][number]['status'];

const STATUS_META: Record<
  PricingStatus,
  { label: string; className: string }
> = {
  available: {
    label: 'Còn hàng',
    className: 'border-tlc-safe-border bg-tlc-safe-bg text-tlc-safe',
  },
  booking: {
    label: 'Nhận booking',
    className: 'border-tlc-warn-border bg-tlc-warn-bg text-tlc-warn',
  },
  'sold-out': {
    label: 'Hết hàng',
    className: 'border-tlc-border bg-tlc-subtle text-tlc-muted',
  },
};

function formatPriceRange(minPrice: number, maxPrice?: number): string {
  if (maxPrice !== undefined && maxPrice > minPrice) {
    return `${formatCompactVnd(minPrice)} – ${formatCompactVnd(maxPrice)}`;
  }
  return `Từ ${formatCompactVnd(minPrice)}`;
}

export function PricingBlock({ data }: { data: PricingBlockData }) {
  const vatNote = data.vatNote?.trim();
  const guideItems = (data.optimizationGuide ?? [])
    .map((item) => item.trim())
    .filter(Boolean);

  return (
    <section className="bg-tlc-canvas py-12 sm:py-16">
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 max-w-3xl sm:mb-8">
          <h2 className="mb-2 font-heading text-3xl font-normal text-tlc-ink">
            {data.heading}
          </h2>
          {data.subHeading ? (
            <p className="text-sm leading-relaxed text-tlc-body">
              {data.subHeading}
            </p>
          ) : null}
        </div>

        <DataTableShell framed surface="elevated">
          <table
            data-slot="table"
            className="w-full min-w-[640px] caption-bottom border-collapse text-sm"
          >
            <TableHeader className="bg-tlc-surface">
              <TableRow className="border-tlc-border hover:bg-transparent">
                <TableHead className="px-4 py-3 font-sans text-xs font-semibold text-tlc-muted sm:px-5">
                  Loại hình &amp; Diện tích
                </TableHead>
                <TableHead className="px-4 py-3 font-sans text-xs font-semibold text-tlc-muted sm:px-5">
                  Đơn giá / m²
                </TableHead>
                <TableHead className="px-4 py-3 font-sans text-xs font-semibold text-tlc-muted sm:px-5">
                  Khoảng tổng giá
                </TableHead>
                <TableHead className="px-4 py-3 font-sans text-xs font-semibold text-tlc-muted sm:px-5">
                  Gợi ý tối ưu
                </TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.priceList.map((item) => {
                const statusMeta = STATUS_META[item.status];
                const areaRange = item.areaRange?.trim();
                const unitPrice = item.pricePerSqmRange?.trim();
                const optNote = item.optimizationNote?.trim();

                return (
                  <TableRow
                    key={`${item.unitType}-${areaRange ?? ''}-${item.minPrice}-${item.maxPrice ?? ''}`}
                    className="border-tlc-border transition-colors hover:bg-tlc-surface/60"
                  >
                    <TableCell className="min-w-[200px] px-4 py-4 align-top sm:px-5">
                      <div className="font-medium text-tlc-ink">
                        {item.unitType}
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-2">
                        {areaRange ? (
                          <span className="metric-value text-xs text-tlc-muted">
                            {areaRange}
                          </span>
                        ) : null}
                        <span
                          className={cn(
                            'inline-flex items-center whitespace-nowrap rounded-[4px] border px-1.5 py-0.5 text-[12px] font-medium leading-tight',
                            statusMeta.className,
                          )}
                        >
                          {statusMeta.label}
                        </span>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-4 align-top sm:px-5">
                      <span className="metric-value whitespace-nowrap text-tlc-ink">
                        {unitPrice || '—'}
                      </span>
                    </TableCell>
                    <TableCell className="px-4 py-4 align-top sm:px-5">
                      <span className="metric-value whitespace-nowrap font-sans text-base font-semibold text-tlc-ink">
                        {formatPriceRange(item.minPrice, item.maxPrice)}
                      </span>
                    </TableCell>
                    <TableCell className="min-w-[180px] px-4 py-4 align-top text-sm text-tlc-body sm:px-5">
                      {optNote || '—'}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </table>
        </DataTableShell>

        {vatNote ? (
          <p className="mt-3 text-xs leading-relaxed text-tlc-muted">
            {vatNote}
          </p>
        ) : null}

        {guideItems.length > 0 ? (
          <details className="group mt-4 rounded-[4px] border border-tlc-border bg-tlc-surface">
            <summary className="flex cursor-pointer list-none items-center justify-between gap-2 px-4 py-3 text-sm font-medium text-tlc-ink transition-colors hover:text-tlc-pine focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-tlc-pine [&::-webkit-details-marker]:hidden">
              <span>Ghi chú phương pháp tối ưu chi phí</span>
              <ChevronDown
                className="h-4 w-4 shrink-0 text-tlc-muted transition-transform group-open:rotate-180"
                aria-hidden="true"
              />
            </summary>
            <ul className="list-disc space-y-2 border-t border-tlc-border py-3.5 pl-8 pr-4 text-sm leading-relaxed text-tlc-body">
              {guideItems.map((note, index) => (
                <li key={`${index}-${note.slice(0, 24)}`}>{note}</li>
              ))}
            </ul>
          </details>
        ) : null}
      </div>
    </section>
  );
}
