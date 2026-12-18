import Link from "next/link";
import {
  Building2,
  CalendarClock,
  ExternalLink,
  History,
  Mail,
  MessageSquare,
  Phone,
} from "lucide-react";

import { LeadStatusSelect } from "@/app/(admin)/admin/leads/_components/LeadStatusSelect";
import {
  getLeadIntentLabel,
  LEAD_PRIORITY_LABELS,
  WATCHLIST_TOPIC_LABELS,
  type AdminLead,
} from "@/features/leads/schemas";
import {
  formatDateTimeVi,
  formatRelativeTimeVi,
  isPlainRecord,
} from "@/lib/format";

export function LeadTableRow({ lead }: { lead: AdminLead }) {
  const hasScenario =
    isPlainRecord(lead.interestData) && lead.intent !== "WATCHLIST";

  return (
    <tr className="hover:bg-slate-50/60 transition-colors align-top">
      <td className="px-3 py-3.5 max-w-[250px]">
        <div className="flex items-center gap-2">
          <Link
            href={`/admin/leads/${lead.id}`}
            className="font-semibold text-slate-800 hover:text-[#1F3A32] hover:underline"
          >
            {lead.fullName}
          </Link>
          {lead.priority === "HIGH" && (
            <span className="rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700">
              {LEAD_PRIORITY_LABELS.HIGH}
            </span>
          )}
        </div>
        {lead.email && (
          <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
            <Mail size={12} className="text-slate-400 shrink-0" aria-hidden="true" />
            <a
              href={`mailto:${lead.email}`}
              className="hover:text-[#1F3A32] hover:underline truncate"
            >
              {lead.email}
            </a>
          </div>
        )}
        {lead.message && (
          <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600 border border-slate-100">
            <MessageSquare
              size={13}
              aria-hidden="true"
              className="text-slate-400 shrink-0 mt-0.5"
            />
            <p className="line-clamp-2 leading-relaxed">{lead.message}</p>
          </div>
        )}
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <Link
            href={`/admin/leads/${lead.id}`}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1F3A32] hover:text-[#162B25]"
          >
            <History size={12} aria-hidden="true" />
            Chi tiết &amp; Ghi chú
          </Link>
          <span
            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold border ${
              lead.intent === "WATCHLIST"
                ? "bg-teal-50 text-teal-800 border-teal-200"
                : "bg-slate-100 text-slate-700 border-slate-200"
            }`}
          >
            {getLeadIntentLabel(lead.intent ?? "CONSULTATION")}
          </span>
          {lead.intent === "WATCHLIST" &&
            lead.watchlistTopics?.map((topic) => (
              <span
                key={topic}
                className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] text-emerald-800 border border-emerald-200"
              >
                {WATCHLIST_TOPIC_LABELS[topic]}
              </span>
            ))}
          {hasScenario && (
            <span className="rounded bg-[#EDF3F0] px-1.5 py-0.5 text-[10px] font-semibold text-[#1F3A32] border border-[#C5D8CF]">
              Có kịch bản đính kèm
            </span>
          )}
        </div>
      </td>

      <td className="px-3 py-3.5 whitespace-nowrap">
        {lead.phone ? (
          <a
            href={lead.phone === "REDACTED" ? undefined : `tel:${lead.phone}`}
            className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-mono font-semibold text-slate-700 hover:bg-[#EDF3F0] hover:text-[#1F3A32] transition-colors"
          >
            <Phone size={14} className="text-[#1F3A32]" aria-hidden="true" />
            {lead.phone}
          </a>
        ) : (
          <span className="inline-flex items-center rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 border border-teal-200">
            Chỉ nhận qua Email
          </span>
        )}
      </td>

      <td className="px-3 py-3.5 max-w-[200px]">
        {lead.project ? (
          <div className="space-y-1">
            <Link
              href={`/projects/${lead.project.slug}`}
              target="_blank"
              className="inline-flex items-center gap-1.5 font-medium text-sm text-[#1F3A32] hover:text-[#162B25] hover:underline"
            >
              <Building2 size={15} className="shrink-0" aria-hidden="true" />
              <span>{lead.project.name}</span>
              <ExternalLink size={12} className="opacity-60" aria-hidden="true" />
            </Link>
          </div>
        ) : (
          <span className="inline-flex items-center gap-1.5 text-sm text-slate-500 italic">
            Tư vấn danh mục chung
          </span>
        )}
        <div className="mt-1 text-xs text-slate-500">
          Phụ trách: <strong>{lead.assignedTo || "Chưa gán"}</strong>
        </div>
      </td>

      <td className="px-3 py-3.5">
        <div className="text-sm font-medium text-slate-700">
          {formatRelativeTimeVi(lead.createdAt)}
        </div>
        <div className="text-xs text-slate-400 font-mono mt-0.5">
          {formatDateTimeVi(lead.createdAt, "")}
        </div>
        {lead.followUpAt && (
          <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
            <CalendarClock size={11} aria-hidden="true" />
            Hẹn: {formatDateTimeVi(lead.followUpAt)}
          </div>
        )}
      </td>

      <td className="px-3 py-3.5 text-right">
        <LeadStatusSelect
          key={`${lead.id}-${lead.status}`}
          leadId={lead.id}
          initialStatus={lead.status}
          leadName={lead.fullName}
        />
      </td>
    </tr>
  );
}
