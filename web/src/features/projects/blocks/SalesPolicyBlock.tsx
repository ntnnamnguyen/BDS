'use client';

import { ResponsiveImage } from '@/components/ui/responsive-image';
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
  return <Icon className="h-5 w-5 text-tlc-bronze" strokeWidth={1.5} aria-hidden="true" />;
}

export function SalesPolicyBlock({ data }: { data: SalesPolicyBlockData }) {
  const { heading, subHeading, image, policies, policyFileUrl } = data;
  const safePolicyHref = resolveSafeDocumentHref(policyFileUrl);

  return (
    <section className="overflow-hidden bg-tlc-surface py-24">
      <div className="mx-auto max-w-7xl px-6">
        <div className="flex flex-col items-center gap-12 lg:flex-row lg:gap-16">
          {image && (
            <div className="relative w-full lg:w-1/2">
              <div className="relative aspect-[4/5] w-full overflow-hidden rounded-none border border-tlc-border">
                <ResponsiveImage
                  src={getProjectImageSource(image)}
                  alt={heading}
                  preset="hero"
                  fill
                  sizes="(min-width: 1024px) 50vw, 100vw"
                  className="rounded-none object-cover transition-transform duration-700 hover:scale-105"
                />
              </div>
            </div>
          )}

          <div className="w-full space-y-10 lg:w-1/2">
            <header className="space-y-3">
              <span className="font-sans text-xs font-medium text-tlc-bronze">
                Chính sách bán hàng
              </span>
              <h2 className="font-heading text-3xl font-normal leading-tight text-tlc-ink md:text-5xl">
                {heading}
              </h2>
              {subHeading && (
                <p className="font-heading text-base italic text-tlc-body">
                  {subHeading}
                </p>
              )}
            </header>

            <div className="grid gap-4">
              {policies.map((policy) => (
                <Card
                  key={`${policy.title}-${policy.iconName}`}
                  className="rounded-[4px] border border-tlc-border bg-tlc-elevated shadow-none dark:bg-tlc-canvas"
                >
                  <CardContent className="flex gap-4 p-5">
                    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[4px] border border-tlc-bronze-border bg-tlc-bronze-tint">
                      <PolicyIcon name={policy.iconName} />
                    </div>
                    <div className="min-w-0 space-y-1">
                      <h3 className="font-heading text-lg font-medium text-tlc-ink">
                        {policy.title}
                      </h3>
                      <p className="font-sans text-sm leading-relaxed text-tlc-body">
                        {policy.description}
                      </p>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>

            <div className="flex flex-col items-center gap-5 pt-2 sm:flex-row">
              {safePolicyHref && (
                <Button
                  asChild
                  className="h-11 w-full rounded-[4px] bg-tlc-pine px-6 font-sans text-xs font-medium text-tlc-pine-on hover:bg-tlc-pine-hover sm:w-auto"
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
                className="group inline-flex items-center font-sans text-xs font-medium text-tlc-pine underline-offset-4 transition-colors hover:underline"
              >
                Liên hệ tư vấn viên
                <ArrowRight className="ml-1.5 h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" />
              </Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
