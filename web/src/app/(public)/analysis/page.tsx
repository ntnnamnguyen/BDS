import { AnalysisClient } from "@/features/investment/components/AnalysisClient";
import {
  getMockLeadResult,
  isApiMockFallbackEnabled,
} from "@/lib/env.server";
import { isUiMockModeEnabled } from "@/lib/mocks/config";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";

export default function AnalysisPage() {
  const leadMockConfig: LeadMockUiConfig = {
    enabled: isApiMockFallbackEnabled(),
    defaultOutcome: getMockLeadResult(),
  };

  return (
    <AnalysisClient
      mockModeEnabled={isUiMockModeEnabled()}
      leadMockConfig={leadMockConfig}
    />
  );
}
