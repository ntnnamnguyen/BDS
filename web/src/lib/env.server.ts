import "server-only";

import { isUiMockModeEnabled } from "@/lib/mocks/config";

const MOCK_LEAD_RESULTS = ["success", "conflict", "error"] as const;

export type MockLeadResult = (typeof MOCK_LEAD_RESULTS)[number];

export function isApiMockFallbackEnabled(): boolean {
  if (!isUiMockModeEnabled()) return false;

  return process.env.API_ENABLE_MOCK_FALLBACK?.trim() !== "false";
}

export function isForcedProjectMockEnabled(): boolean {
  if (!isApiMockFallbackEnabled()) return false;

  return (
    process.env.NEXT_PUBLIC_UI_FORCE_MOCK_PROJECTS?.trim() === "true" ||
    process.env.API_FORCE_MOCK_PROJECTS?.trim() === "true"
  );
}

export function isPublicMockBadgeEnabled(): boolean {
  if (!isApiMockFallbackEnabled()) return false;

  return process.env.PUBLIC_SHOW_MOCK_BADGE?.trim() === "true";
}

export function getMockLeadResult(requestedResult?: string): MockLeadResult {
  const configuredResult =
    requestedResult?.trim() || process.env.API_MOCK_LEAD_RESULT?.trim();
  return MOCK_LEAD_RESULTS.includes(configuredResult as MockLeadResult)
    ? (configuredResult as MockLeadResult)
    : "success";
}
