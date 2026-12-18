import type { Metadata } from "next";

import {
  calculateInterestStressScenarios,
  calculateInvestment,
  calculateReverseSafeBudget,
  formatVND,
  parseAnalysisSearchParams,
} from "@/features/investment/calculator";
import { AnalysisClient } from "@/features/investment/components/AnalysisClient";
import {
  getMockLeadResult,
  isApiMockFallbackEnabled,
  isPublicMockBadgeEnabled,
} from "@/lib/env.server";
import { isUiMockModeEnabled } from "@/lib/mocks/config";
import type { LeadMockUiConfig } from "@/lib/mocks/leads";
import { createPageMetadata } from "@/lib/seo/metadata";
import { buildOgImagePath } from "@/lib/seo/social-image";

interface AnalysisPageProps {
  searchParams?: Promise<Record<string, string | string[] | undefined>>;
}

const PERSONALIZED_ANALYSIS_KEYS = [
  "mode",
  "price",
  "loan",
  "rate",
  "term",
  "rent",
  "equity",
  "cap",
  "ref",
] as const;

const compactBillionFormatter = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 2,
});

const compactMillionFormatter = new Intl.NumberFormat("vi-VN", {
  maximumFractionDigits: 1,
});

function formatCompactVndLabel(value: number): string {
  const abs = Math.abs(value);
  const sign = value < 0 ? "-" : "";
  if (abs >= 1_000_000_000) {
    return `${sign}${compactBillionFormatter.format(abs / 1_000_000_000)} tỷ`;
  }
  if (abs >= 1_000_000) {
    return `${sign}${compactMillionFormatter.format(abs / 1_000_000)} tr`;
  }
  return formatVND(Math.round(value));
}

function hasPersonalizedAnalysisParams(
  params: Record<string, string | string[] | undefined>,
): boolean {
  return PERSONALIZED_ANALYSIS_KEYS.some((key) => {
    const raw = params[key];
    return Array.isArray(raw) ? Boolean(raw[0]?.trim()) : Boolean(raw?.trim());
  });
}

export async function generateMetadata({
  searchParams,
}: AnalysisPageProps): Promise<Metadata> {
  const resolved = (await searchParams) ?? {};

  if (!hasPersonalizedAnalysisParams(resolved)) {
    const title = "Tính dòng tiền & Stress-Test lãi suất bất động sản";
    const description =
      "Mô phỏng áp lực trả nợ sau khi hết ân hạn 0% tại 3 mức lãi suất (8,5% · 11,0% · 12,5%) hoặc tính ngược tầm giá mua an toàn theo vốn tự có và khả năng trả góp.";

    return createPageMetadata({
      title,
      description,
      path: "/analysis",
      image: buildOgImagePath({
        title: "Tính dòng tiền & Stress-Test lãi suất",
        subtitle:
          "Mô phỏng áp lực trả nợ sau ân hạn ở 3 mốc lãi suất 8,5% · 11,0% · 12,5%",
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

  if (state.mode === "reverse") {
    const reverse = calculateReverseSafeBudget({
      equity: state.equity,
      maxMonthlyPayment: state.cap,
      stressInterestRate: state.rate,
      loanTermYears: state.term,
      estimatedRent: state.rent,
    });
    const equityLabel = formatCompactVndLabel(state.equity);
    const capLabel = formatCompactVndLabel(state.cap);
    const recLoanLabel = formatCompactVndLabel(reverse.recommendedLoan);
    const budgetRange =
      reverse.safeBudgetMax - reverse.safeBudgetMin >= 50_000_000
        ? `${formatCompactVndLabel(reverse.safeBudgetMin)} – ${formatCompactVndLabel(reverse.safeBudgetMax)}`
        : formatCompactVndLabel(reverse.safeBudgetMax);

    const title = state.ref
      ? `Tầm giá an toàn cho ${state.ref} · Vốn ${equityLabel}`
      : `Tầm giá BĐS an toàn với vốn ${equityLabel}`;
    const description = `Vốn tự có ${equityLabel} · Trả góp tối đa ${capLabel}/tháng (Stress-Test ${state.rate.toFixed(1)}%/${state.term} năm) → Khung giá mua an toàn ${budgetRange}, vay khuyến nghị ${recLoanLabel}.`;

    return createPageMetadata({
      title,
      description,
      path: "/analysis",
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

  const calc = calculateInvestment({
    price: state.price,
    loanPcnt: state.loan,
    interest: state.rate,
    loanTerm: state.term,
    rent: state.rent,
    appreciation: 6,
    opexPcnt: 10,
    forecastYears: 5,
  });
  const stressScenarios = calculateInterestStressScenarios({
    loanAmount: calc.loanAmount,
    loanTermYears: state.term,
    netMonthlyRent: calc.netRentMonthly,
  });
  const stress11 = stressScenarios[1];
  const priceLabel = formatCompactVndLabel(state.price);
  const equityLabel = formatCompactVndLabel(calc.equity);
  const rentLabel = formatCompactVndLabel(state.rent);
  const stress11PaymentLabel = formatCompactVndLabel(
    stress11?.monthlyPayment ?? calc.totalMonthlyPayment,
  );
  const stress11Summary =
    stress11 && stress11.monthlyGap > 0
      ? `bù ~${formatCompactVndLabel(stress11.monthlyGap)}/th`
      : "tự cân bằng";

  const title = state.ref
    ? `Stress-Test ${state.ref} (${priceLabel} · Vay ${state.loan}%)`
    : `Stress-Test căn ${priceLabel} (Vay ${state.loan}%) · 3 mốc lãi suất`;
  const description = `Tài sản ${priceLabel}, vốn tự có ${equityLabel}, vay ${state.loan}% (${state.term} năm), thuê ${rentLabel}/tháng. Tại lãi suất thả nổi 11%: ${stress11Summary} · ROE dự phóng ${calc.roe.toFixed(1)}%/năm.`;

  return createPageMetadata({
    title,
    description,
    path: "/analysis",
    image: buildOgImagePath({
      title,
      subtitle: `Vốn tự có ${equityLabel} · Vay ${state.loan}% trong ${state.term} năm · Thuê ${rentLabel}/th`,
      badge: "Stress-Test 3 mốc lãi suất",
      metrics: [
        { label: "Trả NH tại 11%/năm", value: `${stress11PaymentLabel}/th` },
        { label: "ROE dự phóng (5 năm)", value: `${calc.roe.toFixed(1)}%/năm` },
      ],
    }),
    imageAlt: title,
  });
}

export default async function AnalysisPage({ searchParams }: AnalysisPageProps) {
  const resolved = (await searchParams) ?? {};
  const initialState = parseAnalysisSearchParams(resolved);

  const leadMockConfig: LeadMockUiConfig = {
    enabled: isApiMockFallbackEnabled(),
    defaultOutcome: getMockLeadResult(),
  };

  return (
    <AnalysisClient
      mockModeEnabled={isUiMockModeEnabled()}
      showMockBadge={isPublicMockBadgeEnabled()}
      leadMockConfig={leadMockConfig}
      initialState={initialState}
    />
  );
}
