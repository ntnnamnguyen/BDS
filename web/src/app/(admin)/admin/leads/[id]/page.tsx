import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, Mail, Phone } from "lucide-react";

import { LeadDetailClient } from "@/app/(admin)/admin/leads/[id]/_components/LeadDetailClient";
import { LeadInterestDataSection } from "@/app/(admin)/admin/leads/[id]/_components/LeadInterestDataSection";
import { LeadStatusSelect } from "@/app/(admin)/admin/leads/_components/LeadStatusSelect";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { getAdminLead } from "@/features/leads/api.server";
import {
  getLeadIntentLabel,
  WATCHLIST_TOPIC_LABELS,
} from "@/features/leads/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { isApiError } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { isPlainRecord } from "@/lib/format";
import { hasAdminPermission } from "@/lib/rbac";

export const dynamic = "force-dynamic";

const INTEREST_SECTION_TITLES: Record<string, string> = {
  project_watchlist: "Thông tin đăng ký theo dõi (Watchlist)",
  project_comparison_scenario: "Kịch bản so sánh dự án đính kèm",
  consultation_request: "Yêu cầu trao đổi & Kênh liên hệ",
  work_feedback: "Góp ý & Liên hệ công việc",
  project_unit_financial_scenario: "Kịch bản tài chính đính kèm",
  investment_cashflow_scenario: "Kịch bản tài chính đính kèm",
};

function getPreferredContactBanner(data: Record<string, unknown>): {
  channelLabel: string | null;
  callWindowLabel: string | null;
} {
  const preferredContactChannel =
    typeof data.preferredContactChannel === "string"
      ? data.preferredContactChannel
      : null;

  if (!preferredContactChannel) {
    return { channelLabel: null, callWindowLabel: null };
  }

  const channelLabel =
    preferredContactChannel === "ZALO_PDF_ONLY"
      ? "Chỉ gửi bảng tính & PDF qua Zalo — KHÔNG gọi điện"
      : preferredContactChannel === "EMAIL"
        ? "Phản hồi qua Email"
        : preferredContactChannel === "ZALO_OR_PHONE"
          ? "Phản hồi qua Zalo / SĐT"
          : "Đặt lịch gọi tư vấn 15 phút";

  const callWindowLabel =
    preferredContactChannel === "CALL_SCHEDULED" &&
    typeof data.preferredCallWindow === "string"
      ? data.preferredCallWindow
      : null;

  return { channelLabel, callWindowLabel };
}

export default async function AdminLeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const actor = await requireAdminPermission("leads:read");
  const canAnonymize = hasAdminPermission(actor.role, "leads:anonymize");
  const { id } = await params;

  let lead;
  try {
    lead = await getAdminLead(id);
  } catch (error) {
    if (isApiError(error) && error.status === 404) notFound();
    throw error;
  }

  const showMockData = isApiMockFallbackEnabled();
  const interestRecord = isPlainRecord(lead.interestData) ? lead.interestData : null;
  const interestKind =
    interestRecord && typeof interestRecord.kind === "string"
      ? interestRecord.kind
      : "";
  const interestTitle =
    INTEREST_SECTION_TITLES[interestKind] ?? "Kịch bản tài chính đính kèm";
  const contactBanner = interestRecord
    ? getPreferredContactBanner(interestRecord)
    : null;

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/admin/leads"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1F3A32] hover:text-[#162B25]"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Quay lại danh sách Leads
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{lead.fullName}</h1>
            <span
              className={`rounded-full px-2.5 py-0.5 text-xs font-semibold border ${
                lead.intent === "WATCHLIST"
                  ? "border-teal-200 bg-teal-50 text-teal-800"
                  : "border-slate-200 bg-slate-100 text-slate-700"
              }`}
            >
              {getLeadIntentLabel(lead.intent ?? "CONSULTATION")}
            </span>
            {showMockData && (
              <MockDataBadge className="border-amber-300 bg-amber-50 text-amber-800" />
            )}
          </div>
          <p className="text-xs font-mono text-slate-400">
            ID: {lead.id} · Nguồn: {lead.sourcePath || "Trực tiếp"}
          </p>
        </div>

        <LeadStatusSelect
          key={`${lead.id}-${lead.status}`}
          leadId={lead.id}
          initialStatus={lead.status}
          leadName={lead.fullName}
        />
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
            Số điện thoại
          </span>
          {lead.phone ? (
            <a
              href={lead.phone === "REDACTED" ? undefined : `tel:${lead.phone}`}
              className="mt-1 inline-flex items-center gap-2 text-sm font-mono font-semibold text-slate-800 hover:text-[#1F3A32]"
            >
              <Phone size={14} className="text-[#1F3A32]" aria-hidden="true" />
              {lead.phone}
            </a>
          ) : (
            <span className="mt-1 inline-block rounded bg-teal-50 px-2 py-0.5 text-xs font-medium text-teal-800 border border-teal-200">
              Không yêu cầu gọi điện (Nhận qua Email)
            </span>
          )}
        </div>
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
            Email
          </span>
          {lead.email ? (
            <a
              href={`mailto:${lead.email}`}
              className="mt-1 inline-flex items-center gap-2 text-sm text-slate-800 hover:text-[#1F3A32]"
            >
              <Mail size={14} className="text-slate-400" aria-hidden="true" />
              {lead.email}
            </a>
          ) : (
            <span className="mt-1 block text-sm text-slate-400 italic">
              Không cung cấp
            </span>
          )}
        </div>
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
            Dự án quan tâm
          </span>
          {lead.project ? (
            <Link
              href={`/projects/${lead.project.slug}`}
              target="_blank"
              className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-[#1F3A32] hover:underline"
            >
              <Building2 size={14} aria-hidden="true" />
              {lead.project.name}
            </Link>
          ) : (
            <span className="mt-1 block text-sm text-slate-500">
              Tư vấn danh mục chung
            </span>
          )}
        </div>
        {lead.watchlistTopics && lead.watchlistTopics.length > 0 && (
          <div className="md:col-span-3 pt-4 border-t border-slate-100">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-2">
              Chủ đề theo dõi (Watchlist)
            </span>
            <div className="flex flex-wrap gap-2">
              {lead.watchlistTopics.map((topic) => (
                <span
                  key={topic}
                  className="rounded-md border border-teal-200 bg-teal-50 px-2.5 py-1 text-xs font-semibold text-teal-800"
                >
                  {WATCHLIST_TOPIC_LABELS[topic]}
                </span>
              ))}
            </div>
          </div>
        )}
        {lead.message && (
          <div className="md:col-span-3 pt-4 border-t border-slate-100">
            <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block mb-1">
              Lời nhắn của khách hàng
            </span>
            <p className="text-sm text-slate-700 leading-relaxed whitespace-pre-line">
              {lead.message}
            </p>
          </div>
        )}
      </div>

      {interestRecord && (
        <LeadInterestDataSection
          data={interestRecord}
          title={interestTitle}
          contactChannelLabel={contactBanner?.channelLabel}
          callWindowLabel={contactBanner?.callWindowLabel}
        />
      )}

      <LeadDetailClient lead={lead} canAnonymize={canAnonymize} />
    </div>
  );
}
