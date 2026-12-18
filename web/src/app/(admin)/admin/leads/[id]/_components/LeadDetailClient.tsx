"use client";

import React, { useState } from "react";
import { CalendarClock, Loader2, MessageSquarePlus, ShieldAlert } from "lucide-react";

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
  addLeadNoteAction,
  anonymizeLeadAction,
  updateLeadFollowUpAction,
} from "@/features/leads/actions";
import {
  getLeadStatusLabel,
  LEAD_PRIORITIES,
  LEAD_PRIORITY_LABELS,
  type AdminLead,
  type LeadPriority,
} from "@/features/leads/schemas";
import { formatDateTimeVi } from "@/lib/format";

function toLocalDateTimeInput(iso?: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (num: number) => String(num).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function LeadDetailClient({
  lead,
  canAnonymize = false,
}: {
  lead: AdminLead;
  canAnonymize?: boolean;
}) {
  const { isPending, runAction } = useAdminAction();
  const [assignedTo, setAssignedTo] = useState(lead.assignedTo ?? "");
  const [followUpAt, setFollowUpAt] = useState(() =>
    toLocalDateTimeInput(lead.followUpAt),
  );
  const [priority, setPriority] = useState<LeadPriority>(
    lead.priority ?? "NORMAL",
  );
  const [noteText, setNoteText] = useState("");
  const [anonymizeOpen, setAnonymizeOpen] = useState(false);

  const handleSaveFollowUp = (event: React.FormEvent) => {
    event.preventDefault();
    const isoFollowUp = followUpAt ? new Date(followUpAt).toISOString() : null;
    runAction(
      () =>
        updateLeadFollowUpAction(lead.id, {
          assignedTo: assignedTo.trim() || null,
          followUpAt: isoFollowUp,
          priority,
        }),
      { successMessage: "Đã cập nhật lịch hẹn & phân công tư vấn." },
    );
  };

  const handleAddNote = (event: React.FormEvent) => {
    event.preventDefault();
    if (noteText.trim().length < 2) return;

    runAction(() => addLeadNoteAction(lead.id, { note: noteText.trim() }), {
      successMessage: "Đã lưu ghi chú chăm sóc khách hàng.",
      onSuccess: () => setNoteText(""),
    });
  };

  const handleAnonymize = () => {
    runAction(() => anonymizeLeadAction(lead.id), {
      successMessage: "Đã ẩn danh dữ liệu cá nhân của lead.",
      onSuccess: () => setAnonymizeOpen(false),
      onError: () => setAnonymizeOpen(false),
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      <div className="lg:col-span-2 space-y-6">
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="font-bold text-slate-800 flex items-center gap-2">
            <MessageSquarePlus size={18} className="text-[#1F3A32]" aria-hidden="true" />
            Thêm ghi chú nội bộ
          </h2>
          <form onSubmit={handleAddNote} className="space-y-3">
            <textarea
              rows={3}
              required
              minLength={2}
              value={noteText}
              disabled={isPending}
              onChange={(event) => setNoteText(event.target.value)}
              aria-label="Nội dung ghi chú chăm sóc"
              placeholder="Ghi chú kết quả cuộc gọi, nhu cầu tài chính, thời điểm hẹn xem nhà mẫu..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-[#1F3A32] focus:outline-none focus:ring-2 focus:ring-[#1F3A32]/20"
            />
            <div className="flex justify-end">
              <button
                type="submit"
                disabled={isPending || noteText.trim().length < 2}
                className="inline-flex items-center gap-2 rounded-lg bg-slate-900 px-4 py-2 text-xs font-bold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                {isPending && (
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                )}
                Lưu ghi chú
              </button>
            </div>
          </form>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="font-bold text-slate-800">
            Lịch sử thao tác &amp; chăm sóc ({lead.activities?.length ?? 0})
          </h2>
          {!lead.activities || lead.activities.length === 0 ? (
            <p className="text-sm text-slate-400 italic">
              Chưa có hoạt động nào được ghi nhận.
            </p>
          ) : (
            <ol className="space-y-3">
              {lead.activities.map((activity) => (
                <li
                  key={activity.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800">
                      {activity.action}
                      {activity.fromStatus &&
                        activity.toStatus &&
                        activity.fromStatus !== activity.toStatus && (
                          <span className="ml-2 text-xs font-normal text-[#1F3A32]">
                            {getLeadStatusLabel(activity.fromStatus)} →{" "}
                            {getLeadStatusLabel(activity.toStatus)}
                          </span>
                        )}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      {formatDateTimeVi(activity.createdAt)} ·{" "}
                      {activity.actorName || "Admin"}
                    </span>
                  </div>
                  {activity.note && (
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                      {activity.note}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      <div className="space-y-6">
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="font-bold text-slate-800 flex items-center gap-2">
            <CalendarClock size={18} className="text-[#1F3A32]" aria-hidden="true" />
            Lịch hẹn &amp; Phân công
          </h2>
          <form onSubmit={handleSaveFollowUp} className="space-y-4">
            <div>
              <label htmlFor="lead-assigned-to" className={adminLabelClass}>
                Chuyên viên phụ trách
              </label>
              <input
                id="lead-assigned-to"
                type="text"
                value={assignedTo}
                disabled={isPending}
                onChange={(event) => setAssignedTo(event.target.value)}
                placeholder="Ví dụ: Nguyễn Thế Nam"
                className={adminInputClass}
              />
            </div>

            <div>
              <label htmlFor="lead-followup-at" className={adminLabelClass}>
                Thời điểm follow-up tiếp theo
              </label>
              <input
                id="lead-followup-at"
                type="datetime-local"
                value={followUpAt}
                disabled={isPending}
                onChange={(event) => setFollowUpAt(event.target.value)}
                className={adminInputClass}
              />
            </div>

            <div>
              <label htmlFor="lead-priority" className={adminLabelClass}>
                Mức độ ưu tiên
              </label>
              <select
                id="lead-priority"
                value={priority}
                disabled={isPending}
                onChange={(event) => setPriority(event.target.value as LeadPriority)}
                className={adminInputClass}
              >
                {LEAD_PRIORITIES.map((priorityOption) => (
                  <option key={priorityOption} value={priorityOption}>
                    {LEAD_PRIORITY_LABELS[priorityOption]}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-lg bg-[#1F3A32] px-4 py-2 text-sm font-bold text-white hover:bg-[#162B25] disabled:opacity-50"
            >
              Cập nhật lịch chăm sóc
            </button>
          </form>
        </section>

        <section className="bg-white rounded-2xl border border-rose-200 p-6 shadow-xs space-y-3">
          <h2 className="font-bold text-rose-900 flex items-center gap-2 text-sm">
            <ShieldAlert size={16} className="text-rose-600" aria-hidden="true" />
            Quyền riêng tư &amp; Lưu trữ dữ liệu
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {lead.anonymizedAt
              ? `Dữ liệu cá nhân đã được ẩn danh vào ${formatDateTimeVi(lead.anonymizedAt)}.`
              : "Ẩn danh họ tên, số điện thoại, email và tin nhắn theo yêu cầu xóa dữ liệu hoặc hết thời hạn lưu trữ."}
          </p>
          {canAnonymize && !lead.anonymizedAt && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => setAnonymizeOpen(true)}
              className="w-full rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50 cursor-pointer"
            >
              Ẩn danh dữ liệu cá nhân (Anonymize)
            </button>
          )}
        </section>
      </div>

      {canAnonymize && (
        <Dialog open={anonymizeOpen} onOpenChange={setAnonymizeOpen}>
          <DialogContent className="bg-white p-6 sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Xác nhận ẩn danh dữ liệu Lead</DialogTitle>
              <DialogDescription>
                Hành động này sẽ xóa vĩnh viễn họ tên, SĐT, email và nội dung tư vấn của{" "}
                <strong className="text-slate-900">{lead.fullName}</strong> nhưng giữ lại lịch sử trạng thái phục vụ thống kê.
              </DialogDescription>
            </DialogHeader>
            <DialogFooter className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setAnonymizeOpen(false)}
                className={adminSecondaryButtonClass}
              >
                Hủy
              </button>
              <button
                type="button"
                disabled={isPending}
                onClick={handleAnonymize}
                className="rounded-lg bg-rose-600 px-4 py-2 text-sm font-bold text-white hover:bg-rose-700"
              >
                Xác nhận ẩn danh
              </button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}
    </div>
  );
}
