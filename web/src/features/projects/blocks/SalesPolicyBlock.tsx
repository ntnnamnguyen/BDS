'use client';

import Image from 'next/image';
import Link from 'next/link';
import {
  ArrowRight,
  BadgePercent,
  Crown,
  FileDown,
  Gift,
  TrendingDown,
  type LucideIcon,
} from 'lucide-react';

import { Button } from '@/components/ui/button';
import { Card, CardContent } from '@/components/ui/card';
import { getProjectImageSource } from '@/features/projects/image';
import {
  resolveSafeDocumentHref,
  type SalesPolicyBlockData,
} from '@/features/projects/schemas';

const POLICY_ICONS: Record<string, LucideIcon> = {
  BadgePercent,
  Crown,
  Gift,
  TrendingDown,
};

function PolicyIcon({ name }: { name: string }) {
  const Icon = POLICY_ICONS[name] ?? Gift;
  return <Icon className="h-6 w-6 text-tlc-bronze" strokeWidth={1.5} aria-hidden="true" />;
}

export function SalesPolicyBlock({ data }: { data: SalesPolicyBlockData }) {
  const { heading, subHeading, image, policies, policyFileUrl } = data;
  const safePolicyHref = resolveSafeDocumentHref(policyFileUrl);

  return (
    <section className="overflow-hidden bg-tlc-surface py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col items-center gap-16 lg:flex-row">
          {image && (
            <div className="relative w-full lg:w-1/2">
              <div className="relative aspect-[4/5] w-full overflow-hidden shadow-2xl">
                <Image
                  src={getProjectImageSource(image)}
                  alt={heading}
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="object-cover transition-transform duration-1000 hover:scale-105"
                />
                <div className="absolute inset-0 bg-tlc-scrim/10" />
              </div>

              <div className="absolute -bottom-6 -left-6 -z-10 h-32 w-32 border-b-2 border-l-2 border-tlc-bronze-border" />
            </div>
          )}

          <div className="w-full space-y-12 lg:w-1/2">
            <header className="space-y-4">
              <span className="text-[10px] font-bold uppercase tracking-[0.4em] text-tlc-bronze">
                Chính sách bán hàng
              </span>
              <h2 className="font-serif text-4xl leading-[1.1] text-tlc-ink md:text-5xl">
                {heading}
              </h2>
              <p className="text-lg font-light text-tlc-body">{subHeading}</p>
            </header>

            <div className="grid gap-6">
              {policies.map((policy) => (
                <Card
                  key={`${policy.title}-${policy.iconName}`}
                  className="group rounded-[10px] border border-tlc-border bg-tlc-elevated"
                >
                  <CardContent className="flex gap-6 p-6">
                    <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full border border-tlc-border bg-tlc-surface transition-transform duration-500 group-hover:scale-110">
                      <PolicyIcon name={policy.iconName} />
                    </div>
                    <div className="space-y-1">
                      <h4 className="font-serif text-xl text-tlc-ink">
                        {policy.title}
                      </h4>
                      <p className="text-sm font-light leading-relaxed text-tlc-body">
                        {policy.description}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="flex flex-col items-center gap-6 pt-6 sm:flex-row">
              {safePolicyHref && (
                <Button
                  asChild
                  className="h-11 w-full rounded-[6px] bg-tlc-pine px-6 text-xs font-semibold text-tlc-pine-on hover:bg-tlc-pine-hover sm:w-auto"
                >
                  <a
                    href={safePolicyHref}
                    target="_blank"
                    rel="noopener noreferrer"
                  >
                    <FileDown className="mr-2 h-4 w-4" aria-hidden="true" />
                    Tải file CSBH chi tiết
                  </a>
                </Button>
              )}

              <Link
                href="/contact"
                className="group flex items-center text-[10px] font-bold uppercase tracking-widest text-tlc-ink transition-colors hover:text-tlc-bronze"
              >
                Liên hệ tư vấn viên
                <ArrowRight className="ml-2 h-4 w-4 transition-transform group-hover:translate-x-2" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
