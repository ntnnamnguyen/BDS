export {
  calculateInterestStressScenarios,
  calculateInvestment,
  calculateMaxAmortizingLoan,
  calculateMonthlyAmortizingPayment,
  calculateRemainingLoanBalance,
  clampFinite,
  clampRounded,
  createInvestmentReportData,
  DEFAULT_FORWARD_ASSUMPTIONS,
  formatVND,
  toMonthlyRateFactor,
  type InvestmentCalculation,
  type InvestmentCalculatorInput,
  type InvestmentReportData,
  type RateStressCardScenario,
} from "@/features/investment/amortization";

export {
  calculateProjectPaymentComparison,
  type InstallmentMilestoneBreakdown,
  type ProjectPaymentComparisonInput,
  type ProjectPaymentComparisonResult,
  type ProjectPaymentInstallmentMilestone,
  type ProjectPaymentOptionKey,
  type StressTestScenarioResult,
} from "@/features/investment/payment-comparison";

export {
  calculateReverseSafeBudget,
  formatBudgetRangeLabel,
  type ReverseSafeBudgetInput,
  type ReverseSafeBudgetResult,
} from "@/features/investment/reverse-budget";

export {
  ANALYSIS_PARAM_BOUNDS,
  buildAnalysisSharePath,
  parseAnalysisSearchParams,
  resolveDefaultRentForPrice,
  type AnalysisMode,
  type AnalysisSearchParamsInput,
  type AnalysisShareState,
} from "@/features/investment/share-params";
