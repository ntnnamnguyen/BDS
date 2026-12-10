import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, Mail, Phone } from "lucide-react";

import { formatVND } from "@/features/investment/calculator";
import { LeadDetailClient } from "@/app/(admin)/admin/leads/[id]/_components/LeadDetailClient";
import { LeadStatusSelect } from "@/app/(admin)/admin/leads/_components/LeadStatusSelect";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { getAdminLead } from "@/features/leads/api.server";
import { isApiError } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";

export const dynamic = "force-dynamic";

export default async function AdminLeadDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;

  let lead;
  try {
    lead = await getAdminLead(id);
  } catch (error) {
    if (isApiError(error) && error.status === 404) notFound();
    throw error;
  }

  const showMockData = isApiMockFallbackEnabled();

  return (
    <div className="max-w-6xl mx-auto space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="space-y-1">
          <Link
            href="/admin/leads"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
          >
            <ArrowLeft size={14} aria-hidden="true" />
            Quay lại danh sách Leads
          </Link>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-900">{lead.fullName}</h1>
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

      {/* Thẻ thông tin liên hệ */}
      <div className="bg-white rounded-2xl border border-slate-200 p-6 shadow-xs grid grid-cols-1 md:grid-cols-3 gap-6">
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
            Số điện thoại
          </span>
          <a
            href={lead.phone === "REDACTED" ? undefined : `tel:${lead.phone}`}
            className="mt-1 inline-flex items-center gap-2 text-sm font-mono font-semibold text-slate-800 hover:text-indigo-600"
          >
            <Phone size={14} className="text-indigo-500" aria-hidden="true" />
            {lead.phone}
          </a>
        </div>
        <div>
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 block">
            Email
          </span>
          {lead.email ? (
            <a
              href={`mailto:${lead.email}`}
              className="mt-1 inline-flex items-center gap-2 text-sm text-slate-800 hover:text-indigo-600"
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
              className="mt-1 inline-flex items-center gap-1.5 text-sm font-medium text-indigo-600 hover:underline"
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

      {lead.interestData &&
        typeof lead.interestData === "object" &&
        !Array.isArray(lead.interestData) && (
          <section className="bg-white rounded-2xl border border-indigo-100 p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-indigo-700">
              Kịch bản tài chính đính kèm
            </h2>
            {lead.interestData.kind === "investment_cashflow_scenario" ? (
              <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 text-sm">
                <div>
                  <dt className="text-[11px] text-slate-400 uppercase">Giá tài sản</dt>
                  <dd className="font-semibold text-slate-800 mt-0.5">
                    {typeof lead.interestData.price === "number"
                      ? formatVND(lead.interestData.price)
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400 uppercase">Vốn tự có</dt>
                  <dd className="font-semibold text-slate-800 mt-0.5">
                    {typeof lead.interestData.equity === "number"
                      ? formatVND(lead.interestData.equity)
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400 uppercase">Vay & Lãi suất</dt>
                  <dd className="font-semibold text-slate-800 mt-0.5">
                    {String(lead.interestData.loanPcnt ?? "—")}% ·{" "}
                    {String(lead.interestData.interest ?? "—")}% /{" "}
                    {String(lead.interestData.loanTerm ?? "—")} năm
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400 uppercase">Dòng tiền/tháng</dt>
                  <dd className="font-semibold text-slate-800 mt-0.5">
                    {typeof lead.interestData.netCashflow === "number"
                      ? formatVND(lead.interestData.netCashflow)
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400 uppercase">ROE kỳ vọng</dt>
                  <dd className="font-semibold text-indigo-700 mt-0.5">
                    {String(lead.interestData.roe ?? "—")}% / năm (
                    {String(lead.interestData.forecastYears ?? "—")} năm)
                  </dd>
                </div>
              </dl>
            ) : (
              <pre className="rounded-lg bg-slate-50 p-3 text-xs font-mono text-slate-700 overflow-x-auto">
                {JSON.stringify(lead.interestData, null, 2)}
              </pre>
            )}
          </section>
        )}

      <LeadDetailClient lead={lead} />
    </div>
  );
}
