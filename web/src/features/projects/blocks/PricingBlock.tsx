'use client';

import Image from 'next/image';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { getProjectImageSource } from '@/features/projects/image';
import type { PricingBlockData } from '@/features/projects/schemas';
import { formatCompactVnd } from '@/lib/format';

export function PricingBlock({ data }: { data: PricingBlockData }) {
  return (
    <section className="bg-tlc-canvas py-16">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div className="min-w-0">
          <h2 className="mb-3 font-heading text-3xl font-semibold text-tlc-ink">
            {data.heading}
          </h2>
          <p className="mb-8 text-sm text-tlc-body">{data.subHeading}</p>

          <div className="overflow-x-auto rounded-[10px] border border-tlc-border bg-tlc-elevated">
            <Table className="min-w-[320px]">
              <TableHeader className="bg-tlc-surface">
                <TableRow className="border-tlc-border">
                  <TableHead className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
                    Loại hình
                  </TableHead>
                  <TableHead className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
                    Diện tích
                  </TableHead>
                  <TableHead className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
                    Giá từ
                  </TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {data.priceList.map((item) => (
                  <TableRow
                    key={`${item.unitType}-${item.areaRange ?? ''}-${item.minPrice}`}
                    className="border-tlc-border"
                  >
                    <TableCell className="font-medium text-tlc-ink">
                      {item.unitType}
                    </TableCell>
                    <TableCell className="text-sm text-tlc-muted">
                      {item.areaRange}
                    </TableCell>
                    <TableCell className="font-mono font-semibold tabular-nums text-tlc-pine">
                      {formatCompactVnd(item.minPrice)}
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>

        {data.image && (
          <div className="relative aspect-square overflow-hidden lg:aspect-4/5">
            <Image
              src={getProjectImageSource(data.image)}
              alt={data.heading}
              fill
              sizes="(min-width: 1024px) 50vw, 100vw"
              className="object-cover"
            />
          </div>
        )}
      </div>
    </section>
  );
}
