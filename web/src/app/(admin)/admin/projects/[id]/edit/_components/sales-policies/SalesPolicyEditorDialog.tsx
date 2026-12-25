"use client";

import { useState } from "react";
import { AlertTriangle, Copy, Plus, Trash2 } from "lucide-react";

import {
  adminCompactLabelClass,
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/form-styles";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import {
  paymentSchemeSchema,
  type KpbtBase,
  type PaymentScheme,
  type PaymentSchemeCategory,
} from "@/features/investment/policy-schema";

import { createDefaultPaymentScheme, reindexInstallments } from "./policy-form-defaults";
import { PolicyVersionMetadataSection, type PolicyVersionMetadata } from "./PolicyVersionMetadataSection";
import { SchemeDiscountsSection } from "./SchemeDiscountsSection";
import { SchemeInstallmentsSection } from "./SchemeInstallmentsSection";
import { SchemeLivePreviewCard } from "./SchemeLivePreviewCard";
import { createEmptyLoanConfig, SchemeLoanConfigSection } from "./SchemeLoanConfigSection";

export interface SalesPolicyEditorInitialData extends PolicyVersionMetadata {
  id?: string;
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

function parseFiniteNumber(raw: string, fallback = 0): number {
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

function parseApplicableUnitTypes(raw: string): string[] {
  return raw.split(",").map((item) => item.trim()).filter((item) => item.length > 0);
}

function makeUniqueSchemeCode(base: string, schemes: ReadonlyArray<PaymentScheme>): string {
  const sanitized = base.replace(/[^a-zA-Z0-9_-]/g, "_") || "scheme";
  const used = new Set(schemes.map((item) => item.code.toLowerCase()));
  if (!used.has(sanitized.toLowerCase())) return sanitized;
  for (let i = 2; i <= 99; i += 1) {
    const candidate = `${sanitized}_${i}`;
    if (!used.has(candidate.toLowerCase())) return candidate;
  }
  return `${sanitized}_${Date.now().toString().slice(-4)}`;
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
  const [metadata, setMetadata] = useState<PolicyVersionMetadata>(() => ({
    versionCode: initialData.versionCode,
    title: initialData.title,
    effectiveFrom: initialData.effectiveFrom,
    effectiveTo: initialData.effectiveTo,
    sourceDocumentUrl: initialData.sourceDocumentUrl,
    sourceDocumentName: initialData.sourceDocumentName,
    note: initialData.note,
    defaultOpportunityRatePercent: initialData.defaultOpportunityRatePercent,
  }));
  const [schemes, setSchemes] = useState<PaymentScheme[]>(() =>
    initialData.schemes.length > 0
      ? structuredClone(initialData.schemes)
      : [createDefaultPaymentScheme("INSTALLMENT", 1)],
  );
  const [activeSchemeIndex, setActiveSchemeIndex] = useState(0);
  const [samplePrice, setSamplePrice] = useState(10_000_000_000);
  const [formError, setFormError] = useState<string | null>(null);
  const [batchStartOrder, setBatchStartOrder] = useState(
    (initialData.schemes[0]?.installments.length ?? 1) + 1,
  );

  const safeActiveIndex = activeSchemeIndex < schemes.length ? activeSchemeIndex : 0;
  const activeScheme = schemes[safeActiveIndex]!;

  const updateActiveScheme = (updater: (current: PaymentScheme) => PaymentScheme) => {
    setSchemes((prev) => prev.map((item, idx) => (idx === safeActiveIndex ? updater(item) : item)));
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

  const handleSubmit = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    const trimmedCode = metadata.versionCode.trim();
    const trimmedTitle = metadata.title.trim();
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
      effectiveFrom: metadata.effectiveFrom.trim() || null,
      effectiveTo: metadata.effectiveTo.trim() || null,
      sourceDocumentUrl: metadata.sourceDocumentUrl.trim() || null,
      sourceDocumentName: metadata.sourceDocumentName.trim() || null,
      note: metadata.note.trim() || null,
      defaultParams: {
        defaultOpportunityRatePercent: parseFiniteNumber(
          String(metadata.defaultOpportunityRatePercent),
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

      <PolicyVersionMetadataSection value={metadata} onChange={(patch) => setMetadata((prev) => ({ ...prev, ...patch }))} />

      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h4 className="text-sm font-bold text-slate-900">Phương án thanh toán ({schemes.length})</h4>
          <div className="flex flex-wrap items-center gap-2">
            <button type="button" onClick={() => handleAddScheme("INSTALLMENT")} className={adminSecondaryButtonClass}>
              <Plus size={14} aria-hidden="true" />
              <span>Thêm phương án</span>
            </button>
            <button type="button" onClick={handleCloneScheme} className={adminSecondaryButtonClass}>
              <Copy size={14} aria-hidden="true" />
              <span>Nhân bản</span>
            </button>
            <button type="button" disabled={schemes.length <= 1} onClick={handleDeleteScheme} className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-sm font-medium text-red-700 hover:bg-red-50 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer">
              <Trash2 size={14} aria-hidden="true" />
              <span>Xóa</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap gap-2">
          {schemes.map((scheme, idx) => (
            <button
              key={`${scheme.code}-${idx}`}
              type="button"
              onClick={() => {
                setActiveSchemeIndex(idx);
                setBatchStartOrder(scheme.installments.length + 1);
              }}
              className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                idx === safeActiveIndex
                  ? "border-[#1F3A32] bg-[#1F3A32] text-white"
                  : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
            >
              {scheme.name || scheme.code}
              <span className="ml-1.5 opacity-75">({CATEGORY_LABELS[scheme.category]})</span>
            </button>
          ))}
        </div>

        <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-5">
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            <div>
              <label className={adminCompactLabelClass} htmlFor="scheme-code">Mã phương án *</label>
              <input id="scheme-code" type="text" value={activeScheme.code} onChange={(e) => updateActiveScheme((c) => ({ ...c, code: e.target.value }))} className={`${adminInputClass} mt-1 font-mono`} />
            </div>
            <div className="sm:col-span-2">
              <label className={adminCompactLabelClass} htmlFor="scheme-name">Tên phương án *</label>
              <input id="scheme-name" type="text" value={activeScheme.name} onChange={(e) => updateActiveScheme((c) => ({ ...c, name: e.target.value }))} className={`${adminInputClass} mt-1`} />
            </div>
            <div>
              <label className={adminCompactLabelClass} htmlFor="scheme-category">Loại phương án</label>
              <select
                id="scheme-category"
                value={activeScheme.category}
                onChange={(e) => {
                  const nextCategory = e.target.value as PaymentSchemeCategory;
                  updateActiveScheme((c) => ({ ...c, category: nextCategory, loanConfig: nextCategory === "HTLS_LOAN" && !c.loanConfig ? createEmptyLoanConfig() : c.loanConfig }));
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
              <label className={adminCompactLabelClass} htmlFor="scheme-units">Loại căn áp dụng (phân cách bằng dấu phẩy, để trống = tất cả)</label>
              <input id="scheme-units" type="text" value={activeScheme.applicableUnitTypes.join(", ")} onChange={(e) => updateActiveScheme((c) => ({ ...c, applicableUnitTypes: parseApplicableUnitTypes(e.target.value) }))} placeholder="2PN+, 3PN" className={`${adminInputClass} mt-1`} />
            </div>
            <div>
              <label className={adminCompactLabelClass} htmlFor="scheme-deposit">Tiền đặt cọc (VNĐ)</label>
              <input id="scheme-deposit" type="number" min={0} step={10_000_000} value={activeScheme.depositAmount} onChange={(e) => updateActiveScheme((c) => ({ ...c, depositAmount: Math.max(0, parseFiniteNumber(e.target.value, 0)) }))} className={`${adminInputClass} mt-1 tabular-nums`} />
            </div>
            <label className="flex items-end gap-2 pb-2 text-xs text-slate-700 cursor-pointer">
              <input type="checkbox" checked={activeScheme.deductDepositFromFirstInstallment} onChange={(e) => updateActiveScheme((c) => ({ ...c, deductDepositFromFirstInstallment: e.target.checked }))} className="h-4 w-4 rounded border-slate-300" />
              <span>Trừ tiền cọc vào Đợt 1</span>
            </label>
            <div>
              <label className={adminCompactLabelClass} htmlFor="scheme-vat">Thuế VAT (%)</label>
              <input id="scheme-vat" type="number" min={0} max={50} step={0.5} value={Math.round(activeScheme.vatRate * 10000) / 100} onChange={(e) => updateActiveScheme((c) => ({ ...c, vatRate: Math.max(0, Math.min(0.5, parseFiniteNumber(e.target.value, 10) / 100)) }))} className={`${adminInputClass} mt-1 tabular-nums`} />
            </div>
            <div>
              <label className={adminCompactLabelClass} htmlFor="scheme-kpbt">KPBT (%)</label>
              <input id="scheme-kpbt" type="number" min={0} max={10} step={0.5} value={activeScheme.kpbtPercent} onChange={(e) => updateActiveScheme((c) => ({ ...c, kpbtPercent: Math.max(0, Math.min(10, parseFiniteNumber(e.target.value, 2))) }))} className={`${adminInputClass} mt-1 tabular-nums`} />
            </div>
            <div className="sm:col-span-2">
              <label className={adminCompactLabelClass} htmlFor="scheme-kpbt-base">Cơ sở tính KPBT</label>
              <select id="scheme-kpbt-base" value={activeScheme.kpbtBase} onChange={(e) => updateActiveScheme((c) => ({ ...c, kpbtBase: e.target.value as KpbtBase }))} className={`${adminInputClass} mt-1`}>
                <option value="BEFORE_VAT_LIST">Giá niêm yết trước VAT (BEFORE_VAT_LIST)</option>
                <option value="BEFORE_VAT_AFTER_DISCOUNT">Giá sau chiết khấu trước VAT (BEFORE_VAT_AFTER_DISCOUNT)</option>
              </select>
            </div>
          </div>

          <SchemeDiscountsSection discounts={activeScheme.discounts} onChange={(discounts) => updateActiveScheme((c) => ({ ...c, discounts }))} />
          <SchemeLoanConfigSection loanConfig={activeScheme.loanConfig} onChange={(loanConfig) => updateActiveScheme((c) => ({ ...c, loanConfig }))} />
          <SchemeInstallmentsSection installments={activeScheme.installments} batchStartOrder={batchStartOrder} onBatchStartOrderChange={setBatchStartOrder} onChange={(installments) => updateActiveScheme((c) => ({ ...c, installments }))} />
          <SchemeLivePreviewCard scheme={activeScheme} defaultOpportunityRatePercent={metadata.defaultOpportunityRatePercent} samplePrice={samplePrice} onSamplePriceChange={setSamplePrice} />
        </div>
      </section>

      <div className="flex flex-wrap justify-end gap-2 border-t border-slate-200 pt-4">
        <button type="button" onClick={onCancel} className={adminSecondaryButtonClass}>Hủy</button>
        <button type="submit" disabled={isPending} className={adminPrimaryButtonClass}>
          {isPending ? "Đang lưu..." : mode === "create" ? "Tạo bản nháp" : "Lưu thay đổi bản nháp"}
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
