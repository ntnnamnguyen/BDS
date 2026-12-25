"use client";

import { useMemo } from "react";
import { AlertTriangle, CheckCircle2 } from "lucide-react";

import { evaluatePaymentScheme } from "@/features/investment/policy-engine";
import {
  paymentSchemeSchema,
  type PaymentScheme,
} from "@/features/investment/policy-schema";

import { formatPolicyVnd } from "./policy-form-defaults";

function parseFiniteNumber(raw: string, fallback = 0): number {
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

interface SchemeLivePreviewCardProps {
  scheme: PaymentScheme;
  defaultOpportunityRatePercent: number;
  samplePrice: number;
  onSamplePriceChange: (value: number) => void;
}

export function SchemeLivePreviewCard({
  scheme,
  defaultOpportunityRatePercent,
  samplePrice,
  onSamplePriceChange,
}: SchemeLivePreviewCardProps) {
  const totalBuyerPercent = scheme.installments.reduce(
    (sum, item) => sum + item.buyerPercent,
    0,
  );
  const totalBankPercent = scheme.installments.reduce(
    (sum, item) => sum + item.bankPercent,
    0,
  );
  const totalPercent =
    Math.round((totalBuyerPercent + totalBankPercent) * 100) / 100;
  const isTotalExact100 = Math.abs(totalPercent - 100) < 0.01;

  const livePreview = useMemo(() => {
    const parsed = paymentSchemeSchema.safeParse(scheme);
    if (!parsed.success) {
      return {
        ok: false as const,
        message:
          parsed.error.issues[0]?.message ?? "Dữ liệu phương án chưa hợp lệ.",
      };
    }
    const evaluated = evaluatePaymentScheme({
      scheme: parsed.data,
      listedPriceWithVat: Math.max(0, samplePrice),
      opportunityRatePercent: defaultOpportunityRatePercent,
    });
    return {
      ok: true as const,
      evaluated,
    };
  }, [scheme, defaultOpportunityRatePercent, samplePrice]);

  return (
    <div className="border-t border-slate-100 pt-4 space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <h5 className="text-xs font-bold uppercase tracking-wider text-slate-600">
            Xem trước trực tiếp (Live Preview)
          </h5>
          {isTotalExact100 ? (
            <span className="inline-flex items-center gap-1 rounded border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
              <CheckCircle2 size={12} aria-hidden="true" />
              Tổng {totalPercent}%
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 rounded border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
              <AlertTriangle size={12} aria-hidden="true" />
              Tổng {totalPercent}% (lệch 100%)
            </span>
          )}
        </div>
        <div className="flex items-center gap-2">
          <label
            htmlFor="sp-sample-price"
            className="text-xs text-slate-600 shrink-0"
          >
            Giá niêm yết giả định:
          </label>
          <input
            id="sp-sample-price"
            type="number"
            min={0}
            step={500_000_000}
            value={samplePrice}
            onChange={(event) =>
              onSamplePriceChange(
                Math.max(
                  0,
                  parseFiniteNumber(event.target.value, 10_000_000_000),
                ),
              )
            }
            className="w-44 rounded-lg border border-slate-300 bg-white px-2.5 py-1 text-xs tabular-nums"
          />
        </div>
      </div>

      {livePreview.ok ? (
        <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 sm:grid-cols-2 lg:grid-cols-5">
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Giá sau chiết khấu
            </p>
            <p className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
              {formatPolicyVnd(
                livePreview.evaluated.pricing.effectivePriceWithVat,
              )}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              Tổng chiết khấu
            </p>
            <p className="mt-0.5 text-sm font-bold text-emerald-700 tabular-nums">
              {formatPolicyVnd(
                livePreview.evaluated.pricing.totalDiscountWithVat,
              )}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              PV_cost (r = {defaultOpportunityRatePercent}%)
            </p>
            <p className="mt-0.5 text-sm font-bold text-[#1F3A32] tabular-nums">
              {formatPolicyVnd(livePreview.evaluated.pvCost)}
            </p>
          </div>
          <div>
            <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
              KPBT ({scheme.kpbtPercent}%)
            </p>
            <p className="mt-0.5 text-sm font-bold text-slate-900 tabular-nums">
              {formatPolicyVnd(livePreview.evaluated.pricing.kpbtAmount)}
            </p>
            {livePreview.evaluated.pricing.isKpbtEstimated && (
              <p className="text-[10px] text-amber-700">
                Tạm tính theo giá trước VAT ước tính
              </p>
            )}
          </div>
          <div>
            {scheme.category === "EARLY_PAYMENT" ? (
              <>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Vốn TTS cần sẵn (≤ 60 ngày)
                </p>
                <p className="mt-0.5 text-sm font-bold text-[#1F3A32] tabular-nums">
                  {formatPolicyVnd(
                    livePreview.evaluated.earlyPaymentUpfrontEquity ??
                      livePreview.evaluated.equityRequiredUntilHandover,
                  )}
                </p>
                <p className="text-[10px] text-slate-600 tabular-nums">
                  {livePreview.evaluated.earlyPaymentUpfrontPercent ?? 0}% giá
                  trị
                  {livePreview.evaluated.earlyPaymentIncludesKpbt
                    ? " · gồm KPBT"
                    : ""}
                </p>
              </>
            ) : (
              <>
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">
                  Vốn đến ký HĐMB
                </p>
                <p className="mt-0.5 text-sm font-bold text-[#1F3A32] tabular-nums">
                  {formatPolicyVnd(
                    livePreview.evaluated.equityRequiredUntilContract ?? 0,
                  )}
                </p>
                <p className="text-[10px] text-slate-600 tabular-nums">
                  {livePreview.evaluated.contractSigningBuyerPercent ?? 0}% ·{" "}
                  {livePreview.evaluated.contractSigningMilestoneSource ===
                  "EXPLICIT"
                    ? "Mốc đã chọn"
                    : livePreview.evaluated.contractSigningMilestoneSource ===
                        "INFERRED_LABEL"
                      ? "Tự nhận diện nhãn HĐMB"
                      : "Mặc định đợt 1"}
                </p>
              </>
            )}
          </div>
        </div>
      ) : (
        <div className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-xs text-amber-800">
          Chưa thể tính xem trước: {livePreview.message}
        </div>
      )}
    </div>
  );
}
