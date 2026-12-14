"use client";

import { Plus, Trash2 } from "lucide-react";

import type { FinancialLabBlockData } from "@/features/projects/schemas";

import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "./styles";

export function FinancialLabFields({
  data,
  onChange,
}: {
  data: FinancialLabBlockData;
  onChange: (next: FinancialLabBlockData) => void;
}) {
  const milestones = data.paymentOptions.installmentMilestones ?? [];
  const updatePaymentOptions = (
    patch: Record<string, FinancialLabBlockData["paymentOptions"][keyof FinancialLabBlockData["paymentOptions"]]>,
  ) =>
    onChange({
      ...data,
      paymentOptions: {
        ...data.paymentOptions,
        ...patch,
      } as FinancialLabBlockData["paymentOptions"],
    });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Tagline</label>
          <input
            type="text"
            value={data.tagline ?? ""}
            onChange={(e) => onChange({ ...data, tagline: e.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Tiêu đề chính</label>
          <input
            type="text"
            required
            value={data.heading}
            onChange={(e) => onChange({ ...data, heading: e.target.value })}
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Mô tả</label>
        <textarea
          rows={2}
          required
          value={data.description}
          onChange={(e) => onChange({ ...data, description: e.target.value })}
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Giá căn mặc định (VNĐ)</label>
          <input
            type="number"
            min={0}
            step={100_000_000}
            value={data.defaultPropertyPrice}
            onChange={(e) =>
              onChange({
                ...data,
                defaultPropertyPrice: Math.max(0, Number(e.target.value) || 0),
              })
            }
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Giá thuê mặc định / tháng (VNĐ)</label>
          <input
            type="number"
            min={0}
            step={1_000_000}
            value={data.defaultMonthlyRent}
            onChange={(e) =>
              onChange({
                ...data,
                defaultMonthlyRent: Math.max(0, Number(e.target.value) || 0),
              })
            }
            className={inputClass}
          />
        </div>
      </div>

      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
        <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
          Chính sách vay &amp; chiết khấu mặc định
        </p>
        <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
          <div>
            <label className={labelClass}>CK TT sớm (%)</label>
            <input
              type="number"
              min={0}
              max={50}
              step={0.5}
              value={data.paymentOptions.earlyDiscountPercent}
              onChange={(e) =>
                updatePaymentOptions({
                  earlyDiscountPercent: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Ân hạn / HTLS (tháng)</label>
            <input
              type="number"
              min={0}
              max={120}
              value={data.paymentOptions.gracePeriodMonths}
              onChange={(e) =>
                updatePaymentOptions({
                  gracePeriodMonths: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Vay tối đa (%)</label>
            <input
              type="number"
              min={0}
              max={95}
              value={data.paymentOptions.maxLtvPercent}
              onChange={(e) =>
                updatePaymentOptions({
                  maxLtvPercent: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>LS trong HTLS (%/năm)</label>
            <input
              type="number"
              min={0}
              max={30}
              step={0.1}
              value={data.paymentOptions.promoInterestRate}
              onChange={(e) =>
                updatePaymentOptions({
                  promoInterestRate: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>LS thả nổi cơ sở (%/năm)</label>
            <input
              type="number"
              min={0}
              max={30}
              step={0.1}
              value={data.paymentOptions.floatingInterestRate}
              onChange={(e) =>
                updatePaymentOptions({
                  floatingInterestRate: Math.max(0, Number(e.target.value) || 0),
                })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label className={labelClass}>Kỳ hạn vay (năm)</label>
            <input
              type="number"
              min={1}
              max={40}
              value={data.paymentOptions.loanTermYears}
              onChange={(e) =>
                updatePaymentOptions({
                  loanTermYears: Math.max(1, Number(e.target.value) || 1),
                })
              }
              className={inputClass}
            />
          </div>
        </div>
      </div>

      <div className="space-y-3">
        <div className="flex items-center justify-between">
          <label className={labelClass}>Lịch thanh toán theo tiến độ ({milestones.length} đợt)</label>
          <button
            type="button"
            onClick={() =>
              updatePaymentOptions({
                installmentMilestones: [
                  ...milestones,
                  {
                    label: `Đợt ${milestones.length + 1}`,
                    monthOffset: milestones.length * 6,
                    percent: 10,
                  },
                ],
              })
            }
            className="inline-flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-2.5 py-1 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3]"
          >
            <Plus size={13} /> Thêm đợt
          </button>
        </div>

        {milestones.map((item, idx) => (
          <div
            key={idx}
            className="grid grid-cols-12 gap-2 items-end rounded-lg border border-slate-200 bg-slate-50/50 p-2.5"
          >
            <div className="col-span-6">
              <label className={labelClass}>Tên đợt</label>
              <input
                type="text"
                value={item.label}
                onChange={(e) => {
                  const next = [...milestones];
                  next[idx] = { ...item, label: e.target.value };
                  updatePaymentOptions({ installmentMilestones: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="col-span-3">
              <label className={labelClass}>Tháng thứ</label>
              <input
                type="number"
                min={0}
                value={item.monthOffset}
                onChange={(e) => {
                  const next = [...milestones];
                  next[idx] = {
                    ...item,
                    monthOffset: Math.max(0, Number(e.target.value) || 0),
                  };
                  updatePaymentOptions({ installmentMilestones: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="col-span-2">
              <label className={labelClass}>Tỷ lệ (%)</label>
              <input
                type="number"
                min={0}
                max={100}
                value={item.percent}
                onChange={(e) => {
                  const next = [...milestones];
                  next[idx] = {
                    ...item,
                    percent: Math.max(0, Number(e.target.value) || 0),
                  };
                  updatePaymentOptions({ installmentMilestones: next });
                }}
                className={inputClass}
              />
            </div>
            <div className="col-span-1 flex justify-end">
              <button
                type="button"
                onClick={() =>
                  updatePaymentOptions({
                    installmentMilestones: milestones.filter((_, i) => i !== idx),
                  })
                }
                className="rounded-lg p-2 text-slate-400 hover:text-red-600"
              >
                <Trash2 size={14} />
              </button>
            </div>
          </div>
        ))}
      </div>

      <div>
        <label className={labelClass}>Lưu ý rủi ro &amp; giả định (mỗi dòng 1 ý)</label>
        <textarea
          rows={3}
          value={(data.riskNotes ?? []).join("\n")}
          onChange={(e) =>
            onChange({
              ...data,
              riskNotes: e.target.value
                .split("\n")
                .map((line) => line.trim())
                .filter(Boolean),
            })
          }
          className={inputClass}
        />
      </div>
    </div>
  );
}
