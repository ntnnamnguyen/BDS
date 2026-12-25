"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Copy,
  Plus,
  Sparkles,
  Trash2,
} from "lucide-react";

import {
  adminCompactLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/form-styles";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { evaluatePaymentScheme } from "@/features/investment/policy-engine";
import {
  paymentSchemeSchema,
  type DiscountBase,
  type DiscountKind,
  type KpbtBase,
  type PaymentInstallment,
  type PaymentInstallmentTiming,
  type PaymentScheme,
  type PaymentSchemeCategory,
  type PaymentSchemeLoanConfig,
  type PolicyDiscount,
  type ScheduleTimingKind,
} from "@/features/investment/policy-schema";

import {
  createDefaultPaymentScheme,
  formatPolicyVnd,
  generateRepeatedInstallments,
  reindexInstallments,
} from "./policy-form-defaults";

export interface SalesPolicyEditorInitialData {
  id?: string;
  versionCode: string;
  title: string;
  effectiveFrom: string;
  effectiveTo: string;
  sourceDocumentUrl: string;
  sourceDocumentName: string;
  note: string;
  defaultOpportunityRatePercent: number;
  schemes: PaymentScheme[];
}

export interface SalesPolicyEditorSubmitPayload {
  versionCode: string;
  title: string;
  effectiveFrom: string | null;
  effectiveTo: string | null;
  sourceDocumentUrl: string | null;
  sourceDocumentName: string | null;
  note: string | null;
  defaultParams: {
    defaultOpportunityRatePercent: number;
  };
  schemes: PaymentScheme[];
}

interface SalesPolicyEditorDialogProps {
  open: boolean;
  mode: "create" | "edit";
  initialData: SalesPolicyEditorInitialData | null;
  isPending: boolean;
  onOpenChange: (open: boolean) => void;
  onSubmit: (payload: SalesPolicyEditorSubmitPayload) => Promise<void> | void;
}

const CATEGORY_LABELS: Record<PaymentSchemeCategory, string> = {
  EARLY_PAYMENT: "Thanh toán sớm",
  INSTALLMENT: "Tiến độ chuẩn",
  HTLS_LOAN: "Vay HTLS",
  CUSTOM: "Tùy chỉnh",
};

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

function parseApplicableUnitTypes(raw: string): string[] {
  return raw
    .split(",")
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

function makeUniqueSchemeCode(
  base: string,
  schemes: ReadonlyArray<PaymentScheme>,
): string {
  const sanitized = base.replace(/[^a-zA-Z0-9_-]/g, "_") || "scheme";
  const used = new Set(schemes.map((item) => item.code.toLowerCase()));
  if (!used.has(sanitized.toLowerCase())) return sanitized;

  for (let i = 2; i <= 99; i += 1) {
    const candidate = `${sanitized}_${i}`;
    if (!used.has(candidate.toLowerCase())) return candidate;
  }
  return `${sanitized}_${Date.now().toString().slice(-4)}`;
}

function createEmptyLoanConfig(): PaymentSchemeLoanConfig {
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

function SalesPolicyEditorForm({
  mode,
  initialData,
  isPending,
  onCancel,
  onSubmit,
}: {
  mode: "create" | "edit";
  initialData: SalesPolicyEditorInitialData;
  isPending: boolean;
  onCancel: () => void;
  onSubmit: (payload: SalesPolicyEditorSubmitPayload) => Promise<void> | void;
}) {
  const [versionCode, setVersionCode] = useState(initialData.versionCode);
  const [title, setTitle] = useState(initialData.title);
  const [effectiveFrom, setEffectiveFrom] = useState(initialData.effectiveFrom);
  const [effectiveTo, setEffectiveTo] = useState(initialData.effectiveTo);
  const [sourceDocumentUrl, setSourceDocumentUrl] = useState(
    initialData.sourceDocumentUrl,
  );
  const [sourceDocumentName, setSourceDocumentName] = useState(
    initialData.sourceDocumentName,
  );
  const [note, setNote] = useState(initialData.note);
  const [defaultOpportunityRatePercent, setDefaultOpportunityRatePercent] =
    useState(initialData.defaultOpportunityRatePercent);
  const [schemes, setSchemes] = useState<PaymentScheme[]>(() =>
    initialData.schemes.length > 0
      ? structuredClone(initialData.schemes)
      : [createDefaultPaymentScheme("INSTALLMENT", 1)],
  );
  const [activeSchemeIndex, setActiveSchemeIndex] = useState(0);
  const [samplePrice, setSamplePrice] = useState(10_000_000_000);
  const [formError, setFormError] = useState<string | null>(null);

  // Batch generator state ("Sinh nhanh đợt lặp")
  const [batchCount, setBatchCount] = useState(8);
  const [batchPercent, setBatchPercent] = useState(5);
  const [batchDays, setBatchDays] = useState(60);
  const [batchLabelPrefix, setBatchLabelPrefix] = useState("Đợt tiến độ");
  const [batchStartOrder, setBatchStartOrder] = useState(
    (initialData.schemes[0]?.installments.length ?? 1) + 1,
  );

  const safeActiveIndex =
    activeSchemeIndex < schemes.length ? activeSchemeIndex : 0;
  const activeScheme = schemes[safeActiveIndex]!;

  const updateActiveScheme = (
    updater: (current: PaymentScheme) => PaymentScheme,
  ) => {
    setSchemes((prev) =>
      prev.map((item, idx) => (idx === safeActiveIndex ? updater(item) : item)),
    );
  };

  const handleAddScheme = (category: PaymentSchemeCategory = "INSTALLMENT") => {
    setSchemes((prev) => {
      const next = createDefaultPaymentScheme(category, prev.length + 1);
      next.code = makeUniqueSchemeCode(next.code, prev);
      const updated = [...prev, next];
      setActiveSchemeIndex(updated.length - 1);
      setBatchStartOrder(next.installments.length + 1);
      return updated;
    });
  };

  const handleCloneScheme = () => {
    setSchemes((prev) => {
      const cloned = structuredClone(activeScheme);
      cloned.code = makeUniqueSchemeCode(`${cloned.code}_copy`, prev);
      cloned.name = `${cloned.name} (Bản sao)`;
      const updated = [...prev, cloned];
      setActiveSchemeIndex(updated.length - 1);
      setBatchStartOrder(cloned.installments.length + 1);
      return updated;
    });
  };

  const handleDeleteScheme = () => {
    if (schemes.length <= 1) return;
    setSchemes((prev) => {
      const updated = prev.filter((_, idx) => idx !== safeActiveIndex);
      const nextIndex = Math.max(0, safeActiveIndex - 1);
      setActiveSchemeIndex(nextIndex);
      const nextScheme = updated[nextIndex];
      if (nextScheme) setBatchStartOrder(nextScheme.installments.length + 1);
      return updated;
    });
  };

  const handleAddDiscount = () => {
    updateActiveScheme((current) => ({
      ...current,
      discounts: [
        ...current.discounts,
        {
          order: current.discounts.length + 1,
          label: "Chiết khấu mới",
          kind: "PERCENT",
          value: 1,
          base: "WITH_VAT",
        },
      ],
    }));
  };

  const handleUpdateDiscount = (
    idx: number,
    patch: Partial<PolicyDiscount>,
  ) => {
    updateActiveScheme((current) => ({
      ...current,
      discounts: current.discounts.map((item, i) =>
        i === idx ? { ...item, ...patch } : item,
      ),
    }));
  };

  const handleRemoveDiscount = (idx: number) => {
    updateActiveScheme((current) => ({
      ...current,
      discounts: current.discounts
        .filter((_, i) => i !== idx)
        .map((item, i) => ({ ...item, order: i + 1 })),
    }));
  };

  const handleUpdateInstallment = (
    idx: number,
    patch: Partial<PaymentInstallment>,
  ) => {
    updateActiveScheme((current) => ({
      ...current,
      installments: current.installments.map((item, i) =>
        i === idx ? { ...item, ...patch } : item,
      ),
    }));
  };

  const handleToggleContractSigningMilestone = (
    idx: number,
    checked: boolean,
  ) => {
    updateActiveScheme((current) => ({
      ...current,
      installments: current.installments.map((item, i) => ({
        ...item,
        isContractSigningMilestone: checked
          ? i === idx
          : i === idx
            ? false
            : item.isContractSigningMilestone,
      })),
    }));
  };

  const handleAddInstallment = () => {
    updateActiveScheme((current) => {
      const nextOrder = current.installments.length + 1;
      return {
        ...current,
        installments: reindexInstallments([
          ...current.installments,
          {
            order: nextOrder,
            label: `Đợt ${nextOrder}`,
            timing: { kind: "DAYS_AFTER_PREV", daysAfterPrev: 60 },
            buyerPercent: 0,
            bankPercent: 0,
            includeKpbt: false,
          },
        ]),
      };
    });
  };

  const handleRemoveInstallment = (idx: number) => {
    if (activeScheme.installments.length <= 1) return;
    updateActiveScheme((current) => ({
      ...current,
      installments: reindexInstallments(
        current.installments.filter((_, i) => i !== idx),
      ),
    }));
  };

  const handleGenerateRepeated = () => {
    const generated = generateRepeatedInstallments({
      count: batchCount,
      percentPerInstallment: batchPercent,
      daysInterval: batchDays,
      labelPrefix: batchLabelPrefix,
      startOrder: batchStartOrder,
    });

    updateActiveScheme((current) => {
      const insertAt = Math.max(
        0,
        Math.min(current.installments.length, batchStartOrder - 1),
      );
      const merged = [
        ...current.installments.slice(0, insertAt),
        ...generated,
        ...current.installments.slice(insertAt),
      ];
      return {
        ...current,
        installments: reindexInstallments(merged),
      };
    });
  };

  const totalBuyerPercent = activeScheme.installments.reduce(
    (sum, item) => sum + item.buyerPercent,
    0,
  );
  const totalBankPercent = activeScheme.installments.reduce(
    (sum, item) => sum + item.bankPercent,
    0,
  );
  const totalPercent = Math.round((totalBuyerPercent + totalBankPercent) * 100) / 100;
  const isTotalExact100 = Math.abs(totalPercent - 100) < 0.01;

  const livePreview = useMemo(() => {
    const parsed = paymentSchemeSchema.safeParse(activeScheme);
    if (!parsed.success) {
      return {
        ok: false as const,
        message: parsed.error.issues[0]?.message ?? "Dữ liệu phương án chưa hợp lệ.",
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
  }, [activeScheme, defaultOpportunityRatePercent, samplePrice]);

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);

    const trimmedCode = versionCode.trim();
    const trimmedTitle = title.trim();
    if (!trimmedCode || !trimmedTitle) {
      setFormError("Vui lòng nhập đầy đủ mã phiên bản và tiêu đề chính sách.");
      return;
    }

    const normalizedSchemes: PaymentScheme[] = [];
    for (let i = 0; i < schemes.length; i += 1) {
      const scheme = schemes[i]!;
      const parsed = paymentSchemeSchema.safeParse({
        ...scheme,
        discounts: scheme.discounts.map((d, idx) => ({ ...d, order: idx + 1 })),
        installments: reindexInstallments(scheme.installments),
      });
      if (!parsed.success) {
        setActiveSchemeIndex(i);
        setFormError(
          `Phương án "${scheme.name || scheme.code}": ${
            parsed.error.issues[0]?.message ?? "Dữ liệu không hợp lệ."
          }`,
        );
        return;
      }
      normalizedSchemes.push(parsed.data);
    }

    await onSubmit({
      versionCode: trimmedCode,
      title: trimmedTitle,
      effectiveFrom: effectiveFrom.trim() || null,
      effectiveTo: effectiveTo.trim() || null,
      sourceDocumentUrl: sourceDocumentUrl.trim() || null,
      sourceDocumentName: sourceDocumentName.trim() || null,
      note: note.trim() || null,
      defaultParams: {
        defaultOpportunityRatePercent: parseFiniteNumber(
          String(defaultOpportunityRatePercent),
          6,
        ),
      },
      schemes: normalizedSchemes,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <DialogHeader>
        <DialogTitle>
          {mode === "create"
            ? "Tạo bản nháp chính sách bán hàng"
            : `Chỉnh sửa bản nháp ${initialData.versionCode}`}
        </DialogTitle>
        <DialogDescription>
          Cấu hình thông tin phiên bản, danh sách phương án thanh toán, chiết
          khấu, gói vay 2 ngưỡng và lịch đợt.
        </DialogDescription>
      </DialogHeader>

      {formError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-sm text-red-800"
        >
          <AlertTriangle size={16} className="mt-0.5 shrink-0" aria-hidden="true" />
          <span>{formError}</span>
        </div>
      )}

      {/* Version metadata */}
      <section className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4">
        <h4 className="text-sm font-bold text-slate-900">Thông tin phiên bản</h4>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <div>
            <label className={adminCompactLabelClass} htmlFor="sp-version-code">
              Mã phiên bản *
            </label>
            <input
              id="sp-version-code"
              type="text"
              required
              value={versionCode}
              onChange={(event) => setVersionCode(event.target.value)}
              placeholder="CSBH-2026-06-v1"
              className={`${adminInputClass} mt-1 font-mono`}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={adminCompactLabelClass} htmlFor="sp-title">
              Tiêu đề chính sách *
            </label>
            <input
              id="sp-title"
              type="text"
              required
              value={title}
              onChange={(event) => setTitle(event.target.value)}
              placeholder="Chính sách bán hàng Tháng 6/2026"
              className={`${adminInputClass} mt-1`}
            />
          </div>
          <div>
            <label className={adminCompactLabelClass} htmlFor="sp-opp-rate">
              Chi phí cơ hội mặc định (%/năm)
            </label>
            <input
              id="sp-opp-rate"
              type="number"
              step="0.1"
              min={0}
              max={50}
              value={defaultOpportunityRatePercent}
              onChange={(event) =>
                setDefaultOpportunityRatePercent(
                  parseFiniteNumber(event.target.value, 6),
                )
              }
              className={`${adminInputClass} mt-1 tabular-nums`}
            />
          </div>
          <div>
            <label className={adminCompactLabelClass} htmlFor="sp-effective-from">
              Hiệu lực từ
            </label>
            <input
              id="sp-effective-from"
              type="date"
              value={effectiveFrom}
              onChange={(event) => setEffectiveFrom(event.target.value)}
              className={`${adminInputClass} mt-1`}
            />
          </div>
          <div>
            <label className={adminCompactLabelClass} htmlFor="sp-effective-to">
              Hiệu lực đến
            </label>
            <input
              id="sp-effective-to"
              type="date"
              value={effectiveTo}
              onChange={(event) => setEffectiveTo(event.target.value)}
              className={`${adminInputClass} mt-1`}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={adminCompactLabelClass} htmlFor="sp-source-url">
              Link tài liệu gốc CĐT (PDF / Drive)
            </label>
            <input
              id="sp-source-url"
              type="text"
              value={sourceDocumentUrl}
              onChange={(event) => setSourceDocumentUrl(event.target.value)}
              placeholder="https://..."
              className={`${adminInputClass} mt-1`}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={adminCompactLabelClass} htmlFor="sp-source-name">
              Tên tài liệu gốc
            </label>
            <input
              id="sp-source-name"
              type="text"
              value={sourceDocumentName}
              onChange={(event) => setSourceDocumentName(event.target.value)}
              placeholder="TBCS số 12/2026"
              className={`${adminInputClass} mt-1`}
            />
          </div>
          <div className="sm:col-span-2">
            <label className={adminCompactLabelClass} htmlFor="sp-note">
              Ghi chú nội bộ / phạm vi áp dụng
            </label>
            <input
              id="sp-note"
              type="text"
              value={note}
              onChange={(event) => setNote(event.target.value)}
              placeholder="Áp dụng cho giỏ hàng đợt mới..."
              className={`${adminInputClass} mt-1`}
            />
          </div>
        </div>
      </section>

      {/* Schemes selector */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-slate-900">
            Phương án thanh toán ({schemes.length})
          </h4>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => handleAddScheme("INSTALLMENT")}
              className={adminSecondaryButtonClass}
            >
              <Plus size={14} aria-hidden="true" />
              <span>Thêm phương án</span>
            </button>
            <button
              type="button"
              onClick={handleCloneScheme}
              className={adminSecondaryButtonClass}
            >
              <Copy size={14} aria-hidden="true" />
              <span>Nhân bản</span>
            </button>
            <button
              type="button"
              disabled={schemes.length <= 1}
              onClick={handleDeleteScheme}
              className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <Trash2 size={14} aria-hidden="true" />
              <span>Xóa</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {schemes.map((scheme, idx) => {
            const isSelected = idx === safeActiveIndex;
            return (
              <button
                key={`${scheme.code}-${idx}`}
                type="button"
                onClick={() => {
                  setActiveSchemeIndex(idx);
                  setBatchStartOrder(scheme.installments.length + 1);
                }}
                className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  isSelected
                    ? "border-[#1F3A32] bg-[#1F3A32] text-white"
                    : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                }`}
              >
                {scheme.name || scheme.code}
                <span className="ml-1.5 opacity-75">
                  ({CATEGORY_LABELS[scheme.category]})
                </span>
              </button>
            );
          })}
        </div>

        {/* Active scheme editor */}
        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className={adminCompactLabelClass} htmlFor="scheme-code">
                Mã phương án *
              </label>
              <input
                id="scheme-code"
                type="text"
                value={activeScheme.code}
                onChange={(event) =>
                  updateActiveScheme((c) => ({ ...c, code: event.target.value }))
                }
                className={`${adminInputClass} mt-1 font-mono`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={adminCompactLabelClass} htmlFor="scheme-name">
                Tên phương án *
              </label>
              <input
                id="scheme-name"
                type="text"
                value={activeScheme.name}
                onChange={(event) =>
                  updateActiveScheme((c) => ({ ...c, name: event.target.value }))
                }
                className={`${adminInputClass} mt-1`}
              />
            </div>
            <div>
              <label className={adminCompactLabelClass} htmlFor="scheme-category">
                Loại phương án
              </label>
              <select
                id="scheme-category"
                value={activeScheme.category}
                onChange={(event) => {
                  const nextCategory = event.target.value as PaymentSchemeCategory;
                  updateActiveScheme((c) => ({
                    ...c,
                    category: nextCategory,
                    loanConfig:
                      nextCategory === "HTLS_LOAN" && !c.loanConfig
                        ? createEmptyLoanConfig()
                        : c.loanConfig,
                  }));
                }}
                className={`${adminInputClass} mt-1`}
              >
                <option value="EARLY_PAYMENT">Thanh toán sớm</option>
                <option value="INSTALLMENT">Tiến độ chuẩn</option>
                <option value="HTLS_LOAN">Vay HTLS</option>
                <option value="CUSTOM">Tùy chỉnh</option>
              </select>
            </div>

            <div className="sm:col-span-2">
              <label className={adminCompactLabelClass} htmlFor="scheme-units">
                Loại căn áp dụng (phân cách bằng dấu phẩy, để trống = tất cả)
              </label>
              <input
                id="scheme-units"
                type="text"
                value={activeScheme.applicableUnitTypes.join(", ")}
                onChange={(event) =>
                  updateActiveScheme((c) => ({
                    ...c,
                    applicableUnitTypes: parseApplicableUnitTypes(
                      event.target.value,
                    ),
                  }))
                }
                placeholder="2PN+, 3PN"
                className={`${adminInputClass} mt-1`}
              />
            </div>
            <div>
              <label className={adminCompactLabelClass} htmlFor="scheme-deposit">
                Tiền đặt cọc (VNĐ)
              </label>
              <input
                id="scheme-deposit"
                type="number"
                min={0}
                step={10_000_000}
                value={activeScheme.depositAmount}
                onChange={(event) =>
                  updateActiveScheme((c) => ({
                    ...c,
                    depositAmount: Math.max(
                      0,
                      parseFiniteNumber(event.target.value, 0),
                    ),
                  }))
                }
                className={`${adminInputClass} mt-1 tabular-nums`}
              />
            </div>
            <label className="flex items-end gap-2 pb-2 text-xs text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={activeScheme.deductDepositFromFirstInstallment}
                onChange={(event) =>
                  updateActiveScheme((c) => ({
                    ...c,
                    deductDepositFromFirstInstallment: event.target.checked,
                  }))
                }
                className="h-4 w-4 rounded border-slate-300"
              />
              <span>Trừ tiền cọc vào Đợt 1</span>
            </label>

            <div>
              <label className={adminCompactLabelClass} htmlFor="scheme-vat">
                Thuế VAT (%)
              </label>
              <input
                id="scheme-vat"
                type="number"
                min={0}
                max={50}
                step={0.5}
                value={Math.round(activeScheme.vatRate * 10000) / 100}
                onChange={(event) =>
                  updateActiveScheme((c) => ({
                    ...c,
                    vatRate: Math.max(
                      0,
                      Math.min(0.5, parseFiniteNumber(event.target.value, 10) / 100),
                    ),
                  }))
                }
                className={`${adminInputClass} mt-1 tabular-nums`}
              />
            </div>
            <div>
              <label className={adminCompactLabelClass} htmlFor="scheme-kpbt">
                KPBT (%)
              </label>
              <input
                id="scheme-kpbt"
                type="number"
                min={0}
                max={10}
                step={0.5}
                value={activeScheme.kpbtPercent}
                onChange={(event) =>
                  updateActiveScheme((c) => ({
                    ...c,
                    kpbtPercent: Math.max(
                      0,
                      Math.min(10, parseFiniteNumber(event.target.value, 2)),
                    ),
                  }))
                }
                className={`${adminInputClass} mt-1 tabular-nums`}
              />
            </div>
            <div className="sm:col-span-2">
              <label className={adminCompactLabelClass} htmlFor="scheme-kpbt-base">
                Cơ sở tính KPBT
              </label>
              <select
                id="scheme-kpbt-base"
                value={activeScheme.kpbtBase}
                onChange={(event) =>
                  updateActiveScheme((c) => ({
                    ...c,
                    kpbtBase: event.target.value as KpbtBase,
                  }))
                }
                className={`${adminInputClass} mt-1`}
              >
                <option value="BEFORE_VAT_LIST">
                  Giá niêm yết trước VAT (BEFORE_VAT_LIST)
                </option>
                <option value="BEFORE_VAT_AFTER_DISCOUNT">
                  Giá sau chiết khấu trước VAT (BEFORE_VAT_AFTER_DISCOUNT)
                </option>
              </select>
            </div>
          </div>

          {/* Discounts */}
          <div className="border-t border-slate-100 pt-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Chiết khấu ({activeScheme.discounts.length})
              </h5>
              <button
                type="button"
                onClick={handleAddDiscount}
                className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Plus size={12} aria-hidden="true" />
                <span>Thêm chiết khấu</span>
              </button>
            </div>
            {activeScheme.discounts.length === 0 ? (
              <p className="text-xs text-slate-500">Chưa có chiết khấu.</p>
            ) : (
              <div className="space-y-2">
                {activeScheme.discounts.map((discount, idx) => (
                  <div
                    key={`${idx}-${discount.order}`}
                    className="grid gap-2 rounded-lg border border-slate-200 bg-slate-50/70 p-2.5 sm:grid-cols-12 items-center"
                  >
                    <input
                      type="text"
                      value={discount.label}
                      onChange={(event) =>
                        handleUpdateDiscount(idx, { label: event.target.value })
                      }
                      aria-label="Tên chiết khấu"
                      placeholder="Tên chiết khấu"
                      className={`${adminInputClass} sm:col-span-4`}
                    />
                    <select
                      value={discount.kind}
                      onChange={(event) =>
                        handleUpdateDiscount(idx, {
                          kind: event.target.value as DiscountKind,
                        })
                      }
                      aria-label="Loại chiết khấu"
                      className={`${adminInputClass} sm:col-span-2`}
                    >
                      <option value="PERCENT">%</option>
                      <option value="FIXED_VND">VNĐ</option>
                    </select>
                    <input
                      type="number"
                      min={0}
                      step={discount.kind === "PERCENT" ? 0.1 : 10_000_000}
                      value={discount.value}
                      onChange={(event) =>
                        handleUpdateDiscount(idx, {
                          value: Math.max(
                            0,
                            parseFiniteNumber(event.target.value, 0),
                          ),
                        })
                      }
                      aria-label="Giá trị chiết khấu"
                      className={`${adminInputClass} sm:col-span-2 tabular-nums`}
                    />
                    <select
                      value={discount.base}
                      onChange={(event) =>
                        handleUpdateDiscount(idx, {
                          base: event.target.value as DiscountBase,
                        })
                      }
                      aria-label="Cơ sở tính chiết khấu"
                      className={`${adminInputClass} sm:col-span-3`}
                    >
                      <option value="BEFORE_VAT">Trước VAT</option>
                      <option value="WITH_VAT">Có VAT</option>
                      <option value="AFTER_PREV_DISCOUNT">Sau CK trước</option>
                    </select>
                    <button
                      type="button"
                      onClick={() => handleRemoveDiscount(idx)}
                      aria-label="Xóa chiết khấu"
                      className="inline-flex h-9 w-9 items-center justify-center rounded-md border border-red-200 text-red-600 hover:bg-red-50 sm:col-span-1 cursor-pointer"
                    >
                      <Trash2 size={14} aria-hidden="true" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Two-tier Loan Config */}
          <div className="border-t border-slate-100 pt-4 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Cấu hình vay 2 ngưỡng (HTLS / LTV tối đa)
              </h5>
              <label className="inline-flex items-center gap-2 text-xs font-medium text-slate-700 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(activeScheme.loanConfig)}
                  onChange={(event) =>
                    updateActiveScheme((c) => ({
                      ...c,
                      loanConfig: event.target.checked
                        ? c.loanConfig ?? createEmptyLoanConfig()
                        : null,
                    }))
                  }
                  className="h-4 w-4 rounded border-slate-300"
                />
                <span>Áp dụng gói vay ngân hàng</span>
              </label>
            </div>
            {activeScheme.loanConfig && (
              <div className="grid gap-3 rounded-lg border border-slate-200 bg-slate-50/70 p-3 sm:grid-cols-2 lg:grid-cols-4">
                <div>
                  <label className={adminCompactLabelClass}>Vay tối đa (%)</label>
                  <input
                    type="number"
                    min={0}
                    max={100}
                    value={activeScheme.loanConfig.maxLtvPercent}
                    onChange={(event) =>
                      updateActiveScheme((c) => ({
                        ...c,
                        loanConfig: c.loanConfig
                          ? {
                              ...c.loanConfig,
                              maxLtvPercent: parseFiniteNumber(
                                event.target.value,
                                70,
                              ),
                            }
                          : null,
                      }))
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
                    value={activeScheme.loanConfig.htlsLtvPercent}
                    onChange={(event) =>
                      updateActiveScheme((c) => ({
                        ...c,
                        loanConfig: c.loanConfig
                          ? {
                              ...c.loanConfig,
                              htlsLtvPercent: parseFiniteNumber(
                                event.target.value,
                                70,
                              ),
                            }
                          : null,
                      }))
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
                    value={activeScheme.loanConfig.htlsMonths}
                    onChange={(event) =>
                      updateActiveScheme((c) => ({
                        ...c,
                        loanConfig: c.loanConfig
                          ? {
                              ...c.loanConfig,
                              htlsMonths: Math.floor(
                                parseFiniteNumber(event.target.value, 24),
                              ),
                            }
                          : null,
                      }))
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
                    value={activeScheme.loanConfig.htlsRate}
                    onChange={(event) =>
                      updateActiveScheme((c) => ({
                        ...c,
                        loanConfig: c.loanConfig
                          ? {
                              ...c.loanConfig,
                              htlsRate: parseFiniteNumber(event.target.value, 0),
                            }
                          : null,
                      }))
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
                    value={
                      activeScheme.loanConfig.principalGraceMonths ??
                      activeScheme.loanConfig.htlsMonths
                    }
                    onChange={(event) =>
                      updateActiveScheme((c) => ({
                        ...c,
                        loanConfig: c.loanConfig
                          ? {
                              ...c.loanConfig,
                              principalGraceMonths: Math.floor(
                                parseFiniteNumber(
                                  event.target.value,
                                  c.loanConfig.htlsMonths,
                                ),
                              ),
                            }
                          : null,
                      }))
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
                    value={activeScheme.loanConfig.floatingInterestRate}
                    onChange={(event) =>
                      updateActiveScheme((c) => ({
                        ...c,
                        loanConfig: c.loanConfig
                          ? {
                              ...c.loanConfig,
                              floatingInterestRate: parseFiniteNumber(
                                event.target.value,
                                10.5,
                              ),
                            }
                          : null,
                      }))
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
                    value={activeScheme.loanConfig.loanTermYears}
                    onChange={(event) =>
                      updateActiveScheme((c) => ({
                        ...c,
                        loanConfig: c.loanConfig
                          ? {
                              ...c.loanConfig,
                              loanTermYears: Math.max(
                                1,
                                Math.floor(
                                  parseFiniteNumber(event.target.value, 20),
                                ),
                              ),
                            }
                          : null,
                      }))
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
                    value={activeScheme.loanConfig.prepaymentFeePercent}
                    onChange={(event) =>
                      updateActiveScheme((c) => ({
                        ...c,
                        loanConfig: c.loanConfig
                          ? {
                              ...c.loanConfig,
                              prepaymentFeePercent: parseFiniteNumber(
                                event.target.value,
                                0,
                              ),
                            }
                          : null,
                      }))
                    }
                    className={`${adminInputClass} mt-1 tabular-nums`}
                  />
                </div>
              </div>
            )}
          </div>

          {/* Batch generator: "Sinh nhanh đợt lặp" */}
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
                      setBatchStartOrder(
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
                  onClick={handleGenerateRepeated}
                  className="inline-flex items-center gap-1.5 rounded-md bg-[#1F3A32] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#162B25] cursor-pointer"
                >
                  <Sparkles size={12} aria-hidden="true" />
                  <span>Chèn {batchCount} đợt lặp</span>
                </button>
              </div>
            </div>

            {/* Installments table */}
            <div className="flex items-center justify-between gap-2">
              <h5 className="text-xs font-bold uppercase tracking-wider text-slate-600">
                Lịch đợt thanh toán ({activeScheme.installments.length})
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
                  {activeScheme.installments.map((row, idx) => (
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
                          {(
                            Object.keys(TIMING_LABELS) as ScheduleTimingKind[]
                          ).map((kind) => (
                            <option key={kind} value={kind}>
                              {TIMING_LABELS[kind]}
                            </option>
                          ))}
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
                                          parseFiniteNumber(
                                            event.target.value,
                                            2027,
                                          ),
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
                          disabled={activeScheme.installments.length <= 1}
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

          {/* Live Preview */}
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
                    setSamplePrice(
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
                    KPBT ({activeScheme.kpbtPercent}%)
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
                  {activeScheme.category === "EARLY_PAYMENT" ? (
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
                        {livePreview.evaluated.earlyPaymentUpfrontPercent ?? 0}% giá trị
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
                          : livePreview.evaluated
                                .contractSigningMilestoneSource ===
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
        </div>
      </section>

      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4">
        <button
          type="button"
          onClick={onCancel}
          className={adminSecondaryButtonClass}
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={isPending}
          className={adminPrimaryButtonClass}
        >
          {isPending
            ? "Đang lưu..."
            : mode === "create"
              ? "Tạo bản nháp"
              : "Lưu thay đổi bản nháp"}
        </button>
      </div>
    </form>
  );
}

export function SalesPolicyEditorDialog({
  open,
  mode,
  initialData,
  isPending,
  onOpenChange,
  onSubmit,
}: SalesPolicyEditorDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-h-[92vh] overflow-y-auto bg-white p-6 sm:max-w-5xl">
        {open && initialData && (
          <SalesPolicyEditorForm
            key={`${mode}-${initialData.id ?? initialData.versionCode}`}
            mode={mode}
            initialData={initialData}
            isPending={isPending}
            onCancel={() => onOpenChange(false)}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
