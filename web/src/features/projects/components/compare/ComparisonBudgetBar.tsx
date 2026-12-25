"use client";

import { useState } from "react";
import { RotateCcw } from "lucide-react";

import { ScrollRail } from "@/components/ui/layout-primitives";
import type { ComparePaymentMode } from "@/features/projects/compare-cashflow";
import { cn } from "@/lib/utils";

interface ComparisonBudgetBarProps {
  paymentMode: ComparePaymentMode;
  equityBudget: number | null;
  monthlyBudget: number | null;
  onChange: (nextEquity: number | null, nextMonthly: number | null) => void;
}

interface BudgetPreset {
  id: string;
  label: string;
  equity: number;
  monthly: number | null;
}

const EQUITY_ONLY_PRESETS: readonly BudgetPreset[] = [
  { id: "eq-1.5", label: "1,5 tỷ", equity: 1_500_000_000, monthly: null },
  { id: "eq-2", label: "2 tỷ", equity: 2_000_000_000, monthly: null },
  { id: "eq-3", label: "3 tỷ", equity: 3_000_000_000, monthly: null },
  { id: "eq-5", label: "5 tỷ", equity: 5_000_000_000, monthly: null },
];

const LOAN_PRESETS: readonly BudgetPreset[] = [
  { id: "ln-2-30", label: "2 tỷ / 30 tr", equity: 2_000_000_000, monthly: 30_000_000 },
  { id: "ln-2-50", label: "2 tỷ / 50 tr", equity: 2_000_000_000, monthly: 50_000_000 },
  { id: "ln-3-50", label: "3 tỷ / 50 tr", equity: 3_000_000_000, monthly: 50_000_000 },
  { id: "ln-5-80", label: "5 tỷ / 80 tr", equity: 5_000_000_000, monthly: 80_000_000 },
];

function formatVndToUnitText(amount: number | null, unitDivisor: number): string {
  if (amount === null || !Number.isFinite(amount) || amount <= 0) return "";
  const scaled = Math.round((amount / unitDivisor) * 100) / 100;
  return String(scaled).replace(".", ",");
}

function parseUnitTextToVnd(raw: string, unitMultiplier: number): number | null {
  const normalized = raw.trim().replace(",", ".");
  if (!normalized) return null;
  if (!/^\d+(?:\.\d+)?$/.test(normalized)) return null;
  const value = Number(normalized);
  if (!Number.isFinite(value) || value <= 0) return null;
  const vnd = Math.round(value * unitMultiplier);
  return vnd > 0 && vnd <= 1e13 ? vnd : null;
}

export function ComparisonBudgetBar({
  paymentMode,
  equityBudget,
  monthlyBudget,
  onChange,
}: ComparisonBudgetBarProps) {
  const [prevEquity, setPrevEquity] = useState<number | null>(equityBudget);
  const [prevMonthly, setPrevMonthly] = useState<number | null>(monthlyBudget);
  const [equityDraft, setEquityDraft] = useState<string>(() =>
    formatVndToUnitText(equityBudget, 1_000_000_000),
  );
  const [monthlyDraft, setMonthlyDraft] = useState<string>(() =>
    formatVndToUnitText(monthlyBudget, 1_000_000),
  );

  if (prevEquity !== equityBudget) {
    setPrevEquity(equityBudget);
    const parsedDraft = parseUnitTextToVnd(equityDraft, 1_000_000_000);
    if (parsedDraft !== equityBudget) {
      setEquityDraft(formatVndToUnitText(equityBudget, 1_000_000_000));
    }
  }
  if (prevMonthly !== monthlyBudget) {
    setPrevMonthly(monthlyBudget);
    const parsedDraft = parseUnitTextToVnd(monthlyDraft, 1_000_000);
    if (parsedDraft !== monthlyBudget) {
      setMonthlyDraft(formatVndToUnitText(monthlyBudget, 1_000_000));
    }
  }

  const isLoanMode = paymentMode === "htls_loan";
  const presets = isLoanMode ? LOAN_PRESETS : EQUITY_ONLY_PRESETS;
  const hasFilter = equityBudget !== null || monthlyBudget !== null;
  const equityLabel =
    paymentMode === "early_payment" ? "Vốn sẵn TTS" : "Vốn sẵn ký HĐMB";

  const handleEquityChange = (nextText: string) => {
    setEquityDraft(nextText);
    const parsed = parseUnitTextToVnd(nextText, 1_000_000_000);
    onChange(parsed, monthlyBudget);
  };

  const handleMonthlyChange = (nextText: string) => {
    setMonthlyDraft(nextText);
    const parsed = parseUnitTextToVnd(nextText, 1_000_000);
    onChange(equityBudget, parsed);
  };

  const handleApplyPreset = (preset: BudgetPreset) => {
    const nextMonthly = isLoanMode ? preset.monthly : monthlyBudget;
    setEquityDraft(formatVndToUnitText(preset.equity, 1_000_000_000));
    if (isLoanMode) {
      setMonthlyDraft(formatVndToUnitText(nextMonthly, 1_000_000));
    }
    onChange(preset.equity, nextMonthly);
  };

  const handleReset = () => {
    setEquityDraft("");
    setMonthlyDraft("");
    onChange(null, null);
  };

  return (
    <section
      aria-label="Lọc nhanh theo ngân sách"
      className="space-y-3 rounded-[4px] border border-tlc-border bg-tlc-surface px-4 py-3"
    >
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="min-w-0">
          <label
            htmlFor="compare-budget-equity"
            className="mb-1 block text-xs font-semibold text-tlc-muted"
          >
            {equityLabel}
          </label>
          <div className="relative flex items-center">
            <input
              id="compare-budget-equity"
              type="text"
              inputMode="decimal"
              value={equityDraft}
              onChange={(event) => handleEquityChange(event.target.value)}
              placeholder="2"
              className="metric-value h-9 w-full min-w-0 rounded-[4px] border border-tlc-border bg-tlc-canvas pl-3 pr-10 font-mono text-sm text-tlc-ink placeholder:text-tlc-muted/60 focus:border-tlc-pine focus:outline-none"
            />
            <span className="pointer-events-none absolute right-3 text-xs text-tlc-muted">
              tỷ
            </span>
          </div>
        </div>

        <div className="min-w-0">
          <label
            htmlFor="compare-budget-monthly"
            className="mb-1 block text-xs font-semibold text-tlc-muted"
          >
            Trả góp tối đa / tháng
          </label>
          <div className="relative flex items-center">
            <input
              id="compare-budget-monthly"
              type="text"
              inputMode="decimal"
              value={monthlyDraft}
              onChange={(event) => handleMonthlyChange(event.target.value)}
              placeholder="50"
              className="metric-value h-9 w-full min-w-0 rounded-[4px] border border-tlc-border bg-tlc-canvas pl-3 pr-12 font-mono text-sm text-tlc-ink placeholder:text-tlc-muted/60 focus:border-tlc-pine focus:outline-none"
            />
            <span className="pointer-events-none absolute right-3 text-xs text-tlc-muted">
              tr/th
            </span>
          </div>
        </div>
      </div>

      <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <ScrollRail
          wrapFrom="md"
          fadeBgClassName="from-tlc-surface"
          role="group"
          aria-label="Mức ngân sách nhanh"
        >
          {presets.map((preset) => {
            const active = isLoanMode
              ? equityBudget === preset.equity &&
                monthlyBudget === preset.monthly
              : equityBudget === preset.equity;
            return (
              <button
                key={preset.id}
                type="button"
                aria-pressed={active}
                onClick={() => handleApplyPreset(preset)}
                className={cn(
                  "metric-value inline-flex h-7 shrink-0 cursor-pointer items-center whitespace-nowrap rounded-[4px] border px-2.5 text-[11px] font-medium transition-colors",
                  active
                    ? "border-tlc-pine bg-tlc-pine text-tlc-pine-on"
                    : "border-tlc-border bg-tlc-elevated text-tlc-ink hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-canvas",
                )}
              >
                {preset.label}
              </button>
            );
          })}
        </ScrollRail>

        {hasFilter && (
          <button
            type="button"
            onClick={handleReset}
            className="inline-flex h-7 w-fit shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-elevated px-2.5 text-[11px] font-medium text-tlc-muted transition-colors hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-canvas"
          >
            <RotateCcw className="h-3 w-3" aria-hidden="true" />
            <span>Xóa mức</span>
          </button>
        )}
      </div>
    </section>
  );
}
