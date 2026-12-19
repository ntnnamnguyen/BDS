import type { ReactNode } from "react";
import Link from "next/link";

import { ActionBar, MetaList } from "@/components/ui/layout-primitives";
import { cn } from "@/lib/utils";

export interface RouteStatusQuickLink {
  href: string;
  label: string;
}

interface RouteStatusViewProps {
  code: string;
  tone?: "bronze" | "risk";
  title: string;
  description: string;
  referenceCode?: string;
  actions: ReactNode;
  quickLinks?: readonly RouteStatusQuickLink[];
}

const BADGE_TONE_CLASSES = {
  bronze: "border-tlc-bronze-border bg-tlc-bronze-tint text-tlc-bronze",
  risk: "border-tlc-risk-border bg-tlc-risk-bg text-tlc-risk",
} as const;

export function RouteStatusView({
  code,
  tone = "bronze",
  title,
  description,
  referenceCode,
  actions,
  quickLinks = [],
}: RouteStatusViewProps) {
  return (
    <main className="flex min-h-[calc(100svh-8rem)] items-center justify-center bg-tlc-canvas px-4 py-12 text-tlc-ink sm:px-6 sm:py-20">
      <section className="w-full max-w-xl rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 shadow-sm sm:p-8 dark:bg-tlc-surface">
        <div className="flex items-center justify-between gap-3 border-b border-tlc-border pb-4">
          <Link
            href="/"
            className="inline-flex min-w-0 items-center gap-2.5 text-sm font-semibold tracking-tight text-tlc-ink transition-colors hover:text-tlc-pine focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tlc-pine"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/mark-light.svg"
              alt=""
              aria-hidden="true"
              className="h-5 w-5 shrink-0 dark:hidden"
            />
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src="/brand/mark-dark.svg"
              alt=""
              aria-hidden="true"
              className="hidden h-5 w-5 shrink-0 dark:block"
            />
            <span className="truncate">Thế Nam Advisory</span>
          </Link>

          <span
            className={cn(
              "metric-value inline-flex items-center rounded-[4px] border px-2.5 py-0.5 font-sans text-xs font-medium",
              BADGE_TONE_CLASSES[tone],
            )}
          >
            Mã {code}
          </span>
        </div>

        <h1 className="mt-6 font-heading text-[length:var(--text-fluid-hero-compact)] font-normal leading-tight tracking-tight text-tlc-ink text-balance">
          {title}
        </h1>

        <p className="mt-3 max-w-[44ch] text-[length:var(--text-fluid-body)] leading-relaxed text-tlc-body text-pretty">
          {description}
        </p>

        {referenceCode ? (
          <p className="mt-3 font-mono text-xs text-tlc-muted">
            Mã tham chiếu:{" "}
            <span className="metric-value text-tlc-body">{referenceCode}</span>
          </p>
        ) : null}

        <ActionBar mobileLayout="stack" className="mt-7">
          {actions}
        </ActionBar>

        {quickLinks.length > 0 ? (
          <div className="mt-7 border-t border-tlc-border pt-4">
            <MetaList
              showDotFrom="sm"
              className="text-xs font-medium text-tlc-muted"
              items={quickLinks.map((item) => (
                <Link
                  key={item.href}
                  href={item.href}
                  className="transition-colors hover:text-tlc-pine focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine"
                >
                  {item.label}
                </Link>
              ))}
            />
          </div>
        ) : null}
      </section>
    </main>
  );
}
