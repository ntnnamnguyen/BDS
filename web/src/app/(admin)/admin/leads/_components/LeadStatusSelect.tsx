"use client";

import React, { useState } from "react";
import { ArrowRight, CheckCircle2, ChevronDown, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";

import {
  adminInputClass,
  adminLabelClass,
  adminSecondaryButtonClass,
} from "@/components/admin/form-styles";
import { useAdminAction } from "@/components/admin/use-admin-action";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  reopenLeadAction,
  updateLeadStatusAction,
} from "@/features/leads/actions";
import {
  ALLOWED_LEAD_TRANSITIONS,
  getLeadStatusLabel,
  REOPEN_TARGET_STATUSES,
  type LeadStatus,
} from "@/features/leads/schemas";

const STATUS_STYLES: Record<LeadStatus, string> = {
  NEW: "bg-[#EDF3F0] text-[#1F3A32] border-[#C5D8CF] focus:ring-[#1F3A32]/20",
  CONTACTED: "bg-sky-50 text-sky-700 border-sky-200 focus:ring-sky-500/20",
  FOLLOWING:
    "bg-amber-50 text-amber-700 border-amber-200 focus:ring-amber-500/20",
  CLOSED:
    "bg-emerald-50 text-emerald-700 border-emerald-200 focus:ring-emerald-500/20",
  CANCELLED:
    "bg-slate-100 text-slate-600 border-slate-200 focus:ring-slate-500/20",
};

const NEXT_STATUS_TRANSITION: Partial<
  Record<LeadStatus, { next: LeadStatus; label: string }>
> = {
  NEW: { next: "CONTACTED", label: "Đánh dấu Đã liên hệ" },
  CONTACTED: { next: "FOLLOWING", label: "Chuyển sang Theo dõi" },
  FOLLOWING: { next: "CLOSED", label: "Chốt thành công" },
};

interface LeadStatusSelectProps {
  leadId: string;
  initialStatus: LeadStatus;
  leadName: string;
}

function ReopenLeadForm({
  leadId,
  leadName,
  currentStatus,
  isPending,
  onClose,
  onSubmit,
}: {
  leadId: string;
  leadName: string;
  currentStatus: LeadStatus;
  isPending: boolean;
  onClose: () => void;
  onSubmit: (
    targetStatus: (typeof REOPEN_TARGET_STATUSES)[number],
    reason: string,
    expectedStatus: LeadStatus,
  ) => void;
}) {
  const [reopenTarget, setReopenTarget] =
    useState<(typeof REOPEN_TARGET_STATUSES)[number]>("FOLLOWING");
  const [reopenReason, setReopenReason] = useState("");

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onSubmit(reopenTarget, reopenReason, currentStatus);
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>Mở lại khách hàng {leadName}</DialogTitle>
        <DialogDescription>
          Chuyển từ trạng thái kết thúc về quy trình chăm sóc yêu cầu ghi rõ lý do để lưu lịch sử.
        </DialogDescription>
      </DialogHeader>

      <div>
        <label htmlFor={`reopen-target-${leadId}`} className={adminLabelClass}>
          Trạng thái đích
        </label>
        <select
          id={`reopen-target-${leadId}`}
          value={reopenTarget}
          onChange={(event) =>
            setReopenTarget(
              event.target.value as (typeof REOPEN_TARGET_STATUSES)[number],
            )
          }
          className={adminInputClass}
        >
          {REOPEN_TARGET_STATUSES.map((option) => (
            <option key={option} value={option}>
              {getLeadStatusLabel(option)} ({option})
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor={`reopen-reason-${leadId}`} className={adminLabelClass}>
          Lý do mở lại (tối thiểu 5 ký tự)
        </label>
        <textarea
          id={`reopen-reason-${leadId}`}
          required
          minLength={5}
          rows={3}
          value={reopenReason}
          onChange={(event) => setReopenReason(event.target.value)}
          placeholder="Ví dụ: Khách hàng liên hệ lại muốn xem căn hộ 3PN..."
          className={adminInputClass}
        />
      </div>

      <DialogFooter className="flex justify-end gap-2">
        <button
          type="button"
          disabled={isPending}
          onClick={onClose}
          className={adminSecondaryButtonClass}
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={isPending || reopenReason.trim().length < 5}
          className="rounded-lg bg-[#1F3A32] px-4 py-2 text-sm font-bold text-white hover:bg-[#162B25] disabled:opacity-50"
        >
          Xác nhận mở lại
        </button>
      </DialogFooter>
    </form>
  );
}

export function LeadStatusSelect({
  leadId,
  initialStatus,
  leadName,
}: LeadStatusSelectProps) {
  const { isPending, runAction } = useAdminAction();
  const [status, setStatus] = useState<LeadStatus>(initialStatus);
  const [reopenOpen, setReopenOpen] = useState(false);

  const allowedNext = ALLOWED_LEAD_TRANSITIONS[status] ?? [];
  const selectableStatuses: LeadStatus[] = [status, ...allowedNext];
  const isTerminal = status === "CLOSED" || status === "CANCELLED";
  const quickNext = NEXT_STATUS_TRANSITION[status];

  const handleStatusChange = (nextStatus: LeadStatus) => {
    if (nextStatus === status || isPending) return;
    if (!allowedNext.includes(nextStatus)) {
      toast.error("Chuyển trạng thái không hợp lệ theo quy trình.");
      return;
    }

    const previousStatus = status;
    setStatus(nextStatus);

    runAction(
      () =>
        updateLeadStatusAction(leadId, nextStatus, {
          expectedStatus: previousStatus,
        }),
      {
        successMessage: `Đã cập nhật trạng thái của "${leadName}" sang ${getLeadStatusLabel(nextStatus)}.`,
        onError: () => setStatus(previousStatus),
      },
    );
  };

  const handleReopen = (
    targetStatus: (typeof REOPEN_TARGET_STATUSES)[number],
    reason: string,
    expectedStatus: LeadStatus,
  ) => {
    runAction(
      () =>
        reopenLeadAction(leadId, {
          targetStatus,
          reason,
          expectedStatus,
        }),
      {
        successMessage: `Đã mở lại "${leadName}" sang ${getLeadStatusLabel(targetStatus)}.`,
        onSuccess: () => {
          setStatus(targetStatus);
          setReopenOpen(false);
        },
      },
    );
  };

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="relative inline-flex items-center">
        <select
          value={status}
          disabled={isPending || allowedNext.length === 0}
          aria-label={`Trạng thái của ${leadName}`}
          onChange={(event) => handleStatusChange(event.target.value as LeadStatus)}
          className={`appearance-none cursor-pointer rounded-full border pl-3 pr-7 py-1 text-xs font-bold tracking-wide transition-all focus:outline-none focus:ring-2 disabled:opacity-75 disabled:cursor-default ${STATUS_STYLES[status]}`}
        >
          {selectableStatuses.map((option) => (
            <option
              key={option}
              value={option}
              className="bg-white text-slate-800 font-medium"
            >
              {getLeadStatusLabel(option)} ({option})
            </option>
          ))}
        </select>
        {allowedNext.length > 0 && (
          <div className="pointer-events-none absolute right-2.5 flex items-center text-current opacity-70">
            {isPending ? (
              <Loader2 size={12} className="animate-spin" aria-hidden="true" />
            ) : (
              <ChevronDown size={12} aria-hidden="true" />
            )}
          </div>
        )}
      </div>

      {quickNext && (
        <button
          type="button"
          disabled={isPending}
          onClick={() => handleStatusChange(quickNext.next)}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1F3A32] hover:text-[#162B25] disabled:opacity-50 transition-colors cursor-pointer"
          title={`Chuyển nhanh sang ${getLeadStatusLabel(quickNext.next)}`}
        >
          <span>{quickNext.label}</span>
          {quickNext.next === "CLOSED" ? (
            <CheckCircle2 size={12} aria-hidden="true" />
          ) : (
            <ArrowRight size={12} aria-hidden="true" />
          )}
        </button>
      )}

      {isTerminal && (
        <>
          <button
            type="button"
            disabled={isPending}
            onClick={() => setReopenOpen(true)}
            className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-600 hover:text-[#1F3A32] disabled:opacity-50 cursor-pointer"
          >
            <RotateCcw size={12} aria-hidden="true" />
            <span>Mở lại Lead</span>
          </button>

          <Dialog open={reopenOpen} onOpenChange={setReopenOpen}>
            <DialogContent className="bg-white p-6 sm:max-w-md text-left">
              {reopenOpen && (
                <ReopenLeadForm
                  leadId={leadId}
                  leadName={leadName}
                  currentStatus={status}
                  isPending={isPending}
                  onClose={() => setReopenOpen(false)}
                  onSubmit={handleReopen}
                />
              )}
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}
