"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";

import type { ChartDatum } from "@/features/insights/mdx/components/RechartsRenderer";
import { useIsClient } from "@/lib/use-is-client";
import { parseData } from "@/lib/utils";

const LazyRechartsRenderer = dynamic(
  () =>
    import.meta.env.SSR
      ? Promise.resolve(() => null)
      : import("@/features/insights/mdx/components/RechartsRenderer").then(
          (mod) => mod.RechartsRenderer,
        ),
  { ssr: false },
);

interface ChartProps {
  type: "area" | "bar" | "pie";
  data: ChartDatum[] | string;
  title: string;
  xKey: string;
  yKey: string;
  yLabel?: string;
  unit?: string;
  colors?: string[];
}

const COLORS = [
  "var(--tlc-pine)",
  "var(--tlc-bronze)",
  "var(--tlc-safe)",
  "var(--tlc-warn)",
  "var(--tlc-muted)",
];

export const ChartEngine = ({
  type,
  data,
  title,
  xKey,
  yKey,
  yLabel,
  unit = "",
  colors = COLORS,
}: ChartProps) => {
  const isClient = useIsClient();
  const containerRef = useRef<HTMLElement>(null);
  const [isNearViewport, setIsNearViewport] = useState(
    () =>
      typeof window !== "undefined" &&
      typeof IntersectionObserver === "undefined",
  );
  const safeData = parseData<ChartDatum>(data);

  useEffect(() => {
    if (isNearViewport) return;
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === "undefined") return;

    const observer = new IntersectionObserver(
      (entries) => {
        if (entries.some((entry) => entry.isIntersecting)) {
          setIsNearViewport(true);
          observer.disconnect();
        }
      },
      { rootMargin: "200px 0px" },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, [isNearViewport]);

  if (!safeData.length) {
    return (
      <div className="flex h-[380px] w-full items-center justify-center text-tlc-muted">
        Chưa có dữ liệu biểu đồ
      </div>
    );
  }

  const maxTickLength = safeData.reduce((longest, datum) => {
    const raw = datum[yKey];
    if (typeof raw === "number" && Number.isFinite(raw)) {
      return Math.max(longest, raw.toLocaleString("vi-VN").length);
    }
    if (typeof raw === "string") {
      return Math.max(longest, raw.length);
    }
    return longest;
  }, 0);
  const yAxisWidth = Math.max(56, Math.min(108, maxTickLength * 7 + 16));

  return (
    <figure
      ref={containerRef}
      className="relative w-full rounded-[4px] border border-tlc-border bg-tlc-elevated p-3.5 sm:p-6 dark:bg-tlc-surface"
    >
      <div className="mb-4 text-center sm:mb-6">
        <h4 className="font-heading text-lg font-medium text-tlc-ink">
          {title}
        </h4>
        <p className="text-xs text-tlc-muted">
          {unit ? `Đơn vị: ${unit}` : "Dữ liệu tham chiếu"}
        </p>
      </div>

      <div className="h-[260px] w-full sm:h-[360px]">
        {isClient && isNearViewport ? (
          <LazyRechartsRenderer
            type={type}
            data={safeData}
            xKey={xKey}
            yKey={yKey}
            yLabel={yLabel}
            unit={unit}
            colors={colors}
            yAxisWidth={yAxisWidth}
          />
        ) : (
          <div
            aria-hidden="true"
            className="flex h-full w-full items-center justify-center rounded-[4px] border border-dashed border-tlc-border bg-tlc-surface/60 text-xs text-tlc-muted"
          >
            Đang chuẩn bị biểu đồ…
          </div>
        )}
      </div>

      <p className="sr-only">
        Dữ liệu biểu đồ {title}
        {unit ? ` (Đơn vị: ${unit})` : ""}
      </p>
      <dl className="sr-only">
        {safeData.map((datum, idx) => {
          const rawX = datum[xKey];
          const rawY = datum[yKey];
          const xText =
            rawX === null || rawX === undefined ? `Mục ${idx + 1}` : String(rawX);
          const yText =
            typeof rawY === "number" && Number.isFinite(rawY)
              ? `${rawY.toLocaleString("vi-VN", { maximumFractionDigits: 2 })}${unit ? ` ${unit}` : ""}`
              : rawY === null || rawY === undefined
                ? "—"
                : `${String(rawY)}${unit ? ` ${unit}` : ""}`;
          return (
            <div key={idx}>
              <dt>{xText}</dt>
              <dd>{yText}</dd>
            </div>
          );
        })}
      </dl>
    </figure>
  );
};
