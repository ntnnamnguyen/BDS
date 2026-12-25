"use client";

import {
  adminCompactLabelClass,
  adminInputClass,
} from "@/components/admin/form-styles";
import type { PaymentSchemeLoanConfig } from "@/features/investment/policy-schema";

export function createEmptyLoanConfig(): PaymentSchemeLoanConfig {
  return {
    maxLtvPercent: 70,
    htlsLtvPercent: 70,
    htlsMonths: 24,
    htlsRate: 0,
    principalGraceMonths: 24,
    floatingInterestRate: 10.5,
    loanTermYears: 20,
    prepaymentFeePercent: 0,
  };
}

function parseFiniteNumber(raw: string, fallback = 0): number {
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

interface SchemeLoanConfigSectionProps {
  loanConfig: PaymentSchemeLoanConfig | null | undefined;
  onChange: (next: PaymentSchemeLoanConfig | null) => void;
}

export function SchemeLoanConfigSection({
  loanConfig,
  onChange,
}: SchemeLoanConfigSectionProps) {
  const updateField = (patch: Partial<PaymentSchemeLoanConfig>) => {
    if (!loanConfig) return;
    onChange({ ...loanConfig, ...patch });
  };

  return (
    <div className="border-t border-slate-100 pt-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h5 className="text-xs font-bold uppercase tracking-wider text-slate-600">
          Cấu hình vay 2 ngưỡng (HTLS / LTV tối đa)
        </h5>
        <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={Boolean(loanConfig)}
            onChange={(event) =>
              onChange(
                event.target.checked
                  ? loanConfig ?? createEmptyLoanConfig()
                  : null,
              )
            }
            className="h-4 w-4 rounded border-slate-300"
          />
          <span>Áp dụng gói vay ngân hàng</span>
        </label>
      </div>
      {loanConfig && (
        <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className={adminCompactLabelClass}>Vay tối đa (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={loanConfig.maxLtvPercent}
              onChange={(event) =>
                updateField({
                  maxLtvPercent: parseFiniteNumber(event.target.value, 70),
                })
              }
              className={`${adminInputClass} mt-1 tabular-nums`}
            />
          </div>
          <div>
            <label className={adminCompactLabelClass}>Trần HTLS (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              value={loanConfig.htlsLtvPercent}
              onChange={(event) =>
                updateField({
                  htlsLtvPercent: parseFiniteNumber(event.target.value, 70),
                })
              }
              className={`${adminInputClass} mt-1 tabular-nums`}
            />
          </div>
          <div>
            <label className={adminCompactLabelClass}>HTLS (tháng)</label>
            <input
              type="number"
              min={0}
              max={120}
              value={loanConfig.htlsMonths}
              onChange={(event) =>
                updateField({
                  htlsMonths: Math.floor(
                    parseFiniteNumber(event.target.value, 24),
                  ),
                })
              }
              className={`${adminInputClass} mt-1 tabular-nums`}
            />
          </div>
          <div>
            <label className={adminCompactLabelClass}>
              Lãi suất HTLS (%/năm)
            </label>
            <input
              type="number"
              min={0}
              max={30}
              step={0.1}
              value={loanConfig.htlsRate}
              onChange={(event) =>
                updateField({
                  htlsRate: parseFiniteNumber(event.target.value, 0),
                })
              }
              className={`${adminInputClass} mt-1 tabular-nums`}
            />
          </div>
          <div>
            <label className={adminCompactLabelClass}>
              Ân hạn gốc (tháng)
            </label>
            <input
              type="number"
              min={0}
              max={120}
              value={loanConfig.principalGraceMonths ?? loanConfig.htlsMonths}
              onChange={(event) =>
                updateField({
                  principalGraceMonths: Math.floor(
                    parseFiniteNumber(
                      event.target.value,
                      loanConfig.htlsMonths,
                    ),
                  ),
                })
              }
              className={`${adminInputClass} mt-1 tabular-nums`}
            />
          </div>
          <div>
            <label className={adminCompactLabelClass}>
              Lãi thả nổi (%/năm)
            </label>
            <input
              type="number"
              min={0}
              max={30}
              step={0.1}
              value={loanConfig.floatingInterestRate}
              onChange={(event) =>
                updateField({
                  floatingInterestRate: parseFiniteNumber(
                    event.target.value,
                    10.5,
                  ),
                })
              }
              className={`${adminInputClass} mt-1 tabular-nums`}
            />
          </div>
          <div>
            <label className={adminCompactLabelClass}>Kỳ hạn (năm)</label>
            <input
              type="number"
              min={1}
              max={40}
              value={loanConfig.loanTermYears}
              onChange={(event) =>
                updateField({
                  loanTermYears: Math.max(
                    1,
                    Math.floor(parseFiniteNumber(event.target.value, 20)),
                  ),
                })
              }
              className={`${adminInputClass} mt-1 tabular-nums`}
            />
          </div>
          <div>
            <label className={adminCompactLabelClass}>
              Phí trả trước hạn (%)
            </label>
            <input
              type="number"
              min={0}
              max={20}
              step={0.1}
              value={loanConfig.prepaymentFeePercent}
              onChange={(event) =>
                updateField({
                  prepaymentFeePercent: parseFiniteNumber(
                    event.target.value,
                    0,
                  ),
                })
              }
              className={`${adminInputClass} mt-1 tabular-nums`}
            />
          </div>
        </div>
      )}
    </div>
  );
}
