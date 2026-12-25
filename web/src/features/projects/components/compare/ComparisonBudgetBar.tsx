"use client";

import { useState } from "react";
import { Check, Pencil, RotateCcw } from "lucide-react";

import { ScrollRail } from "@/components/ui/layout-primitives";
import {
  formatCashflowBillion,
  formatCashflowMonthlyMillions,
  type ComparePaymentMode,
} from "@/features/projects/compare-cashflow";
import { cn } from "@/lib/utils";

interface ComparisonBudgetBarProps {
  paymentMode: ComparePaymentMode;
  equityBudget: number | null;
  monthlyBudget: number | null;
  embedded?: boolean;
  onChange: (nextEquity: number | null, nextMonthly: number | null) => void;
}

const EQUITY_PRESETS = [
  { id: "eq-1.5", label: "1,5 tỷ", value: 1_500_000_000 },
  { id: "eq-2", label: "2 tỷ", value: 2_000_000_000 },
  { id: "eq-3", label: "3 tỷ", value: 3_000_000_000 },
  { id: "eq-5", label: "5 tỷ", value: 5_000_000_000 },
] as const;

const MONTHLY_PRESETS = [
  { id: "mo-30", label: "30 tr", value: 30_000_000 },
  { id: "mo-50", label: "50 tr", value: 50_000_000 },
  { id: "mo-80", label: "80 tr", value: 80_000_000 },
] as const;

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

function buildCompactBudgetSummary(
  equityBudget: number | null,
  monthlyBudget: number | null,
): string {
  const parts: string[] = [];
  if (equityBudget !== null && equityBudget > 0) {
    parts.push(formatCashflowBillion(equityBudget));
  }
  if (monthlyBudget !== null && monthlyBudget > 0) {
    parts.push(
      formatCashflowMonthlyMillions(monthlyBudget, true).replace(/^~/, ""),
    );
  }
  return parts.length > 0 ? `Ngân sách: ${parts.join(" · ")}` : "Chưa đặt ngân sách";
}

export function ComparisonBudgetBar({
  paymentMode,
  equityBudget,
  monthlyBudget,
  embedded = false,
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
  // Start collapsed on mobile only when opening with a pre-filled budget; never auto-collapse while typing.
  const [isMobileExpanded, setIsMobileExpanded] = useState<boolean>(
    () => equityBudget === null && monthlyBudget === null,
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

  const showMonthlyPresets =
    paymentMode === "htls_loan" || paymentMode === "installment";
  const hasFilter = equityBudget !== null || monthlyBudget !== null;
  const equityLabel =
    paymentMode === "early_payment" ? "Vốn sẵn TTS" : "Vốn sẵn ký HĐMB";
  const compactSummary = buildCompactBudgetSummary(equityBudget, monthlyBudget);

  const handleEquityChange = (nextText: string) => {
    setEquityDraft(nextText);
    onChange(parseUnitTextToVnd(nextText, 1_000_000_000), monthlyBudget);
  };

  const handleMonthlyChange = (nextText: string) => {
    setMonthlyDraft(nextText);
    onChange(equityBudget, parseUnitTextToVnd(nextText, 1_000_000));
  };

  const handleApplyEquityPreset = (value: number) => {
    setEquityDraft(formatVndToUnitText(value, 1_000_000_000));
    onChange(value, monthlyBudget);
  };

  const handleApplyMonthlyPreset = (value: number) => {
    setMonthlyDraft(formatVndToUnitText(value, 1_000_000));
    onChange(equityBudget, value);
  };

  const handleReset = () => {
    setEquityDraft("");
    setMonthlyDraft("");
    setIsMobileExpanded(true);
    onChange(null, null);
  };

  return (
    <section
      aria-label="Lọc nhanh theo ngân sách"
      className={
        embedded
          ? "px-3.5 py-2.5 sm:px-4"
          : "rounded-[4px] border border-tlc-border bg-tlc-surface px-4 py-3"
      }
    >
      {/* Mobile collapsed 1-line summary */}
      {hasFilter && !isMobileExpanded && (
        <div className="flex items-center justify-between gap-2 md:hidden">
          <p className="tabular-nums min-w-0 truncate text-xs font-medium text-tlc-ink">
            {compactSummary}
          </p>
          <div className="flex shrink-0 items-center gap-1.5">
            <button
              type="button"
              onClick={() => setIsMobileExpanded(true)}
              className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-elevated px-2.5 text-[11px] font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-canvas"
            >
              <Pencil className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Sửa</span>
            </button>
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-elevated px-2.5 text-[11px] font-medium text-tlc-muted transition-colors hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-canvas"
            >
              <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Xóa</span>
            </button>
          </div>
        </div>
      )}

      {/* Expanded form: always visible on desktop; toggled on mobile */}
      <div
        className={cn(
          "space-y-3",
          hasFilter && !isMobileExpanded ? "hidden md:block" : "block",
        )}
      >
        <div className="grid grid-cols-1 gap-3 md:grid-cols-2 md:gap-4">
          <div className="min-w-0 space-y-2">
            <div>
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
            <ScrollRail
              wrapFrom="md"
              fadeBgClassName="from-tlc-surface"
              role="group"
              aria-label="Chọn nhanh vốn tự có"
            >
              {EQUITY_PRESETS.map((preset) => {
                const active = equityBudget === preset.value;
                return (
                  <button
                    key={preset.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => handleApplyEquityPreset(preset.value)}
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
          </div>

          <div className="min-w-0 space-y-2">
            <div>
              <label
                htmlFor="compare-budget-monthly"
                className="mb-1 block text-xs font-semibold text-tlc-muted"
              >
                Trả / tích lũy tối đa / tháng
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
            {showMonthlyPresets && (
              <ScrollRail
                wrapFrom="md"
                fadeBgClassName="from-tlc-surface"
                role="group"
                aria-label="Chọn nhanh mức trả hàng tháng"
              >
                {MONTHLY_PRESETS.map((preset) => {
                  const active = monthlyBudget === preset.value;
                  return (
                    <button
                      key={preset.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => handleApplyMonthlyPreset(preset.value)}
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
            )}
          </div>
        </div>

        {hasFilter && (
          <div className="flex items-center justify-end gap-2 border-t border-tlc-border pt-2.5">
            <button
              type="button"
              onClick={handleReset}
              className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-[4px] border border-tlc-border bg-tlc-elevated px-2.5 text-[11px] font-medium text-tlc-muted transition-colors hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-canvas"
            >
              <RotateCcw className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Xóa mức</span>
            </button>
            <button
              type="button"
              onClick={() => setIsMobileExpanded(false)}
              className="inline-flex h-7 shrink-0 cursor-pointer items-center gap-1 whitespace-nowrap rounded-[4px] bg-tlc-pine px-2.5 text-[11px] font-medium text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover md:hidden"
            >
              <Check className="h-3 w-3 shrink-0" aria-hidden="true" />
              <span>Xong</span>
            </button>
          </div>
        )}
      </div>
    </section>
  );
}
