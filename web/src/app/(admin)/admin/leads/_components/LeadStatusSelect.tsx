"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Loader2, RotateCcw } from "lucide-react";
import { toast } from "sonner";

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

export function LeadStatusSelect({
  leadId,
  initialStatus,
  leadName,
}: LeadStatusSelectProps) {
  const router = useRouter();
  const [status, setStatus] = useState<LeadStatus>(initialStatus);
  const [isPending, startTransition] = useTransition();
  const [reopenOpen, setReopenOpen] = useState(false);
  const [reopenTarget, setReopenTarget] =
    useState<(typeof REOPEN_TARGET_STATUSES)[number]>("FOLLOWING");
  const [reopenReason, setReopenReason] = useState("");

  const allowedNext = ALLOWED_LEAD_TRANSITIONS[status] ?? [];
  const selectableStatuses: LeadStatus[] = [status, ...allowedNext];
  const isTerminal = status === "CLOSED" || status === "CANCELLED";

  const handleStatusChange = (nextStatus: LeadStatus) => {
    if (nextStatus === status || isPending) return;
    if (!allowedNext.includes(nextStatus)) {
      toast.error("Chuyển trạng thái không hợp lệ theo quy trình.");
      return;
    }

    const previousStatus = status;
    setStatus(nextStatus);

    startTransition(async () => {
      const result = await updateLeadStatusAction(leadId, nextStatus, {
        expectedStatus: previousStatus,
      });

      if (result.success) {
        toast.success(
          `Đã cập nhật trạng thái của "${leadName}" sang ${getLeadStatusLabel(nextStatus)}.`,
        );
        router.refresh();
        return;
      }

      setStatus(previousStatus);
      toast.error(result.error);
    });
  };

  const handleReopenSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isPending) return;

    startTransition(async () => {
      const result = await reopenLeadAction(leadId, {
        targetStatus: reopenTarget,
        reason: reopenReason,
        expectedStatus: status,
      });

      if (result.success) {
        setStatus(reopenTarget);
        setReopenOpen(false);
        setReopenReason("");
        toast.success(
          `Đã mở lại "${leadName}" sang ${getLeadStatusLabel(reopenTarget)}.`,
        );
        router.refresh();
        return;
      }

      toast.error(result.error);
    });
  };

  const quickNext = NEXT_STATUS_TRANSITION[status];

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="relative inline-flex items-center">
        <select
          value={status}
          disabled={isPending || allowedNext.length === 0}
          aria-label={`Trạng thái của ${leadName}`}
          onChange={(e) => handleStatusChange(e.target.value as LeadStatus)}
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
              <svg
                className="h-3 w-3 fill-current"
                viewBox="0 0 20 20"
                aria-hidden="true"
              >
                <path d="M5.293 7.293a1 1 0 011.414 0L10 10.586l3.293-3.293a1 1 0 111.414 1.414l-4 4a1 1 0 01-1.414 0l-4-4a1 1 0 010-1.414z" />
              </svg>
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
              <form onSubmit={handleReopenSubmit} className="space-y-4">
                <DialogHeader>
                  <DialogTitle>Mở lại khách hàng {leadName}</DialogTitle>
                  <DialogDescription>
                    Chuyển từ trạng thái kết thúc về quy trình chăm sóc yêu cầu ghi rõ lý do để lưu lịch sử.
                  </DialogDescription>
                </DialogHeader>

                <div>
                  <label
                    htmlFor={`reopen-target-${leadId}`}
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1"
                  >
                    Trạng thái đích
                  </label>
                  <select
                    id={`reopen-target-${leadId}`}
                    value={reopenTarget}
                    onChange={(e) =>
                      setReopenTarget(
                        e.target.value as (typeof REOPEN_TARGET_STATUSES)[number],
                      )
                    }
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800"
                  >
                    {REOPEN_TARGET_STATUSES.map((opt) => (
                      <option key={opt} value={opt}>
                        {getLeadStatusLabel(opt)} ({opt})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label
                    htmlFor={`reopen-reason-${leadId}`}
                    className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1"
                  >
                    Lý do mở lại (tối thiểu 5 ký tự)
                  </label>
                  <textarea
                    id={`reopen-reason-${leadId}`}
                    required
                    minLength={5}
                    rows={3}
                    value={reopenReason}
                    onChange={(e) => setReopenReason(e.target.value)}
                    placeholder="Ví dụ: Khách hàng liên hệ lại muốn xem căn hộ 3PN..."
                    className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-800"
                  />
                </div>

                <DialogFooter className="flex justify-end gap-2">
                  <button
                    type="button"
                    disabled={isPending}
                    onClick={() => setReopenOpen(false)}
                    className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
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
            </DialogContent>
          </Dialog>
        </>
      )}
    </div>
  );
}
