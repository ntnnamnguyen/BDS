import Script from "next/script";

import { AnalyticsRuntime } from "@/components/analytics/AnalyticsRuntime";

const measurementId = process.env.NEXT_PUBLIC_GA_MEASUREMENT_ID?.trim() ?? "";

export function isPublicAnalyticsEnabled(): boolean {
  return (
    process.env.NEXT_PUBLIC_ANALYTICS_ENABLED === "true" &&
    /^G-[A-Z0-9]+$/.test(measurementId)
  );
}

export function Analytics() {
  if (!isPublicAnalyticsEnabled()) return null;

  return (
    <>
      <Script
        src={`https://www.googletagmanager.com/gtag/js?id=${measurementId}`}
        strategy="afterInteractive"
      />
      <Script
        id="ga4-config"
        strategy="afterInteractive"
        dangerouslySetInnerHTML={{
          __html: `window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments)}window.gtag=gtag;gtag('js',new Date());gtag('config',${JSON.stringify(measurementId)},{send_page_view:false,allow_google_signals:false,allow_ad_personalization_signals:false});`,
        }}
      />
      <AnalyticsRuntime />
    </>
  );
}
