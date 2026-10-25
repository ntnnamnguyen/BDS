"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, CheckCircle2, Loader2 } from "lucide-react";
import { toast } from "sonner";

import { updateLeadStatusAction } from "@/features/leads/actions";
import {
  getLeadStatusLabel,
  LEAD_STATUSES,
  type LeadStatus,
} from "@/features/leads/schemas";

const STATUS_STYLES: Record<LeadStatus, string> = {
  NEW: "bg-indigo-50 text-indigo-700 border-indigo-200 focus:ring-indigo-500/20",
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

  const handleStatusChange = (nextStatus: LeadStatus) => {
    if (nextStatus === status || isPending) return;

    const previousStatus = status;
    setStatus(nextStatus);

    startTransition(async () => {
      const result = await updateLeadStatusAction(leadId, nextStatus);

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

  const quickNext = NEXT_STATUS_TRANSITION[status];

  return (
    <div className="flex flex-col items-end gap-1.5">
      <div className="relative inline-flex items-center">
        <select
          value={status}
          disabled={isPending}
          aria-label={`Trạng thái của ${leadName}`}
          onChange={(e) => handleStatusChange(e.target.value as LeadStatus)}
          className={`appearance-none cursor-pointer rounded-full border pl-3 pr-7 py-1 text-xs font-bold tracking-wide transition-all focus:outline-none focus:ring-2 disabled:opacity-60 ${STATUS_STYLES[status]}`}
        >
          {LEAD_STATUSES.map((option) => (
            <option
              key={option}
              value={option}
              className="bg-white text-slate-800 font-medium"
            >
              {getLeadStatusLabel(option)} ({option})
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute right-2.5 flex items-center text-current opacity-70">
          {isPending ? (
            <Loader2 size={12} className="animate-spin" />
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
      </div>

      {quickNext && (
        <button
          type="button"
          disabled={isPending}
          onClick={() => handleStatusChange(quickNext.next)}
          className="inline-flex items-center gap-1 text-[11px] font-medium text-indigo-600 hover:text-indigo-800 disabled:opacity-50 transition-colors"
          title={`Chuyển nhanh sang ${getLeadStatusLabel(quickNext.next)}`}
        >
          <span>{quickNext.label}</span>
          {quickNext.next === "CLOSED" ? (
            <CheckCircle2 size={12} />
          ) : (
            <ArrowRight size={12} />
          )}
        </button>
      )}
    </div>
  );
}

