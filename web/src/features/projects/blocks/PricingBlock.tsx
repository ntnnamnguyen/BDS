'use client';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import Image from 'next/image';
import type { PricingBlockData } from "@/features/projects/schemas";

export function PricingBlock({ data }: { data: PricingBlockData }) {
  const formatPrice = (p: number) => p >= 1000000000 ? `${(p / 1000000000).toFixed(1)} Tỷ` : `${(p / 1000000).toFixed(0)} Tr`;
  const dataSafe = data
  return (
    <section className="bg-tlc-canvas py-16">
      <div className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-12 px-4 sm:px-6 lg:grid-cols-2 lg:px-8">
        <div>
          <h2 className="mb-3 font-heading text-3xl font-semibold text-tlc-ink">{dataSafe.heading}</h2>
          <p className="mb-8 text-sm text-tlc-body">{dataSafe.subHeading}</p>
          
          <div className="overflow-hidden rounded-[10px] border border-tlc-border bg-tlc-elevated">
            <Table>
              <TableHeader className="bg-tlc-surface">
                <TableRow className="border-tlc-border">
                  <TableHead className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">Loại hình</TableHead>
                  <TableHead className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">Diện tích</TableHead>
                  <TableHead className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">Giá từ</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {dataSafe.priceList.map((item, i) => (
                  <TableRow key={i} className="border-tlc-border">
                    <TableCell className="font-medium text-tlc-ink">{item.unitType}</TableCell>
                    <TableCell className="text-sm text-tlc-muted">{item.areaRange}</TableCell>
                    <TableCell className="font-heading font-semibold tabular-nums text-tlc-pine">{formatPrice(item.minPrice)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          </div>
        </div>
        
        {dataSafe.image && (
          <div className="relative aspect-square lg:aspect-4/5 overflow-hidden">
            <Image src={dataSafe.image} alt={dataSafe.heading} fill sizes="(min-width: 1024px) 50vw, 100vw" className="object-cover" />
          </div>
        )}
      </div>
    </section>
  );
}
