"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { LoaderCircle, Save } from "lucide-react";
import { toast } from "sonner";

import {
  adminInputClass,
  adminLabelClass,
  adminPrimaryButtonClass,
} from "@/components/admin/form-styles";
import {
  evaluatePaymentScheme,
  type EvaluatedPaymentScheme,
} from "@/features/investment/policy-engine";
import { createProjectQuoteSnapshotAction } from "@/features/quotes/actions";
import type {
  AdminQuoteSnapshot,
  QuoteLoanEvaluationMode,
} from "@/features/quotes/schemas";

export interface QuoteFormPolicyOption {
  id: string | null;
  versionCode: string;
  title: string;
  status: "DRAFT" | "ACTIVE" | "ARCHIVED";
  isLegacy: boolean;
  defaultOpportunityRatePercent: number;
  defaultReferenceDate: string | null;
  schemes: Parameters<typeof evaluatePaymentScheme>[0]["scheme"][];
}

export interface QuoteFormProjectOption {
  id: string;
  name: string;
  slug: string;
  defaultPropertyPrice: number | null;
  policies: QuoteFormPolicyOption[];
}

export interface QuotePreviewState {
  preview: EvaluatedPaymentScheme | null;
  previewError: string | null;
  projectName: string;
  policyVersionCode: string;
  unitCode: string;
  customerName: string;
  opportunityRatePercent: number;
}

interface CreateQuoteFormProps {
  projects: QuoteFormProjectOption[];
  onPreviewChange: (state: QuotePreviewState) => void;
  onCreated: (quote: AdminQuoteSnapshot) => void;
}

const parsePos = (raw: string): number | null => {
  const n = Number(raw.trim());
  return raw.trim() && Number.isFinite(n) && n > 0 ? n : null;
};

const parseNum = (raw: string): number | null => {
  const n = Number(raw.trim());
  return raw.trim() && Number.isFinite(n) ? n : null;
};

const policyKey = (policy: QuoteFormPolicyOption) =>
  policy.id ?? `LEGACY:${policy.versionCode}`;

interface FieldProps {
  id: string;
  label: string;
  value: string;
  onChange: (value: string) => void;
  type?: "text" | "number" | "date";
  placeholder?: string;
  required?: boolean;
  min?: string;
  max?: string;
  step?: string;
  className?: string;
}

function FormField({
  id,
  label,
  value,
  onChange,
  type = "text",
  placeholder,
  required,
  min,
  max,
  step,
  className,
}: FieldProps) {
  return (
    <div className={className}>
      <label htmlFor={id} className={adminLabelClass}>
        {label}
      </label>
      <input
        id={id}
        type={type}
        required={required}
        min={min}
        max={max}
        step={step}
        placeholder={placeholder}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        className={adminInputClass}
      />
    </div>
  );
}

export function CreateQuoteForm({
  projects,
  onPreviewChange,
  onCreated,
}: CreateQuoteFormProps) {
  const firstProject = projects[0];
  const firstPolicy = firstProject?.policies[0];
  const firstScheme = firstPolicy?.schemes[0];

  const [projectId, setProjectId] = useState(firstProject?.id ?? "");
  const [selectedPolicyKey, setSelectedPolicyKey] = useState(
    firstPolicy ? policyKey(firstPolicy) : "",
  );
  const [schemeCode, setSchemeCode] = useState(firstScheme?.code ?? "");
  const [unitCode, setUnitCode] = useState("");
  const [unitType, setUnitType] = useState("");
  const [areaNetSqm, setAreaNetSqm] = useState("");
  const [customerName, setCustomerName] = useState("");
  const [listedPriceWithVat, setListedPriceWithVat] = useState(
    firstProject?.defaultPropertyPrice
      ? String(Math.round(firstProject.defaultPropertyPrice))
      : "",
  );
  const [priceBeforeVatOverride, setPriceBeforeVatOverride] = useState("");
  const [selectedLtvPercent, setSelectedLtvPercent] = useState(
    firstScheme?.loanConfig ? String(firstScheme.loanConfig.maxLtvPercent) : "",
  );
  const [floatingRateOverride, setFloatingRateOverride] = useState("");
  const [loanTermOverride, setLoanTermOverride] = useState("");
  const [opportunityRatePercent, setOpportunityRatePercent] = useState(
    String(firstPolicy?.defaultOpportunityRatePercent ?? 6),
  );
  const [loanEvaluationMode, setLoanEvaluationMode] =
    useState<QuoteLoanEvaluationMode>("EARLY_PAYOFF");
  const [referenceDate, setReferenceDate] = useState(
    firstPolicy?.defaultReferenceDate ?? "",
  );
  const [expiresAt, setExpiresAt] = useState("");
  const [advisorNote, setAdvisorNote] = useState("");
  const [internalNote, setInternalNote] = useState("");
  const [formError, setFormError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const selectedProject = useMemo(
    () => projects.find((item) => item.id === projectId) ?? null,
    [projects, projectId],
  );
  const selectedPolicy = useMemo(
    () =>
      selectedProject?.policies.find(
        (item) => policyKey(item) === selectedPolicyKey,
      ) ??
      selectedProject?.policies[0] ??
      null,
    [selectedProject, selectedPolicyKey],
  );
  const selectedScheme = useMemo(
    () =>
      selectedPolicy?.schemes.find((item) => item.code === schemeCode) ??
      selectedPolicy?.schemes[0] ??
      null,
    [selectedPolicy, schemeCode],
  );

  const applyPolicyDefaults = (
    policy: QuoteFormPolicyOption | undefined,
    scheme = policy?.schemes[0],
  ) => {
    setSchemeCode(scheme?.code ?? "");
    setOpportunityRatePercent(String(policy?.defaultOpportunityRatePercent ?? 6));
    setReferenceDate(policy?.defaultReferenceDate ?? "");
    setSelectedLtvPercent(
      scheme?.loanConfig ? String(scheme.loanConfig.maxLtvPercent) : "",
    );
    setFormError(null);
  };

  const handleProjectChange = (nextProjectId: string) => {
    setProjectId(nextProjectId);
    const nextProject = projects.find((item) => item.id === nextProjectId);
    const nextPolicy = nextProject?.policies[0];
    setSelectedPolicyKey(nextPolicy ? policyKey(nextPolicy) : "");
    setListedPriceWithVat(
      nextProject?.defaultPropertyPrice
        ? String(Math.round(nextProject.defaultPropertyPrice))
        : "",
    );
    applyPolicyDefaults(nextPolicy);
  };

  const handlePolicyChange = (nextKey: string) => {
    setSelectedPolicyKey(nextKey);
    applyPolicyDefaults(
      selectedProject?.policies.find((item) => policyKey(item) === nextKey),
    );
  };

  const handleSchemeChange = (nextCode: string) => {
    setSchemeCode(nextCode);
    const nextScheme = selectedPolicy?.schemes.find(
      (item) => item.code === nextCode,
    );
    setSelectedLtvPercent(
      nextScheme?.loanConfig ? String(nextScheme.loanConfig.maxLtvPercent) : "",
    );
    setFormError(null);
  };

  const livePreview = useMemo<QuotePreviewState>(() => {
    const parsedRate = parseNum(opportunityRatePercent) ?? 6;
    const baseState: QuotePreviewState = {
      preview: null,
      previewError: null,
      projectName: selectedProject?.name ?? "",
      policyVersionCode: selectedPolicy?.versionCode ?? "",
      unitCode: unitCode.trim(),
      customerName: customerName.trim(),
      opportunityRatePercent: parsedRate,
    };
    const listedPrice = parsePos(listedPriceWithVat);
    if (!selectedScheme || !listedPrice) return baseState;

    try {
      const floatingOverride = parseNum(floatingRateOverride);
      const termOverride = parseNum(loanTermOverride);
      const effectiveScheme = selectedScheme.loanConfig
        ? {
            ...selectedScheme,
            loanConfig: {
              ...selectedScheme.loanConfig,
              floatingInterestRate:
                floatingOverride ?? selectedScheme.loanConfig.floatingInterestRate,
              loanTermYears:
                termOverride !== null && termOverride >= 1
                  ? Math.round(termOverride)
                  : selectedScheme.loanConfig.loanTermYears,
            },
          }
        : selectedScheme;

      return {
        ...baseState,
        preview: evaluatePaymentScheme({
          scheme: effectiveScheme,
          listedPriceWithVat: listedPrice,
          priceBeforeVatOverride: parsePos(priceBeforeVatOverride),
          unitType: unitType.trim() || null,
          selectedLtvPercent: parseNum(selectedLtvPercent),
          opportunityRatePercent: parsedRate,
          loanEvaluationMode,
          referenceDate: referenceDate.trim() || null,
        }),
      };
    } catch (error) {
      return {
        ...baseState,
        previewError:
          error instanceof Error
            ? error.message
            : "Không thể tính trước phương án thanh toán.",
      };
    }
  }, [
    selectedProject,
    selectedPolicy,
    selectedScheme,
    unitCode,
    customerName,
    listedPriceWithVat,
    priceBeforeVatOverride,
    unitType,
    selectedLtvPercent,
    floatingRateOverride,
    loanTermOverride,
    opportunityRatePercent,
    loanEvaluationMode,
    referenceDate,
  ]);

  useEffect(() => {
    onPreviewChange(livePreview);
  }, [livePreview, onPreviewChange]);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setFormError(null);
    if (!selectedProject || !selectedPolicy || !selectedScheme) {
      setFormError("Vui lòng chọn dự án, phiên bản CSBH và phương án thanh toán.");
      return;
    }
    const trimmedUnitCode = unitCode.trim();
    if (!trimmedUnitCode) {
      setFormError("Vui lòng nhập mã căn.");
      return;
    }
    const listedPrice = parsePos(listedPriceWithVat);
    if (!listedPrice) {
      setFormError("Giá niêm yết gồm VAT phải lớn hơn 0.");
      return;
    }
    const refDateTrimmed = referenceDate.trim();
    if (refDateTrimmed && !/^\d{4}-\d{2}-\d{2}$/.test(refDateTrimmed)) {
      setFormError("Ngày tham chiếu phải theo định dạng YYYY-MM-DD.");
      return;
    }

    const termValue = parseNum(loanTermOverride);
    setIsSubmitting(true);
    try {
      const result = await createProjectQuoteSnapshotAction({
        projectId: selectedProject.id,
        policyVersionId: selectedPolicy.id,
        selectedSchemeCode: selectedScheme.code,
        unitCode: trimmedUnitCode,
        unitType: unitType.trim() || null,
        areaNetSqm: parsePos(areaNetSqm),
        customerName: customerName.trim() || null,
        listedPriceWithVat: listedPrice,
        priceBeforeVatOverride: parsePos(priceBeforeVatOverride),
        selectedLtvPercent: parseNum(selectedLtvPercent),
        opportunityRatePercent: parseNum(opportunityRatePercent) ?? 6,
        floatingInterestRateOverride: parseNum(floatingRateOverride),
        loanTermYearsOverride: termValue !== null ? Math.round(termValue) : null,
        loanEvaluationMode,
        referenceDate: refDateTrimmed || null,
        expiresAt: expiresAt.trim() || null,
        advisorNote: advisorNote.trim() || null,
        internalNote: internalNote.trim() || null,
      });

      if (!result.success) {
        setFormError(result.error);
        toast.error(result.error);
        return;
      }
      toast.success(`Đã tạo phiếu tính giá /q/${result.quote.shortCode}`);
      onCreated(result.quote);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (projects.length === 0) {
    return (
      <div className="rounded-[4px] border border-amber-200 bg-amber-50 p-4 text-xs text-amber-900">
        Chưa có dự án nào trong hệ thống để lập phiếu tính giá.
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      {formError ? (
        <div className="rounded-[4px] border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-700">
          {formError}
        </div>
      ) : null}

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <label htmlFor="quote-project" className={adminLabelClass}>
            Dự án *
          </label>
          <select id="quote-project" value={projectId} onChange={(e) => handleProjectChange(e.target.value)} className={adminInputClass}>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>{p.name}</option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="quote-policy" className={adminLabelClass}>
            Phiên bản CSBH *
          </label>
          <select id="quote-policy" value={selectedPolicy ? policyKey(selectedPolicy) : ""} onChange={(e) => handlePolicyChange(e.target.value)} className={adminInputClass}>
            {(selectedProject?.policies ?? []).map((p) => (
              <option key={policyKey(p)} value={policyKey(p)}>
                {p.versionCode} ({p.isLegacy ? "Mặc định cũ" : p.status})
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="quote-scheme" className={adminLabelClass}>
            Phương án thanh toán *
          </label>
          <select id="quote-scheme" value={selectedScheme?.code ?? ""} onChange={(e) => handleSchemeChange(e.target.value)} className={adminInputClass}>
            {(selectedPolicy?.schemes ?? []).map((s) => (
              <option key={s.code} value={s.code}>{s.shortLabel || s.name}</option>
            ))}
          </select>
        </div>

        <FormField id="quote-unit-code" label="Mã căn *" required placeholder="VD: S2.01-1208" value={unitCode} onChange={setUnitCode} />
        <FormField id="quote-unit-type" label="Loại căn" placeholder="VD: 2PN+, 3PN" value={unitType} onChange={setUnitType} />
        <FormField id="quote-area" label="Diện tích thông thủy (m²)" type="number" min="0" step="0.01" placeholder="VD: 68.5" value={areaNetSqm} onChange={setAreaNetSqm} />
        <FormField id="quote-customer" label="Tên khách hàng" placeholder="VD: Anh Minh" value={customerName} onChange={setCustomerName} />
        <FormField id="quote-listed-price" label="Giá niêm yết gồm VAT (VND) *" type="number" required min="1" step="1000000" placeholder="VD: 4500000000" value={listedPriceWithVat} onChange={setListedPriceWithVat} />
        <FormField id="quote-before-vat" label="Giá trước VAT chính xác (tùy chọn)" type="number" min="0" step="1000000" placeholder="Để trống nếu ước tính KPBT" value={priceBeforeVatOverride} onChange={setPriceBeforeVatOverride} />
      </div>

      <details className="rounded-[4px] border border-slate-200 bg-slate-50 p-3">
        <summary className="cursor-pointer text-xs font-semibold text-slate-700">
          Tham số vay &amp; hiệu lực phiếu (tùy chọn)
        </summary>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          <FormField id="quote-ltv" label="Tỷ lệ vay LTV (%)" type="number" min="0" max="100" step="1" value={selectedLtvPercent} onChange={setSelectedLtvPercent} />
          <FormField id="quote-opp-rate" label="Chi phí vốn r (%/năm)" type="number" min="0" max="50" step="0.1" value={opportunityRatePercent} onChange={setOpportunityRatePercent} />
          <FormField id="quote-floating" label="LS thả nổi ghi đè (%/năm)" type="number" min="0" max="30" step="0.1" value={floatingRateOverride} onChange={setFloatingRateOverride} />
          <FormField id="quote-term" label="Thời hạn vay ghi đè (năm)" type="number" min="1" max="40" step="1" value={loanTermOverride} onChange={setLoanTermOverride} />
          <div>
            <label htmlFor="quote-eval-mode" className={adminLabelClass}>
              Cách đánh giá vay
            </label>
            <select id="quote-eval-mode" value={loanEvaluationMode} onChange={(e) => setLoanEvaluationMode(e.target.value as QuoteLoanEvaluationMode)} className={adminInputClass}>
              <option value="EARLY_PAYOFF">Tất toán sớm sau HTLS</option>
              <option value="FULL_TERM">Giữ vay hết hạn</option>
            </select>
          </div>
          <FormField id="quote-ref-date" label="Ngày tham chiếu (YYYY-MM-DD)" type="date" value={referenceDate} onChange={setReferenceDate} />
          <FormField id="quote-expires" label="Hết hiệu lực vào ngày" type="date" value={expiresAt} onChange={setExpiresAt} className="sm:col-span-2" />
        </div>
      </details>

      <div className="space-y-3">
        <div>
          <label htmlFor="quote-advisor-note" className={adminLabelClass}>
            Ghi chú tư vấn (hiển thị cho khách)
          </label>
          <textarea id="quote-advisor-note" rows={2} placeholder="Ví dụ: Giá áp dụng ưu đãi booking sớm..." value={advisorNote} onChange={(e) => setAdvisorNote(e.target.value)} className={adminInputClass} />
        </div>
        <div>
          <label htmlFor="quote-internal-note" className={adminLabelClass}>
            Ghi chú nội bộ (chỉ admin xem — không gửi khách)
          </label>
          <textarea id="quote-internal-note" rows={2} placeholder="Ví dụ: Khách hỏi thêm phương án vay ngân hàng..." value={internalNote} onChange={(e) => setInternalNote(e.target.value)} className={adminInputClass} />
        </div>
      </div>

      <button type="submit" disabled={isSubmitting} className={`${adminPrimaryButtonClass} w-full rounded-[4px]`}>
        {isSubmitting ? <LoaderCircle className="h-4 w-4 animate-spin" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
        <span>{isSubmitting ? "Đang tạo phiếu..." : "Lưu & Tạo link phiếu"}</span>
      </button>
    </form>
  );
}
