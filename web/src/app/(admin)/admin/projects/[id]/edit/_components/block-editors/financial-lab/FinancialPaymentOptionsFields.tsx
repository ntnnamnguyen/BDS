"use client";

import type { FinancialLabBlockData } from "@/features/projects/schemas";

import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "../styles";

type PaymentOptions = FinancialLabBlockData["paymentOptions"];
type NumericPaymentOptionKey =
  | "earlyDiscountPercent"
  | "gracePeriodMonths"
  | "maxLtvPercent"
  | "promoInterestRate"
  | "floatingInterestRate"
  | "loanTermYears";

interface NumericFieldSpec {
  key: NumericPaymentOptionKey;
  label: string;
  min: number;
  max: number;
  step?: number;
  minFallback?: number;
}

const PAYMENT_OPTION_FIELDS: readonly NumericFieldSpec[] = [
  { key: "earlyDiscountPercent", label: "CK TT sớm (%)", min: 0, max: 50, step: 0.5 },
  { key: "gracePeriodMonths", label: "Ân hạn / HTLS (tháng)", min: 0, max: 120 },
  { key: "maxLtvPercent", label: "Vay tối đa (%)", min: 0, max: 100 },
  { key: "promoInterestRate", label: "LS trong HTLS (%/năm)", min: 0, max: 30, step: 0.1 },
  { key: "floatingInterestRate", label: "LS thả nổi cơ sở (%/năm)", min: 0, max: 30, step: 0.1 },
  { key: "loanTermYears", label: "Kỳ hạn vay (năm)", min: 1, max: 40, minFallback: 1 },
];

export function FinancialPaymentOptionsFields({
  paymentOptions,
  onUpdate,
}: {
  paymentOptions: PaymentOptions;
  onUpdate: (patch: Partial<PaymentOptions>) => void;
}) {
  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
      <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
        Chính sách vay &amp; chiết khấu mặc định
      </p>
      <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
        {PAYMENT_OPTION_FIELDS.map((field) => {
          const fallback = field.minFallback ?? 0;
          return (
            <div key={field.key}>
              <label className={labelClass}>{field.label}</label>
              <input
                type="number"
                min={field.min}
                max={field.max}
                step={field.step}
                value={paymentOptions[field.key]}
                onChange={(event) =>
                  onUpdate({
                    [field.key]: Math.max(
                      fallback,
                      Number(event.target.value) || fallback,
                    ),
                  })
                }
                className={inputClass}
              />
            </div>
          );
        })}
      </div>
    </div>
  );
}
