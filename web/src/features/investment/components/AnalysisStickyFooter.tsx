import {
  formatVND,
  type AnalysisMode,
} from "@/features/investment/calculator";
import { formatCompactVnd } from "@/lib/format";
import { cn } from "@/lib/utils";

interface AnalysisStickyFooterProps {
  visible: boolean;
  mode: AnalysisMode;
  stressRate: number;
  reverseBudgetRangeText: string;
  recommendedLoan: number;
  interest: number;
  netCashflow: number;
  forecastYears: number;
  roe: number;
}

export function AnalysisStickyFooter({
  visible,
  mode,
  stressRate,
  reverseBudgetRangeText,
  recommendedLoan,
  interest,
  netCashflow,
  forecastYears,
  roe,
}: AnalysisStickyFooterProps) {
  if (!visible) return null;

  return (
    <div
      role="region"
      aria-label={
        mode === "reverse"
          ? "Tóm tắt nhanh khung giá mua an toàn"
          : "Tóm tắt nhanh dòng tiền và ROE"
      }
      className="fixed inset-x-0 bottom-0 z-30 border-t border-tlc-border bg-tlc-canvas/95 px-4 pt-2.5 pb-[calc(0.625rem+env(safe-area-inset-bottom))] backdrop-blur-md lg:hidden"
    >
      <div className="mx-auto flex max-w-2xl items-center justify-between gap-4 text-xs">
        {mode === "reverse" ? (
          <>
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                Khung giá an toàn ({stressRate.toFixed(1)}%)
              </span>
              <span className="block truncate font-mono text-sm font-bold tabular-nums text-tlc-pine">
                {reverseBudgetRangeText}
              </span>
            </div>
            <div className="shrink-0 text-right">
              <span className="block text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                Vay khuyến nghị
              </span>
              <span className="block font-mono text-sm font-bold tabular-nums text-tlc-ink">
                {formatCompactVnd(recommendedLoan)}
              </span>
            </div>
          </>
        ) : (
          <>
            <div className="min-w-0">
              <span className="block text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                Dòng tiền ròng ({interest.toFixed(1)}%)
              </span>
              <span
                className={cn(
                  "block truncate font-mono text-sm font-bold tabular-nums",
                  netCashflow >= 0 ? "text-tlc-safe" : "text-tlc-risk",
                )}
              >
                {formatVND(netCashflow)}/th
              </span>
            </div>
            <div className="shrink-0 text-right">
              <span className="block text-[10px] font-bold uppercase tracking-[0.05em] text-tlc-muted">
                ROE ({forecastYears} năm)
              </span>
              <span className="block font-mono text-sm font-bold tabular-nums text-tlc-pine">
                {roe.toFixed(1)}%/năm
              </span>
            </div>
          </>
        )}
      </div>
    </div>
  );
}
