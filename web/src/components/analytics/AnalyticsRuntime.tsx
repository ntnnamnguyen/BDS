"use client";

import { useEffect } from "react";
import { usePathname } from "next/navigation";
import { useReportWebVitals } from "next/web-vitals";

import {
  trackAnalyticsEvent,
} from "@/lib/analytics/events";

type WebVitalsCallback = Parameters<typeof useReportWebVitals>[0];

const reportWebVital: WebVitalsCallback = (metric) => {
  trackAnalyticsEvent("web_vital", {
    metric_name: metric.name,
    metric_id: metric.id,
    metric_value: Math.round(
      metric.name === "CLS" ? metric.value * 1_000 : metric.value,
    ),
    metric_rating: metric.rating,
  });
};

let lastTrackedPathname: string | null = null;

export function AnalyticsRuntime() {
  const pathname = usePathname();
  useReportWebVitals(reportWebVital);

  useEffect(() => {
    if (!pathname) return;
    if (pathname.startsWith("/admin") || pathname.startsWith("/q/")) return;
    if (lastTrackedPathname === pathname) return;
    lastTrackedPathname = pathname;
    trackAnalyticsEvent("page_view", { page_path: pathname });
  }, [pathname]);

  return null;
}
