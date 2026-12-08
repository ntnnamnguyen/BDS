"use client";

export type AnalyticsEventName =
  | "page_view"
  | "web_vital"
  | "view_project"
  | "use_calculator"
  | "complete_calculation"
  | "download_report"
  | "start_lead"
  | "submit_lead"
  | "contact_channel";

type AnalyticsValue = boolean | number | string;
type AnalyticsParams = Readonly<Record<string, AnalyticsValue | null | undefined>>;

const ALLOWED_PROPERTIES: Record<AnalyticsEventName, readonly string[]> = {
  page_view: ["page_path"],
  web_vital: ["metric_name", "metric_id", "metric_value", "metric_rating"],
  view_project: ["project_id", "project_slug"],
  use_calculator: ["scenario_bucket"],
  complete_calculation: ["scenario_category"],
  download_report: ["report_type", "project_slug"],
  start_lead: ["source_page", "project_slug"],
  submit_lead: ["source_page", "project_slug"],
  contact_channel: ["channel", "source_page"],
};

const PII_KEY_PATTERN =
  /email|message|phone|full_name|contact_name|search_query|query_text/i;

declare global {
  interface Window {
    dataLayer?: unknown[];
    gtag?: (...args: unknown[]) => void;
  }
}

function analyticsEnabled(): boolean {
  return process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === "true";
}

function sanitizeParams(
  eventName: AnalyticsEventName,
  params: AnalyticsParams,
): Record<string, AnalyticsValue> {
  const allowed = new Set(ALLOWED_PROPERTIES[eventName]);

  return Object.fromEntries(
    Object.entries(params).flatMap(([key, rawValue]) => {
      if (!allowed.has(key) || PII_KEY_PATTERN.test(key) || rawValue == null) {
        return [];
      }

      const value =
        typeof rawValue === "string" ? rawValue.slice(0, 120) : rawValue;
      return [[key, value]];
    }),
  );
}

export function trackAnalyticsEvent(
  eventName: AnalyticsEventName,
  params: AnalyticsParams = {},
): void {
  if (!analyticsEnabled() || typeof window === "undefined") return;

  const safeParams = sanitizeParams(eventName, params);
  if (window.gtag) {
    window.gtag("event", eventName, safeParams);
    return;
  }

  window.dataLayer ??= [];
  window.dataLayer.push({ event: eventName, ...safeParams });
}

export function trackAnalyticsEventOnce(
  deduplicationKey: string,
  eventName: AnalyticsEventName,
  params: AnalyticsParams = {},
): void {
  if (!analyticsEnabled() || typeof window === "undefined") return;

  const storageKey = `analytics:${eventName}:${deduplicationKey}`;
  try {
    if (window.sessionStorage.getItem(storageKey)) return;
    window.sessionStorage.setItem(storageKey, "1");
  } catch {
    // Analytics must never interrupt the user flow when storage is unavailable.
  }

  trackAnalyticsEvent(eventName, params);
}
