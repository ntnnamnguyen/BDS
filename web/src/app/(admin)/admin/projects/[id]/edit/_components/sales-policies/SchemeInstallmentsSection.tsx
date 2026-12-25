"use client";

import { useState } from "react";
import { Plus, Sparkles, Trash2 } from "lucide-react";

import {
  adminCompactLabelClass,
  adminInputClass,
} from "@/components/admin/form-styles";
import type {
  PaymentInstallment,
  PaymentInstallmentTiming,
  ScheduleTimingKind,
} from "@/features/investment/policy-schema";

import {
  generateRepeatedInstallments,
  reindexInstallments,
} from "./policy-form-defaults";

const TIMING_LABELS: Record<ScheduleTimingKind, string> = {
  MILESTONE_EVENT: "Mốc sự kiện (tháng)",
  DAYS_AFTER_PREV: "Cách đợt trước (ngày)",
  FIXED_DATE: "Ngày cố định",
  QUARTER: "Quý / Năm",
};

function parseFiniteNumber(raw: string, fallback = 0): number {
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

function buildTimingForKind(kind: ScheduleTimingKind): PaymentInstallmentTiming {
  switch (kind) {
    case "DAYS_AFTER_PREV":
      return { kind: "DAYS_AFTER_PREV", daysAfterPrev: 60 };
    case "FIXED_DATE":
      return { kind: "FIXED_DATE", fixedDate: "2026-06-15" };
    case "QUARTER":
      return { kind: "QUARTER", quarter: 1, year: 2027 };
    case "MILESTONE_EVENT":
    default:
      return { kind: "MILESTONE_EVENT", monthOffset: 0, milestoneEvent: "" };
  }
}

interface SchemeInstallmentsSectionProps {
  installments: ReadonlyArray<PaymentInstallment>;
  batchStartOrder: number;
  onBatchStartOrderChange: (value: number) => void;
  onChange: (next: PaymentInstallment[]) => void;
}

export function SchemeInstallmentsSection({
  installments,
  batchStartOrder,
  onBatchStartOrderChange,
  onChange,
}: SchemeInstallmentsSectionProps) {
  const [batchCount, setBatchCount] = useState(8);
  const [batchPercent, setBatchPercent] = useState(5);
  const [batchDays, setBatchDays] = useState(60);
  const [batchLabelPrefix, setBatchLabelPrefix] = useState("Đợt tiến độ");

  const handleUpdateInstallment = (
    idx: number,
    patch: Partial<PaymentInstallment>,
  ) => {
    onChange(
      installments.map((item, i) => (i === idx ? { ...item, ...patch } : item)),
    );
  };

  const handleToggleContractSigningMilestone = (
    idx: number,
    checked: boolean,
  ) => {
    onChange(
      installments.map((item, i) => ({
        ...item,
        isContractSigningMilestone: checked
          ? i === idx
          : i === idx
            ? false
            : item.isContractSigningMilestone,
      })),
    );
  };

  const handleAddInstallment = () => {
    const nextOrder = installments.length + 1;
    onChange(
      reindexInstallments([
        ...installments,
        {
          order: nextOrder,
          label: `Đợt ${nextOrder}`,
          timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 60 },
          buyerPercent: 0,
          bankPercent: 0,
          includeKpbt: false,
        },
      ]),
    );
  };

  const handleRemoveInstallment = (idx: number) => {
    if (installments.length <= 1) return;
    onChange(reindexInstallments(installments.filter((_, i) => i !== idx)));
  };

  const handleGenerate = () => {
    const generated = generateRepeatedInstallments({
      count: batchCount,
      percentPerInstallment: batchPercent,
      daysInterval: batchDays,
      labelPrefix: batchLabelPrefix,
      startOrder: batchStartOrder,
    });
    const insertAt = Math.max(
      0,
      Math.min(installments.length, batchStartOrder - 1),
    );
    const merged = [
      ...installments.slice(0, insertAt),
      ...generated,
      ...installments.slice(insertAt),
    ];
    onChange(reindexInstallments(merged));
  };

  return (
    <div className="border-t border-slate-100 pt-4 space-y-3">
      <div className="rounded-lg border border-emerald-200 bg-emerald-50/50 p-3 space-y-2.5">
        <div className="flex items-center gap-1.5 text-xs font-bold text-[#1F3A32]">
          <Sparkles size={14} aria-hidden="true" />
          <span>Sinh nhanh đợt lặp</span>
        </div>
        <div className="grid gap-2 sm:grid-cols-6 items-end">
          <div>
            <label className={adminCompactLabelClass}>Số đợt</label>
            <input
              type="number"
              min={1}
              max={40}
              value={batchCount}
              onChange={(event) =>
                setBatchCount(
                  Math.max(1, Math.floor(parseFiniteNumber(event.target.value, 8))),
                )
              }
              className={`${adminInputClass} mt-1 tabular-nums`}
            />
          </div>
          <div>
            <label className={adminCompactLabelClass}>Mỗi đợt (%)</label>
            <input
              type="number"
              min={0}
              max={100}
              step={0.5}
              value={batchPercent}
              onChange={(event) =>
                setBatchPercent(parseFiniteNumber(event.target.value, 5))
              }
              className={`${adminInputClass} mt-1 tabular-nums`}
            />
          </div>
          <div>
            <label className={adminCompactLabelClass}>Cách nhau (ngày)</label>
            <input
              type="number"
              min={0}
              max={3650}
              value={batchDays}
              onChange={(event) =>
                setBatchDays(
                  Math.max(0, Math.floor(parseFiniteNumber(event.target.value, 60))),
                )
              }
              className={`${adminInputClass} mt-1 tabular-nums`}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={adminCompactLabelClass}>Nhãn gốc</label>
            <input
              type="text"
              value={batchLabelPrefix}
              onChange={(event) => setBatchLabelPrefix(event.target.value)}
              className={`${adminInputClass} mt-1`}
            />
          </div>
          <div>
            <label className={adminCompactLabelClass}>Từ vị trí #</label>
            <input
              type="number"
              min={1}
              max={60}
              value={batchStartOrder}
              onChange={(event) =>
                onBatchStartOrderChange(
                  Math.max(1, Math.floor(parseFiniteNumber(event.target.value, 1))),
                )
              }
              className={`${adminInputClass} mt-1 tabular-nums`}
            />
          </div>
        </div>
        <div className="flex justify-end">
          <button
            type="button"
            onClick={handleGenerate}
            className="inline-flex items-center gap-1.5 rounded-md bg-[#1F3A32] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#162B25] cursor-pointer"
          >
            <Sparkles size={12} aria-hidden="true" />
            <span>Chèn {batchCount} đợt lặp</span>
          </button>
        </div>
      </div>

      <div className="flex items-center justify-between gap-2">
        <h5 className="text-xs font-bold uppercase tracking-wider text-slate-600">
          Lịch đợt thanh toán ({installments.length})
        </h5>
        <button
          type="button"
          onClick={handleAddInstallment}
          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
        >
          <Plus size={12} aria-hidden="true" />
          <span>Thêm đợt</span>
        </button>
      </div>

      <div className="overflow-x-auto rounded-lg border border-slate-200">
        <table className="w-full min-w-[840px] text-left text-xs">
          <thead className="bg-slate-50 text-[10px] font-bold uppercase tracking-wider text-slate-500">
            <tr>
              <th className="px-2 py-2 w-10">#</th>
              <th className="px-2 py-2">Nhãn đợt</th>
              <th className="px-2 py-2 w-40">Kiểu mốc</th>
              <th className="px-2 py-2 w-36">Giá trị mốc</th>
              <th className="px-2 py-2 w-20">Khách %</th>
              <th className="px-2 py-2 w-20">NH %</th>
              <th className="px-2 py-2 w-14 text-center" title="Mốc ký HĐMB">HĐMB</th>
              <th className="px-2 py-2 w-14 text-center">KPBT</th>
              <th className="px-2 py-2 w-14 text-center">BG</th>
              <th className="px-2 py-2 w-10" />
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {installments.map((row, idx) => (
              <tr key={`${row.order}-${idx}`} className="align-middle">
                <td className="px-2 py-1.5 font-mono text-slate-500">
                  {idx + 1}
                </td>
                <td className="px-2 py-1.5">
                  <input
                    type="text"
                    value={row.label}
                    onChange={(event) =>
                      handleUpdateInstallment(idx, {
                        label: event.target.value,
                      })
                    }
                    aria-label={`Nhãn đợt ${idx + 1}`}
                    className="w-full rounded border border-slate-200 px-2 py-1 text-xs"
                  />
                </td>
                <td className="px-2 py-1.5">
                  <select
                    value={row.timing.kind}
                    onChange={(event) =>
                      handleUpdateInstallment(idx, {
                        timing: buildTimingForKind(
                          event.target.value as ScheduleTimingKind,
                        ),
                      })
                    }
                    aria-label={`Kiểu mốc đợt ${idx + 1}`}
                    className="w-full rounded border border-slate-200 px-2 py-1 text-xs"
                  >
                    {(Object.keys(TIMING_LABELS) as ScheduleTimingKind[]).map(
                      (kind) => (
                        <option key={kind} value={kind}>
                          {TIMING_LABELS[kind]}
                        </option>
                      ),
                    )}
                  </select>
                </td>
                <td className="px-2 py-1.5">
                  {row.timing.kind === "DAYS_AFTER_PREV" && (
                    <input
                      type="number"
                      min={0}
                      max={3650}
                      value={row.timing.daysAfterPrev ?? 0}
                      onChange={(event) =>
                        handleUpdateInstallment(idx, {
                          timing: {
                            ...row.timing,
                            daysAfterPrev: Math.max(
                              0,
                              parseFiniteNumber(event.target.value, 0),
                            ),
                          },
                        })
                      }
                      aria-label={`Số ngày đợt ${idx + 1}`}
                      className="w-full rounded border border-slate-200 px-2 py-1 text-xs tabular-nums"
                    />
                  )}
                  {row.timing.kind === "MILESTONE_EVENT" && (
                    <input
                      type="number"
                      min={0}
                      max={240}
                      value={row.timing.monthOffset ?? 0}
                      onChange={(event) =>
                        handleUpdateInstallment(idx, {
                          timing: {
                            ...row.timing,
                            monthOffset: Math.max(
                              0,
                              parseFiniteNumber(event.target.value, 0),
                            ),
                          },
                        })
                      }
                      aria-label={`Tháng thứ đợt ${idx + 1}`}
                      className="w-full rounded border border-slate-200 px-2 py-1 text-xs tabular-nums"
                    />
                  )}
                  {row.timing.kind === "FIXED_DATE" && (
                    <input
                      type="date"
                      value={row.timing.fixedDate ?? "2026-06-15"}
                      onChange={(event) =>
                        handleUpdateInstallment(idx, {
                          timing: {
                            ...row.timing,
                            fixedDate: event.target.value,
                          },
                        })
                      }
                      aria-label={`Ngày cố định đợt ${idx + 1}`}
                      className="w-full rounded border border-slate-200 px-2 py-1 text-xs"
                    />
                  )}
                  {row.timing.kind === "QUARTER" && (
                    <div className="flex gap-1">
                      <input
                        type="number"
                        min={1}
                        max={4}
                        value={row.timing.quarter ?? 1}
                        onChange={(event) =>
                          handleUpdateInstallment(idx, {
                            timing: {
                              ...row.timing,
                              quarter: Math.min(
                                4,
                                Math.max(
                                  1,
                                  Math.floor(
                                    parseFiniteNumber(event.target.value, 1),
                                  ),
                                ),
                              ),
                            },
                          })
                        }
                        aria-label={`Quý đợt ${idx + 1}`}
                        className="w-12 rounded border border-slate-200 px-1.5 py-1 text-xs tabular-nums"
                      />
                      <input
                        type="number"
                        min={2020}
                        max={2100}
                        value={row.timing.year ?? 2027}
                        onChange={(event) =>
                          handleUpdateInstallment(idx, {
                            timing: {
                              ...row.timing,
                              year: Math.min(
                                2100,
                                Math.max(
                                  2020,
                                  Math.floor(
                                    parseFiniteNumber(event.target.value, 2027),
                                  ),
                                ),
                              ),
                            },
                          })
                        }
                        aria-label={`Năm đợt ${idx + 1}`}
                        className="w-20 rounded border border-slate-200 px-1.5 py-1 text-xs tabular-nums"
                      />
                    </div>
                  )}
                </td>
                <td className="px-2 py-1.5">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={row.buyerPercent}
                    onChange={(event) =>
                      handleUpdateInstallment(idx, {
                        buyerPercent: Math.max(
                          0,
                          parseFiniteNumber(event.target.value, 0),
                        ),
                      })
                    }
                    aria-label={`% khách đóng đợt ${idx + 1}`}
                    className="w-full rounded border border-slate-200 px-2 py-1 text-xs tabular-nums"
                  />
                </td>
                <td className="px-2 py-1.5">
                  <input
                    type="number"
                    min={0}
                    max={100}
                    step={0.5}
                    value={row.bankPercent}
                    onChange={(event) =>
                      handleUpdateInstallment(idx, {
                        bankPercent: Math.max(
                          0,
                          parseFiniteNumber(event.target.value, 0),
                        ),
                      })
                    }
                    aria-label={`% ngân hàng đợt ${idx + 1}`}
                    className="w-full rounded border border-slate-200 px-2 py-1 text-xs tabular-nums"
                  />
                </td>
                <td className="px-2 py-1.5 text-center">
                  <input
                    type="checkbox"
                    checked={Boolean(row.isContractSigningMilestone)}
                    title="Mốc ký HĐMB"
                    onChange={(event) =>
                      handleToggleContractSigningMilestone(
                        idx,
                        event.target.checked,
                      )
                    }
                    aria-label={`Mốc ký HĐMB đợt ${idx + 1}`}
                    className="h-3.5 w-3.5 rounded border-slate-300"
                  />
                </td>
                <td className="px-2 py-1.5 text-center">
                  <input
                    type="checkbox"
                    checked={row.includeKpbt}
                    onChange={(event) =>
                      handleUpdateInstallment(idx, {
                        includeKpbt: event.target.checked,
                      })
                    }
                    aria-label={`Gồm KPBT đợt ${idx + 1}`}
                    className="h-3.5 w-3.5 rounded border-slate-300"
                  />
                </td>
                <td className="px-2 py-1.5 text-center">
                  <input
                    type="checkbox"
                    checked={Boolean(row.isHandoverMilestone)}
                    onChange={(event) =>
                      handleUpdateInstallment(idx, {
                        isHandoverMilestone: event.target.checked,
                      })
                    }
                    aria-label={`Mốc bàn giao đợt ${idx + 1}`}
                    className="h-3.5 w-3.5 rounded border-slate-300"
                  />
                </td>
                <td className="px-2 py-1.5 text-center">
                  <button
                    type="button"
                    disabled={installments.length <= 1}
                    onClick={() => handleRemoveInstallment(idx)}
                    aria-label={`Xóa đợt ${idx + 1}`}
                    className="text-red-500 hover:text-red-700 disabled:opacity-30 cursor-pointer"
                  >
                    <Trash2 size={13} aria-hidden="true" />
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
