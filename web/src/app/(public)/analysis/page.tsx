import type { Metadata } from "next";

import {
  calculateInterestStressScenarios,
  calculateInvestment,
  calculateReverseSafeBudget,
  DEFAULT_FORWARD_ASSUMPTIONS,
  formatBudgetRangeLabel,
  parseAnalysisSearchParams,
  REVERSE_SAFETY_DEFAULTS,
  type AnalysisShareState,
} from "@/features/investment/calculator";
import { AnalysisClient } from "@/features/investment/components/AnalysisClient";
import {
  getMockLeadResult,
  isApiMockFallbackEnabled,
  isPublicMockBadgeEnabled,
} from "@/lib/env.server";
import { formatCompactVnd } from "@/lib/format";
import { isUiMockModeEnabled } from "@/lib/mocks/config";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";
import {
  createAnalysisToolSchema,
  createBreadcrumbSchema,
  serializeJsonLd,
} from "@/lib/seo/json-ld";
import { createPageMetadata } from "@/lib/seo/metadata";
import { buildOgImagePath } from "@/lib/seo/social-image";

export const revalidate = 3600;

interface AnalysisPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

const PERSONALIZED_ANALYSIS_KEYS = [
  "price",
  "loan",
  "rate",
  "term",
  "rent",
  "equity",
  "cap",
  "buffer",
  "maxLtv",
  "ref",
] as const;

function hasPersonalizedAnalysisParams(
  params: Record<string, string | string[] | undefined>,
): boolean {
  return PERSONALIZED_ANALYSIS_KEYS.some((key) => {
    const raw = params[key];
    return Array.isArray(raw) ? Boolean(raw[0]?.trim()) : Boolean(raw?.trim());
  });
}

function resolveModeParam(
  params: Record<string, string | string[] | undefined>,
): string | undefined {
  const raw = params.mode;
  return (Array.isArray(raw) ? raw[0] : raw)?.trim().toLowerCase();
}

function buildReverseMetadata(state: AnalysisShareState): Metadata {
  const reverse = calculateReverseSafeBudget({
    equity: state.equity,
    maxMonthlyPayment: state.cap,
    stressInterestRate: state.rate,
    loanTermYears: state.term,
    estimatedRent: state.rent,
    reserveMonths: state.buffer ? REVERSE_SAFETY_DEFAULTS.reserveMonths : 0,
    hiddenCostPercent: state.buffer
      ? REVERSE_SAFETY_DEFAULTS.hiddenCostPercent
      : 0,
    maxBankLtvPercent: state.maxLtv,
  });
  const equityLabel = formatCompactVnd(state.equity);
  const capLabel = formatCompactVnd(state.cap);
  const recLoanLabel = formatCompactVnd(reverse.recommendedLoan);
  const budgetRange = formatBudgetRangeLabel(
    reverse.safeBudgetMin,
    reverse.safeBudgetMax,
  );

  const title = state.ref
    ? `Tầm giá an toàn cho ${state.ref} · Vốn ${equityLabel}`
    : `Tầm giá chung cư an toàn với vốn ${equityLabel}`;
  const description = `Vốn tự có ${equityLabel} · Trả góp tối đa ${capLabel}/tháng (Stress-Test ${state.rate.toFixed(1)}%/${state.term} năm) → Khung giá mua an toàn ${budgetRange}, vay khuyến nghị ${recLoanLabel}.`;

  return createPageMetadata({
    title,
    description,
    path: "/analysis",
    noIndex: true,
    follow: true,
    omitCanonical: true,
    image: buildOgImagePath({
      title,
      subtitle: `Vốn tự có ${equityLabel} · Trả góp ${capLabel}/th · Lãi suất kiểm tra ${state.rate.toFixed(1)}%/năm`,
      badge: "Tính ngược tầm giá an toàn",
      metrics: [
        { label: "Khung giá an toàn", value: budgetRange },
        { label: "Vay khuyến nghị (LTV ≤ 50%)", value: recLoanLabel },
      ],
    }),
    imageAlt: title,
  });
}

function buildForwardMetadata(state: AnalysisShareState): Metadata {
  const calc = calculateInvestment({
    price: state.price,
    loanPcnt: state.loan,
    interest: state.rate,
    loanTerm: state.term,
    rent: state.rent,
    ...DEFAULT_FORWARD_ASSUMPTIONS,
  });
  const stressScenarios = calculateInterestStressScenarios({
    loanAmount: calc.loanAmount,
    loanTermYears: state.term,
    netMonthlyRent: calc.netRentMonthly,
  });
  const stress11 = stressScenarios[1];
  const priceLabel = formatCompactVnd(state.price);
  const equityLabel = formatCompactVnd(calc.equity);
  const rentLabel = formatCompactVnd(state.rent);
  const stress11PaymentLabel = formatCompactVnd(
    stress11?.monthlyPayment ?? calc.totalMonthlyPayment,
  );
  const stress11Summary =
    stress11 && stress11.monthlyGap > 0
      ? `bù ~${formatCompactVnd(stress11.monthlyGap)}/th`
      : "tự cân bằng";

  const title = state.ref
    ? `Stress-Test ${state.ref} (${priceLabel} · Vay ${state.loan}%)`
    : `Stress-Test căn ${priceLabel} (Vay ${state.loan}%) · 3 mốc lãi suất`;
  const description = `Tài sản ${priceLabel}, vốn tự có ${equityLabel}, vay ${state.loan}% (${state.term} năm), thuê ${rentLabel}/tháng. Tại lãi suất thả nổi 11%: ${stress11Summary} · ROE dự phóng ${calc.roe.toFixed(1)}%/năm.`;

  return createPageMetadata({
    title,
    description,
    path: "/analysis",
    noIndex: true,
    follow: true,
    omitCanonical: true,
    image: buildOgImagePath({
      title,
      subtitle: `Vốn tự có ${equityLabel} · Vay ${state.loan}% trong ${state.term} năm · Thuê ${rentLabel}/th`,
      badge: "Stress-Test 3 mốc lãi suất",
      metrics: [
        { label: "Trả NH tại 11%/năm", value: `${stress11PaymentLabel}/th` },
        {
          label: `ROE dự phóng (${DEFAULT_FORWARD_ASSUMPTIONS.forecastYears} năm)`,
          value: `${calc.roe.toFixed(1)}%/năm`,
        },
      ],
    }),
    imageAlt: title,
  });
}

export async function generateMetadata({
  searchParams,
}: AnalysisPageProps): Promise<Metadata> {
  const resolved = (await searchParams) ?? {};

  if (!hasPersonalizedAnalysisParams(resolved)) {
    const isReverseMode = resolveModeParam(resolved) === "reverse";
    const title = isReverseMode
      ? "Tính ngược tầm giá chung cư an toàn theo vốn tự có"
      : "Tính dòng tiền & Stress-Test lãi suất mua chung cư";
    const description = isReverseMode
      ? "Xác định khung giá mua chung cư an toàn từ vốn tự có, mức trả góp tối đa hàng tháng, LTV ≤ 50% và 3 mốc Stress-Test lãi suất."
      : "Mô phỏng áp lực trả nợ sau khi hết ân hạn 0% tại 3 mức lãi suất (8,5% · 11,0% · 12,5%) hoặc tính ngược tầm giá mua an toàn theo vốn tự có và khả năng trả góp.";

    return createPageMetadata({
      title,
      description,
      path: isReverseMode ? "/analysis?mode=reverse" : "/analysis",
      image: buildOgImagePath({
        title: isReverseMode
          ? "Tính ngược tầm giá an toàn"
          : "Tính dòng tiền & Stress-Test lãi suất",
        subtitle: isReverseMode
          ? "Xác định trần giá mua an toàn theo vốn tự có & trả góp hàng tháng"
          : "Mô phỏng áp lực trả nợ sau ân hạn ở 3 mốc lãi suất 8,5% · 11,0% · 12,5%",
        badge: "Công cụ tài chính",
        metrics: [
          { label: "3 mốc lãi suất", value: "8,5% · 11% · 12,5%" },
          { label: "Biên an toàn", value: "LTV khuyến nghị ≤ 50%" },
        ],
      }),
      imageAlt: title,
    });
  }

  const state = parseAnalysisSearchParams(resolved);
  return state.mode === "reverse"
    ? buildReverseMetadata(state)
    : buildForwardMetadata(state);
}

export default async function AnalysisPage({ searchParams }: AnalysisPageProps) {
  const resolved = (await searchParams) ?? {};
  const initialState = parseAnalysisSearchParams(resolved);

  const leadMockConfig: LeadMockUiConfig = {
    enabled: isApiMockFallbackEnabled(),
    defaultOutcome: getMockLeadResult(),
  };

  const isIndexableView = !hasPersonalizedAnalysisParams(resolved);
  const isReverseMode = resolveModeParam(resolved) === "reverse";
  const breadcrumbSchema = isIndexableView
    ? createBreadcrumbSchema([
        { name: "Trang chủ", path: "/" },
        {
          name: isReverseMode
            ? "Tính ngược tầm giá an toàn"
            : "Tính dòng tiền & Stress-Test",
          path: isReverseMode ? "/analysis?mode=reverse" : "/analysis",
        },
      ])
    : null;
  const toolSchema = isIndexableView
    ? createAnalysisToolSchema(isReverseMode ? "reverse" : "forward")
    : null;

  return (
    <>
      {breadcrumbSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(breadcrumbSchema),
          }}
        />
      )}
      {toolSchema && (
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{
            __html: serializeJsonLd(toolSchema),
          }}
        />
      )}
      <AnalysisClient
        mockModeEnabled={isUiMockModeEnabled()}
        showMockBadge={isPublicMockBadgeEnabled()}
        leadMockConfig={leadMockConfig}
        initialState={initialState}
      />
    </>
  );
}
