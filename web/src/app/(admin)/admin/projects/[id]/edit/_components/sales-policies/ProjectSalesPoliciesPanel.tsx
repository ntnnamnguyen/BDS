"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Archive,
  CheckCircle2,
  Copy,
  ExternalLink,
  FilePlus2,
  Pencil,
  Plus,
  Trash2,
} from "lucide-react";
import { toast } from "sonner";

import {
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
import {
  activateProjectSalesPolicyAction,
  archiveProjectSalesPolicyAction,
  cloneProjectSalesPolicyAction,
  createProjectSalesPolicyDraftAction,
  deleteDraftProjectSalesPolicyAction,
  updateProjectSalesPolicyDraftAction,
} from "@/features/projects/sales-policy.actions";
import type {
  ProjectSalesPolicyRecord,
} from "@/server/projects/sales-policy.service";

import {
  buildBlankSalesPolicyDraftSchemes,
  buildStarterSalesPolicyDraftSchemes,
  suggestNextVersionCode,
  toDateInputValue,
} from "./policy-form-defaults";
import {
  SalesPolicyEditorDialog,
  type SalesPolicyEditorInitialData,
  type SalesPolicyEditorSubmitPayload,
} from "./SalesPolicyEditorDialog";

interface ProjectSalesPoliciesPanelProps {
  projectId: string;
  initialPolicies: ProjectSalesPolicyRecord[];
  canPublish: boolean;
  canDeleteDraft: boolean;
}

const STATUS_SORT_ORDER: Record<ProjectSalesPolicyRecord["status"], number> = {
  ACTIVE: 0,
  DRAFT: 1,
  ARCHIVED: 2,
};

const STATUS_LABELS: Record<ProjectSalesPolicyRecord["status"], string> = {
  ACTIVE: "Đang áp dụng",
  DRAFT: "Bản nháp",
  ARCHIVED: "Đã lưu trữ",
};

const STATUS_BADGE_CLASSES: Record<ProjectSalesPolicyRecord["status"], string> =
  {
    ACTIVE: "border-emerald-200 bg-emerald-50 text-emerald-800",
    DRAFT: "border-amber-200 bg-amber-50 text-amber-800",
    ARCHIVED: "border-slate-200 bg-slate-100 text-slate-600",
  };

function isSafeExternalUrl(raw?: string | null): boolean {
  if (!raw) return false;
  const trimmed = raw.trim();
  return (
    trimmed.startsWith("https://") ||
    trimmed.startsWith("http://") ||
    (trimmed.startsWith("/") && !trimmed.startsWith("//"))
  );
}

function sortPolicies(
  policies: ReadonlyArray<ProjectSalesPolicyRecord>,
): ProjectSalesPolicyRecord[] {
  return [...policies].sort((a, b) => {
    const orderDiff = STATUS_SORT_ORDER[a.status] - STATUS_SORT_ORDER[b.status];
    if (orderDiff !== 0) return orderDiff;
    const aTime = a.updatedAt ?? a.createdAt ?? "";
    const bTime = b.updatedAt ?? b.createdAt ?? "";
    return bTime.localeCompare(aTime);
  });
}

function formatDateRange(
  effectiveFrom?: string | null,
  effectiveTo?: string | null,
): string {
  const from = toDateInputValue(effectiveFrom);
  const to = toDateInputValue(effectiveTo);
  if (from && to) return `${from} → ${to}`;
  if (from) return `Từ ${from}`;
  if (to) return `Đến ${to}`;
  return "Chưa đặt ngày hiệu lực";
}

function policyToEditorData(
  policy: ProjectSalesPolicyRecord,
): SalesPolicyEditorInitialData {
  return {
    id: policy.id,
    versionCode: policy.versionCode,
    title: policy.title,
    effectiveFrom: toDateInputValue(policy.effectiveFrom),
    effectiveTo: toDateInputValue(policy.effectiveTo),
    sourceDocumentUrl: policy.sourceDocumentUrl ?? "",
    sourceDocumentName: policy.sourceDocumentName ?? "",
    note: policy.note ?? "",
    defaultOpportunityRatePercent:
      policy.defaultParams?.defaultOpportunityRatePercent ?? 6,
    schemes: policy.schemes,
  };
}

export function ProjectSalesPoliciesPanel({
  projectId,
  initialPolicies,
  canPublish,
  canDeleteDraft,
}: ProjectSalesPoliciesPanelProps) {
  const router = useRouter();
  const [policies, setPolicies] =
    useState<ProjectSalesPolicyRecord[]>(initialPolicies);
  const [editorOpen, setEditorOpen] = useState(false);
  const [editorMode, setEditorMode] = useState<"create" | "edit">("create");
  const [editorInitialData, setEditorInitialData] =
    useState<SalesPolicyEditorInitialData | null>(null);
  const [editingPolicyId, setEditingPolicyId] = useState<string | null>(null);

  const [cloningPolicy, setCloningPolicy] =
    useState<ProjectSalesPolicyRecord | null>(null);
  const [cloneVersionCode, setCloneVersionCode] = useState("");
  const [cloneTitle, setCloneTitle] = useState("");
  const [cloneNote, setCloneNote] = useState("");

  const [isPending, startTransition] = useTransition();

  const sortedPolicies = useMemo(() => sortPolicies(policies), [policies]);

  const openCreateDialog = (preset: "starter" | "blank") => {
    const versionCode = suggestNextVersionCode(policies);
    setEditorMode("create");
    setEditingPolicyId(null);
    setEditorInitialData({
      versionCode,
      title:
        preset === "starter"
          ? "Chính sách bán hàng chuẩn (3 phương án)"
          : "Chính sách bán hàng mới",
      effectiveFrom: toDateInputValue(new Date().toISOString()),
      effectiveTo: "",
      sourceDocumentUrl: "",
      sourceDocumentName: "",
      note: "",
      defaultOpportunityRatePercent: 6,
      schemes:
        preset === "starter"
          ? buildStarterSalesPolicyDraftSchemes()
          : buildBlankSalesPolicyDraftSchemes(),
    });
    setEditorOpen(true);
  };

  const openEditDialog = (policy: ProjectSalesPolicyRecord) => {
    setEditorMode("edit");
    setEditingPolicyId(policy.id);
    setEditorInitialData(policyToEditorData(policy));
    setEditorOpen(true);
  };

  const openCloneDialog = (policy: ProjectSalesPolicyRecord) => {
    setCloningPolicy(policy);
    setCloneVersionCode(suggestNextVersionCode(policies));
    setCloneTitle(`${policy.title} (Bản sao)`);
    setCloneNote(policy.note ?? "");
  };

  const handleSaveEditor = (payload: SalesPolicyEditorSubmitPayload) => {
    startTransition(async () => {
      if (editorMode === "create") {
        const result = await createProjectSalesPolicyDraftAction({
          projectId,
          ...payload,
        });
        if (!result.success) {
          toast.error(result.error);
          return;
        }
        setPolicies((prev) => [result.policy, ...prev]);
        setEditorOpen(false);
        toast.success(`Đã tạo bản nháp ${result.policy.versionCode}.`);
        router.refresh();
        return;
      }

      if (!editingPolicyId) return;
      const result = await updateProjectSalesPolicyDraftAction(
        editingPolicyId,
        payload,
      );
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      setPolicies((prev) =>
        prev.map((item) =>
          item.id === result.policy.id ? result.policy : item,
        ),
      );
      setEditorOpen(false);
      toast.success(`Đã cập nhật bản nháp ${result.policy.versionCode}.`);
      router.refresh();
    });
  };

  const handleConfirmClone = (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!cloningPolicy) return;

    startTransition(async () => {
      const result = await cloneProjectSalesPolicyAction(cloningPolicy.id, {
        versionCode: cloneVersionCode.trim(),
        title: cloneTitle.trim() || undefined,
        note: cloneNote.trim() || null,
      });
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      setPolicies((prev) => [result.policy, ...prev]);
      setCloningPolicy(null);
      toast.success(`Đã nhân bản thành ${result.policy.versionCode}.`);
      router.refresh();
    });
  };

  const handleActivate = (policy: ProjectSalesPolicyRecord) => {
    if (!canPublish) return;
    startTransition(async () => {
      const result = await activateProjectSalesPolicyAction(policy.id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      setPolicies((prev) =>
        prev.map((item) => {
          if (item.id === result.policy.id) return result.policy;
          if (item.status === "ACTIVE") {
            return { ...item, status: "ARCHIVED" };
          }
          return item;
        }),
      );
      toast.success(
        `Đã kích hoạt phiên bản ${result.policy.versionCode} cho dự án.`,
      );
      router.refresh();
    });
  };

  const handleArchive = (policy: ProjectSalesPolicyRecord) => {
    if (!canPublish) return;
    startTransition(async () => {
      const result = await archiveProjectSalesPolicyAction(policy.id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      setPolicies((prev) =>
        prev.map((item) =>
          item.id === result.policy.id ? result.policy : item,
        ),
      );
      toast.success(`Đã lưu trữ phiên bản ${result.policy.versionCode}.`);
      router.refresh();
    });
  };

  const handleDeleteDraft = (policy: ProjectSalesPolicyRecord) => {
    if (!canDeleteDraft) return;
    startTransition(async () => {
      const result = await deleteDraftProjectSalesPolicyAction(policy.id);
      if (!result.success) {
        toast.error(result.error);
        return;
      }
      setPolicies((prev) => prev.filter((item) => item.id !== result.id));
      toast.success(`Đã xóa bản nháp ${policy.versionCode}.`);
      router.refresh();
    });
  };

  return (
    <section className="rounded-2xl border border-slate-100 bg-white p-6 shadow-sm space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-bold text-slate-900">
            Phiên bản chính sách bán hàng (CSBH)
          </h3>
          <p className="mt-1 text-xs text-slate-500">
            Quản lý lịch sử chính sách, nhân bản khi CĐT cập nhật mới. Chỉ có
            một phiên bản <strong className="text-slate-700">Đang áp dụng</strong>{" "}
            tại mỗi thời điểm.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={isPending}
            onClick={() => openCreateDialog("starter")}
            className={adminPrimaryButtonClass}
          >
            <Plus size={15} aria-hidden="true" />
            <span>Tạo nháp mẫu (3 gói)</span>
          </button>
          <button
            type="button"
            disabled={isPending}
            onClick={() => openCreateDialog("blank")}
            className={adminSecondaryButtonClass}
          >
            <FilePlus2 size={15} aria-hidden="true" />
            <span>Tạo nháp trống</span>
          </button>
        </div>
      </div>

      {!canPublish && (
        <p className="rounded-lg border border-amber-200 bg-amber-50/70 px-3 py-2 text-xs text-amber-900">
          Vai trò hiện tại không có quyền kích hoạt / lưu trữ CSBH hoặc xóa bản
          nháp. Bạn vẫn có thể tạo nháp, chỉnh sửa bản nháp và nhân bản phiên
          bản.
        </p>
      )}

      {sortedPolicies.length === 0 ? (
        <div className="rounded-xl border border-dashed border-slate-200 bg-slate-50/60 p-8 text-center">
          <p className="text-sm font-medium text-slate-700">
            Chưa có phiên bản CSBH nào cho dự án này.
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Khi chưa kích hoạt CSBH riêng, trang công khai sẽ dùng cấu hình mặc
            định từ khối Financial Lab.
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {sortedPolicies.map((policy) => (
            <article
              key={policy.id}
              className={`rounded-xl border p-4 transition-colors ${
                policy.status === "ACTIVE"
                  ? "border-emerald-200 bg-emerald-50/20"
                  : "border-slate-200 bg-white"
              }`}
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="rounded bg-slate-100 px-2 py-0.5 font-mono text-xs font-semibold text-slate-800">
                      {policy.versionCode}
                    </span>
                    <span
                      className={`inline-flex rounded border px-2 py-0.5 text-[11px] font-semibold ${STATUS_BADGE_CLASSES[policy.status]}`}
                    >
                      {STATUS_LABELS[policy.status]}
                    </span>
                    <span className="text-xs text-slate-500">
                      {policy.schemes.length} phương án
                    </span>
                  </div>
                  <h4 className="text-sm font-bold text-slate-900">
                    {policy.title}
                  </h4>
                  <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                    <span>
                      {formatDateRange(policy.effectiveFrom, policy.effectiveTo)}
                    </span>
                    {isSafeExternalUrl(policy.sourceDocumentUrl) && (
                      <a
                        href={policy.sourceDocumentUrl ?? "#"}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 font-medium text-[#1F3A32] hover:underline"
                      >
                        <ExternalLink size={12} aria-hidden="true" />
                        <span>
                          {policy.sourceDocumentName || "Tài liệu gốc"}
                        </span>
                      </a>
                    )}
                  </div>
                  {policy.note && (
                    <p className="text-xs text-slate-600">{policy.note}</p>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {policy.status === "DRAFT" && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => openEditDialog(policy)}
                      className={adminSecondaryButtonClass}
                    >
                      <Pencil size={13} aria-hidden="true" />
                      <span>Chỉnh sửa</span>
                    </button>
                  )}

                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => openCloneDialog(policy)}
                    className={adminSecondaryButtonClass}
                  >
                    <Copy size={13} aria-hidden="true" />
                    <span>Nhân bản</span>
                  </button>

                  {policy.status !== "ACTIVE" && canPublish && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleActivate(policy)}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50 cursor-pointer"
                    >
                      <CheckCircle2 size={13} aria-hidden="true" />
                      <span>Kích hoạt</span>
                    </button>
                  )}

                  {policy.status === "ACTIVE" && canPublish && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleArchive(policy)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                      <Archive size={13} aria-hidden="true" />
                      <span>Lưu trữ</span>
                    </button>
                  )}

                  {policy.status === "DRAFT" && canDeleteDraft && (
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleDeleteDraft(policy)}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-red-200 bg-white px-3 py-2 text-xs font-semibold text-red-700 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                    >
                      <Trash2 size={13} aria-hidden="true" />
                      <span>Xóa nháp</span>
                    </button>
                  )}
                </div>
              </div>
            </article>
          ))}
        </div>
      )}

      <SalesPolicyEditorDialog
        open={editorOpen}
        mode={editorMode}
        initialData={editorInitialData}
        isPending={isPending}
        onOpenChange={setEditorOpen}
        onSubmit={handleSaveEditor}
      />

      <Dialog
        open={cloningPolicy !== null}
        onOpenChange={(open) => {
          if (!open) setCloningPolicy(null);
        }}
      >
        <DialogContent className="bg-white p-6 sm:max-w-lg">
          {cloningPolicy && (
            <form onSubmit={handleConfirmClone} className="space-y-4">
              <DialogHeader>
                <DialogTitle>Nhân bản CSBH {cloningPolicy.versionCode}</DialogTitle>
                <DialogDescription>
                  Tạo một bản nháp mới sao chép toàn bộ phương án thanh toán từ
                  phiên bản này.
                </DialogDescription>
              </DialogHeader>
              <div>
                <label
                  htmlFor="clone-version-code"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                >
                  Mã phiên bản mới *
                </label>
                <input
                  id="clone-version-code"
                  type="text"
                  required
                  value={cloneVersionCode}
                  onChange={(event) => setCloneVersionCode(event.target.value)}
                  className={`${adminInputClass} mt-1 font-mono`}
                />
              </div>
              <div>
                <label
                  htmlFor="clone-title"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                >
                  Tiêu đề mới
                </label>
                <input
                  id="clone-title"
                  type="text"
                  value={cloneTitle}
                  onChange={(event) => setCloneTitle(event.target.value)}
                  className={`${adminInputClass} mt-1`}
                />
              </div>
              <div>
                <label
                  htmlFor="clone-note"
                  className="block text-xs font-bold uppercase tracking-wider text-slate-600"
                >
                  Ghi chú
                </label>
                <input
                  id="clone-note"
                  type="text"
                  value={cloneNote}
                  onChange={(event) => setCloneNote(event.target.value)}
                  className={`${adminInputClass} mt-1`}
                />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setCloningPolicy(null)}
                  className={adminSecondaryButtonClass}
                >
                  Hủy
                </button>
                <button
                  type="submit"
                  disabled={isPending || !cloneVersionCode.trim()}
                  className={adminPrimaryButtonClass}
                >
                  {isPending ? "Đang nhân bản..." : "Tạo bản sao nháp"}
                </button>
              </div>
            </form>
          )}
        </DialogContent>
      </Dialog>
    </section>
  );
}
