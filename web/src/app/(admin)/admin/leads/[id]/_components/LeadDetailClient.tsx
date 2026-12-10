"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { CalendarClock, Loader2, MessageSquarePlus, ShieldAlert } from "lucide-react";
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

function toLocalDateTimeInput(iso?: string | null): string {
  if (!iso) return "";
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  const pad = (n: number) => String(n).padStart(2, "0");
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function LeadDetailClient({ lead }: { lead: AdminLead }) {
  const router = useRouter();
  const [assignedTo, setAssignedTo] = useState(lead.assignedTo ?? "");
  const [followUpAt, setFollowUpAt] = useState(() =>
    toLocalDateTimeInput(lead.followUpAt),
  );
  const [priority, setPriority] = useState<LeadPriority>(
    lead.priority ?? "NORMAL",
  );
  const [noteText, setNoteText] = useState("");
  const [anonymizeOpen, setAnonymizeOpen] = useState(false);
  const [isPending, startTransition] = useTransition();

  const handleSaveFollowUp = (e: React.FormEvent) => {
    e.preventDefault();
    if (isPending) return;

    startTransition(async () => {
      const isoFollowUp = followUpAt
        ? new Date(followUpAt).toISOString()
        : null;
      const result = await updateLeadFollowUpAction(lead.id, {
        assignedTo: assignedTo.trim() || null,
        followUpAt: isoFollowUp,
        priority,
      });

      if (result.success) {
        toast.success("Đã cập nhật lịch hẹn & phân công tư vấn.");
        router.refresh();
        return;
      }
      toast.error(result.error);
    });
  };

  const handleAddNote = (e: React.FormEvent) => {
    e.preventDefault();
    if (isPending || noteText.trim().length < 2) return;

    startTransition(async () => {
      const result = await addLeadNoteAction(lead.id, {
        note: noteText.trim(),
      });
      if (result.success) {
        setNoteText("");
        toast.success("Đã lưu ghi chú chăm sóc khách hàng.");
        router.refresh();
        return;
      }
      toast.error(result.error);
    });
  };

  const handleAnonymize = () => {
    if (isPending) return;
    startTransition(async () => {
      const result = await anonymizeLeadAction(lead.id);
      setAnonymizeOpen(false);
      if (result.success) {
        toast.success("Đã ẩn danh dữ liệu cá nhân của lead.");
        router.refresh();
        return;
      }
      toast.error(result.error);
    });
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
      {/* Cột trái: Lịch sử & Ghi chú */}
      <div className="lg:col-span-2 space-y-6">
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="font-bold text-slate-800 flex items-center gap-2">
            <MessageSquarePlus size={18} className="text-indigo-600" aria-hidden="true" />
            Thêm ghi chú nội bộ
          </h2>
          <form onSubmit={handleAddNote} className="space-y-3">
            <textarea
              rows={3}
              required
              minLength={2}
              value={noteText}
              disabled={isPending}
              onChange={(e) => setNoteText(e.target.value)}
              aria-label="Nội dung ghi chú chăm sóc"
              placeholder="Ghi chú kết quả cuộc gọi, nhu cầu tài chính, thời điểm hẹn xem nhà mẫu..."
              className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-800 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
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
            Lịch sử thao tác & chăm sóc ({lead.activities?.length ?? 0})
          </h2>
          {!lead.activities || lead.activities.length === 0 ? (
            <p className="text-sm text-slate-400 italic">
              Chưa có hoạt động nào được ghi nhận.
            </p>
          ) : (
            <ol className="space-y-3">
              {lead.activities.map((act) => (
                <li
                  key={act.id}
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-4 text-sm"
                >
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-slate-800">
                      {act.action}
                      {act.fromStatus &&
                        act.toStatus &&
                        act.fromStatus !== act.toStatus && (
                          <span className="ml-2 text-xs font-normal text-indigo-700">
                            {getLeadStatusLabel(act.fromStatus)} →{" "}
                            {getLeadStatusLabel(act.toStatus)}
                          </span>
                        )}
                    </span>
                    <span className="text-xs text-slate-400 font-mono">
                      {format(new Date(act.createdAt), "dd/MM/yyyy HH:mm")} ·{" "}
                      {act.actorName || "Admin"}
                    </span>
                  </div>
                  {act.note && (
                    <p className="mt-1.5 text-xs text-slate-600 leading-relaxed">
                      {act.note}
                    </p>
                  )}
                </li>
              ))}
            </ol>
          )}
        </section>
      </div>

      {/* Cột phải: Follow-up & Quyền riêng tư */}
      <div className="space-y-6">
        <section className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs space-y-4">
          <h2 className="font-bold text-slate-800 flex items-center gap-2">
            <CalendarClock size={18} className="text-indigo-600" aria-hidden="true" />
            Lịch hẹn & Phân công
          </h2>
          <form onSubmit={handleSaveFollowUp} className="space-y-4">
            <div>
              <label
                htmlFor="lead-assigned-to"
                className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1"
              >
                Chuyên viên phụ trách
              </label>
              <input
                id="lead-assigned-to"
                type="text"
                value={assignedTo}
                disabled={isPending}
                onChange={(e) => setAssignedTo(e.target.value)}
                placeholder="Ví dụ: Nguyễn Thế Nam"
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800"
              />
            </div>

            <div>
              <label
                htmlFor="lead-followup-at"
                className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1"
              >
                Thời điểm follow-up tiếp theo
              </label>
              <input
                id="lead-followup-at"
                type="datetime-local"
                value={followUpAt}
                disabled={isPending}
                onChange={(e) => setFollowUpAt(e.target.value)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800"
              />
            </div>

            <div>
              <label
                htmlFor="lead-priority"
                className="block text-xs font-bold uppercase tracking-wider text-slate-500 mb-1"
              >
                Mức độ ưu tiên
              </label>
              <select
                id="lead-priority"
                value={priority}
                disabled={isPending}
                onChange={(e) => setPriority(e.target.value as LeadPriority)}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-800"
              >
                {LEAD_PRIORITIES.map((p) => (
                  <option key={p} value={p}>
                    {LEAD_PRIORITY_LABELS[p]}
                  </option>
                ))}
              </select>
            </div>

            <button
              type="submit"
              disabled={isPending}
              className="w-full rounded-lg bg-indigo-600 px-4 py-2 text-sm font-bold text-white hover:bg-indigo-700 disabled:opacity-50"
            >
              Cập nhật lịch chăm sóc
            </button>
          </form>
        </section>

        <section className="bg-white rounded-2xl border border-rose-200 p-6 shadow-xs space-y-3">
          <h2 className="font-bold text-rose-900 flex items-center gap-2 text-sm">
            <ShieldAlert size={16} className="text-rose-600" aria-hidden="true" />
            Quyền riêng tư & Lưu trữ dữ liệu
          </h2>
          <p className="text-xs text-slate-600 leading-relaxed">
            {lead.anonymizedAt
              ? `Dữ liệu cá nhân đã được ẩn danh vào ${format(new Date(lead.anonymizedAt), "dd/MM/yyyy HH:mm")}.`
              : "Ẩn danh họ tên, số điện thoại, email và tin nhắn theo yêu cầu xóa dữ liệu hoặc hết thời hạn lưu trữ."}
          </p>
          {!lead.anonymizedAt && (
            <button
              type="button"
              disabled={isPending}
              onClick={() => setAnonymizeOpen(true)}
              className="w-full rounded-lg border border-rose-300 bg-rose-50 px-3 py-2 text-xs font-bold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
            >
              Ẩn danh dữ liệu cá nhân (Anonymize)
            </button>
          )}
        </section>
      </div>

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
              className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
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
    </div>
  );
}
