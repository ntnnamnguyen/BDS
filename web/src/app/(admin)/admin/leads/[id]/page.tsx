import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Building2, Mail, Phone } from "lucide-react";

import { formatVND } from "@/features/investment/calculator";
import { LeadDetailClient } from "@/app/(admin)/admin/leads/[id]/_components/LeadDetailClient";
import { LeadStatusSelect } from "@/app/(admin)/admin/leads/_components/LeadStatusSelect";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { getAdminLead } from "@/features/leads/api.server";
import {
  getLeadIntentLabel,
  WATCHLIST_TOPIC_LABELS,
} from "@/features/leads/schemas";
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

      {/* Thẻ thông tin liên hệ */}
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

      {lead.interestData &&
        typeof lead.interestData === "object" &&
        !Array.isArray(lead.interestData) && (
          <section className="bg-white rounded-2xl border border-[#C5D8CF] p-6 shadow-xs space-y-4">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#1F3A32]">
              {lead.interestData.kind === "project_watchlist"
                ? "Thông tin đăng ký theo dõi (Watchlist)"
                : lead.interestData.kind === "project_comparison_scenario"
                  ? "Kịch bản so sánh dự án đính kèm"
                  : lead.interestData.kind === "consultation_request"
                    ? "Yêu cầu trao đổi & Kênh liên hệ"
                    : "Kịch bản tài chính đính kèm"}
            </h2>
            {typeof lead.interestData.preferredContactChannel === "string" && (
              <div className="rounded-xl border border-[#C5D8CF] bg-[#EDF3F0] px-4 py-2.5 text-xs font-semibold text-[#1F3A32] flex flex-wrap items-center justify-between gap-2">
                <span>
                  Kênh liên hệ ưu tiên:{" "}
                  {lead.interestData.preferredContactChannel === "ZALO_PDF_ONLY"
                    ? "Chỉ gửi VAT & PDF qua Zalo — KHÔNG gọi điện"
                    : "Đặt lịch gọi tư vấn 15 phút"}
                </span>
                {lead.interestData.preferredContactChannel === "CALL_SCHEDULED" &&
                  typeof lead.interestData.preferredCallWindow === "string" && (
                    <span className="font-mono">
                      Khung giờ: {lead.interestData.preferredCallWindow}
                    </span>
                  )}
              </div>
            )}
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
                  <dd className="font-semibold text-[#1F3A32] mt-0.5">
                    {String(lead.interestData.roe ?? "—")}% / năm (
                    {String(lead.interestData.forecastYears ?? "—")} năm)
                  </dd>
                </div>
              </dl>
            ) : lead.interestData.kind === "project_unit_financial_scenario" ? (
              <dl className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-4 text-sm">
                <div>
                  <dt className="text-[11px] text-slate-400 uppercase">Khu / Tòa / Mã căn</dt>
                  <dd className="font-semibold text-slate-800 mt-0.5">
                    {[
                      lead.interestData.zoneName,
                      lead.interestData.towerName,
                      lead.interestData.unitCode || lead.interestData.unitTitle,
                    ]
                      .filter(Boolean)
                      .join(" · ") || "Giả định chung"}
                    {lead.interestData.areaNet
                      ? ` (${String(lead.interestData.areaNet)})`
                      : ""}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400 uppercase">Phương án chọn</dt>
                  <dd className="font-semibold text-[#1F3A32] mt-0.5">
                    {String(lead.interestData.selectedPaymentOption ?? "—")}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400 uppercase">Giá ước tính</dt>
                  <dd className="font-semibold text-slate-800 mt-0.5">
                    {typeof lead.interestData.estimatedPrice === "number"
                      ? formatVND(lead.interestData.estimatedPrice)
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400 uppercase">Vốn tự có (HTLS)</dt>
                  <dd className="font-semibold text-slate-800 mt-0.5">
                    {typeof lead.interestData.equity === "number"
                      ? formatVND(lead.interestData.equity)
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400 uppercase">Trả sau HTLS ({String(lead.interestData.floatingInterestRate ?? "—")}%)</dt>
                  <dd className="font-semibold text-slate-800 mt-0.5">
                    {typeof lead.interestData.postGraceMonthlyPayment === "number"
                      ? `${formatVND(lead.interestData.postGraceMonthlyPayment)}/tháng`
                      : "—"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400 uppercase">Stress-test (+2%)</dt>
                  <dd className="font-semibold text-rose-700 mt-0.5">
                    {typeof lead.interestData.stressMonthlyPaymentPlus2 === "number"
                      ? `${formatVND(lead.interestData.stressMonthlyPaymentPlus2)}/tháng`
                      : "—"}
                  </dd>
                </div>
              </dl>
            ) : lead.interestData.kind === "project_comparison_scenario" ? (
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                <div className="sm:col-span-2">
                  <dt className="text-[11px] text-slate-400 uppercase">
                    Các dự án đặt lên bàn cân ({String(lead.interestData.projectCount ?? "—")})
                  </dt>
                  <dd className="font-semibold text-slate-800 mt-0.5">
                    {String(lead.interestData.comparedProjects ?? lead.interestData.comparedSlugs ?? "—")}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400 uppercase">
                    Đơn giá tham chiếu TB nhóm
                  </dt>
                  <dd className="font-semibold text-[#1F3A32] mt-0.5">
                    {typeof lead.interestData.averagePricePerSqm === "number"
                      ? `${formatVND(lead.interestData.averagePricePerSqm)}/m²`
                      : "Chưa đủ dữ liệu"}
                  </dd>
                </div>
              </dl>
            ) : lead.interestData.kind === "project_watchlist" ? (
              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-sm">
                <div>
                  <dt className="text-[11px] text-slate-400 uppercase">
                    Phạm vi theo dõi
                  </dt>
                  <dd className="font-semibold text-slate-800 mt-0.5">
                    {lead.interestData.towerName
                      ? `Tòa ${String(lead.interestData.towerName)}`
                      : "Toàn bộ dự án"}
                  </dd>
                </div>
                <div>
                  <dt className="text-[11px] text-slate-400 uppercase">
                    Tùy chọn liên hệ
                  </dt>
                  <dd className="font-semibold text-teal-800 mt-0.5">
                    {lead.interestData.noSalesCallPreferred
                      ? "Chỉ nhận thông báo cập nhật — không gọi điện sales"
                      : "Nhận thông báo cập nhật"}
                  </dd>
                </div>
              </dl>
            ) : lead.interestData.kind === "consultation_request" ? (
              <dl className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-sm">
                {typeof lead.interestData.topic === "string" && (
                  <div>
                    <dt className="text-[11px] text-slate-400 uppercase">Chủ đề quan tâm</dt>
                    <dd className="font-semibold text-slate-800 mt-0.5">
                      {lead.interestData.topic}
                    </dd>
                  </div>
                )}
                {typeof lead.interestData.projectName === "string" && (
                  <div>
                    <dt className="text-[11px] text-slate-400 uppercase">Dự án nhắc tới</dt>
                    <dd className="font-semibold text-slate-800 mt-0.5">
                      {lead.interestData.projectName}
                    </dd>
                  </div>
                )}
                <div>
                  <dt className="text-[11px] text-slate-400 uppercase">Phương thức liên hệ</dt>
                  <dd className="font-semibold text-[#1F3A32] mt-0.5">
                    {lead.interestData.preferredContactChannel === "ZALO_PDF_ONLY"
                      ? "Zalo PDF Only (Không gọi)"
                      : lead.interestData.preferredCallWindow
                        ? `Gọi ${String(lead.interestData.preferredCallWindow)}`
                        : "Gọi theo lịch hẹn"}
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
