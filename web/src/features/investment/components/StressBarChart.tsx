import {
  formatVND,
  type RateStressCardScenario,
} from "@/features/investment/calculator";
import { cn } from "@/lib/utils";

interface StressBarChartProps {
  netRentMonthly: number;
  stressScenarios: readonly RateStressCardScenario[];
}

const SAFETY_BAR_CLASSES: Record<
  RateStressCardScenario["safetyLevel"],
  string
> = {
  SAFE: "bg-tlc-safe",
  CAUTION: "bg-tlc-warn",
  RISK: "bg-tlc-risk",
};

function StressBarRow({
  label,
  amount,
  maxAmount,
  barClassName,
  labelClassName,
}: {
  label: string;
  amount: number;
  maxAmount: number;
  barClassName: string;
  labelClassName: string;
}) {
  const widthPercent = Math.min(100, Math.round((amount / maxAmount) * 100));

  return (
    <div className="space-y-1 sm:flex sm:items-center sm:gap-3 sm:space-y-0">
      <div className="flex items-baseline justify-between gap-2 sm:contents">
        <span className={cn("sm:w-28 sm:shrink-0", labelClassName)}>
          {label}
        </span>
        <span className="font-semibold tabular-nums text-tlc-ink sm:order-3 sm:w-24 sm:shrink-0 sm:text-right">
          {formatVND(Math.round(amount))}
        </span>
      </div>
      <div className="h-2.5 w-full overflow-hidden rounded-full bg-tlc-subtle sm:order-2 sm:flex-1">
        <div
          className={cn("h-full rounded-full", barClassName)}
          style={{ width: `${widthPercent}%` }}
        />
      </div>
    </div>
  );
}

export function StressBarChart({
  netRentMonthly,
  stressScenarios,
}: StressBarChartProps) {
  const maxStressBarValue = Math.max(
    1,
    netRentMonthly,
    ...stressScenarios.map((scenario) => scenario.monthlyPayment),
  );

  return (
    <div className="mt-5 space-y-2.5 border-t border-tlc-border pt-4">
      <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-muted">
        So sánh trả nợ vs Giá thuê ròng (/tháng)
      </p>
      <div className="space-y-2.5 text-xs sm:space-y-2">
        <StressBarRow
          label="Thuê ròng / th"
          amount={netRentMonthly}
          maxAmount={maxStressBarValue}
          barClassName="bg-tlc-pine"
          labelClassName="text-tlc-body"
        />
        {stressScenarios.map((scenario) => (
          <StressBarRow
            key={scenario.key}
            label={`Mức ${scenario.rate.toFixed(1)}%`}
            amount={scenario.monthlyPayment}
            maxAmount={maxStressBarValue}
            barClassName={SAFETY_BAR_CLASSES[scenario.safetyLevel]}
            labelClassName="text-tlc-muted"
          />
        ))}
      </div>
    </div>
  );
}
