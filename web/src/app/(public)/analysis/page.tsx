import { AnalysisClient } from "@/features/investment/components/AnalysisClient";
import {
  getMockLeadResult,
  isApiMockFallbackEnabled,
  isPublicMockBadgeEnabled,
} from "@/lib/env.server";
import { isUiMockModeEnabled } from "@/lib/mocks/config";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";

interface AnalysisPageProps {
  searchParams?: Promise<{
    price?: string;
  }>;
}

export default async function AnalysisPage({ searchParams }: AnalysisPageProps) {
  const resolved = (await searchParams) ?? {};
  const parsedPrice = Number(resolved.price);
  const initialPrice =
    Number.isFinite(parsedPrice) &&
    parsedPrice >= 2_000_000_000 &&
    parsedPrice <= 150_000_000_000
      ? parsedPrice
      : undefined;

  const leadMockConfig: LeadMockUiConfig = {
    enabled: isApiMockFallbackEnabled(),
    defaultOutcome: getMockLeadResult(),
  };

  return (
    <AnalysisClient
      mockModeEnabled={isUiMockModeEnabled()}
      showMockBadge={isPublicMockBadgeEnabled()}
      leadMockConfig={leadMockConfig}
      initialPrice={initialPrice}
    />
  );
}
