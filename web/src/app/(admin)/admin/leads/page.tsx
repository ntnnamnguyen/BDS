import Link from "next/link";
import { format, formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import {
  Building2,
  ExternalLink,
  Mail,
  MessageSquare,
  Phone,
  Search,
  Users,
} from "lucide-react";

import { LeadStatusSelect } from "@/app/(admin)/admin/leads/_components/LeadStatusSelect";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { getAdminLeads } from "@/features/leads/api.server";
import {
  getLeadStatusLabel,
  LEAD_STATUSES,
  leadStatusSchema,
  type AdminLead,
  type LeadStatus,
} from "@/features/leads/schemas";
import { getApiErrorMessage } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";

export const dynamic = "force-dynamic";

interface AdminLeadsPageProps {
  searchParams?: Promise<{
    status?: string;
    search?: string;
    page?: string;
  }>;
}

function formatCreatedAt(value: string): {
  relative: string;
  exact: string;
} {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) {
    return { relative: "Không xác định", exact: "" };
  }

  return {
    relative: formatDistanceToNow(date, { addSuffix: true, locale: vi }),
    exact: format(date, "dd/MM/yyyy HH:mm"),
  };
}

function buildFilterHref(params: {
  status?: LeadStatus;
  search?: string;
}): string {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.search) query.set("search", params.search);
  const qs = query.toString();
  return qs ? `/admin/leads?${qs}` : "/admin/leads";
}

export default async function AdminLeadsPage({
  searchParams,
}: AdminLeadsPageProps) {
  const resolvedParams = (await searchParams) ?? {};
  const parsedStatus = leadStatusSchema.safeParse(resolvedParams.status);
  const activeStatus: LeadStatus | undefined = parsedStatus.success
    ? parsedStatus.data
    : undefined;
  const searchQuery = resolvedParams.search?.trim() || undefined;
  const parsedPage = Number(resolvedParams.page);
  const currentPage =
    Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  let leads: AdminLead[] = [];
  let totalLeads = 0;
  let backendError: string | null = null;
  const showMockData = isApiMockFallbackEnabled();

  try {
    const response = await getAdminLeads({
      page: currentPage,
      limit: 50,
      status: activeStatus,
      search: searchQuery,
    });
    leads = response.data;
    totalLeads = response.meta.total;
  } catch (error) {
    backendError = getApiErrorMessage(error);
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-wrap justify-between items-start gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-800">
              Danh sách Khách hàng tiềm năng
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 border border-indigo-100">
              <Users size={14} />
              {totalLeads} lead
            </span>
            {showMockData && (
              <MockDataBadge className="border-amber-300 bg-amber-50 text-amber-800" />
            )}
          </div>
          <p className="text-slate-500 text-sm mt-1">
            Quản lý yêu cầu tư vấn riêng tư và cập nhật tiến độ chăm sóc khách hàng
          </p>
        </div>

        {/* Search box */}
        <form action="/admin/leads" method="GET" className="flex items-center gap-2">
          {activeStatus && (
            <input type="hidden" name="status" value={activeStatus} />
          )}
          <div className="relative">
            <Search
              size={16}
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              name="search"
              defaultValue={searchQuery ?? ""}
              placeholder="Tìm tên, SĐT, email..."
              className="w-64 rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
          >
            Lọc
          </button>
          {(activeStatus || searchQuery) && (
            <Link
              href="/admin/leads"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Xóa bộ lọc
            </Link>
          )}
        </form>
      </div>

      {/* Filter Tabs theo trạng thái */}
      <div className="flex flex-wrap items-center gap-2">
        <Link
          href={buildFilterHref({ search: searchQuery })}
          className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all border ${
            !activeStatus
              ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
              : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
          }`}
        >
          Tất cả
        </Link>
        {LEAD_STATUSES.map((status) => {
          const isActive = activeStatus === status;
          return (
            <Link
              key={status}
              href={buildFilterHref({ status, search: searchQuery })}
              className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all border ${
                isActive
                  ? "bg-indigo-600 text-white border-indigo-600 shadow-sm"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {getLeadStatusLabel(status)}
            </Link>
          );
        })}
      </div>

      {backendError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
        >
          <p className="font-semibold">Không tải được dữ liệu từ backend.</p>
          <p className="mt-1 text-xs text-red-600">{backendError}</p>
        </div>
      )}

      {/* Bảng danh sách Lead */}
      <div className="bg-white rounded-xl shadow-sm border overflow-hidden">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 border-b text-slate-500 text-xs font-sans">
            <tr>
              <th className="px-6 py-4 font-semibold uppercase tracking-wider">
                Người gửi
              </th>
              <th className="px-6 py-4 font-semibold uppercase tracking-wider">
                Số điện thoại
              </th>
              <th className="px-6 py-4 font-semibold uppercase tracking-wider">
                Dự án quan tâm
              </th>
              <th className="px-6 py-4 font-semibold uppercase tracking-wider">
                Thời gian tạo
              </th>
              <th className="px-6 py-4 font-semibold text-right uppercase tracking-wider">
                Trạng thái & Thao tác
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {leads.map((lead) => {
              const createdTime = formatCreatedAt(lead.createdAt);

              return (
                <tr
                  key={lead.id}
                  className="hover:bg-slate-50/60 transition-colors align-top"
                >
                  {/* Người gửi */}
                  <td className="px-6 py-4 max-w-sm">
                    <div className="font-semibold text-slate-800">
                      {lead.fullName}
                    </div>
                    {lead.email && (
                      <div className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                        <Mail size={12} className="text-slate-400 shrink-0" />
                        <a
                          href={`mailto:${lead.email}`}
                          className="hover:text-indigo-600 hover:underline truncate"
                        >
                          {lead.email}
                        </a>
                      </div>
                    )}
                    {lead.message && (
                      <div className="mt-2 flex items-start gap-1.5 rounded-lg bg-slate-50 p-2.5 text-xs text-slate-600 border border-slate-100">
                        <MessageSquare
                          size={13}
                          className="text-slate-400 shrink-0 mt-0.5"
                        />
                        <p className="line-clamp-2 leading-relaxed">
                          {lead.message}
                        </p>
                      </div>
                    )}
                    <div className="mt-1.5 text-[10px] text-slate-400 font-mono uppercase tracking-tighter">
                      ID: {lead.id.slice(0, 8)}...
                    </div>
                  </td>

                  {/* Số điện thoại */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <a
                      href={`tel:${lead.phone}`}
                      className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-mono font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                    >
                      <Phone size={14} className="text-indigo-500" />
                      {lead.phone}
                    </a>
                  </td>

                  {/* Dự án quan tâm */}
                  <td className="px-6 py-4">
                    {lead.project ? (
                      <div className="space-y-1">
                        <Link
                          href={`/projects/${lead.project.slug}`}
                          target="_blank"
                          className="inline-flex items-center gap-1.5 font-medium text-sm text-indigo-600 hover:text-indigo-800 hover:underline"
                        >
                          <Building2 size={15} className="shrink-0" />
                          <span>{lead.project.name}</span>
                          <ExternalLink size={12} className="opacity-60" />
                        </Link>
                        {lead.sourcePath && (
                          <div className="text-xs text-slate-400 font-mono">
                            Nguồn: {lead.sourcePath}
                          </div>
                        )}
                      </div>
                    ) : (
                      <div className="space-y-1">
                        <span className="inline-flex items-center gap-1.5 text-sm text-slate-500 italic">
                          Tư vấn danh mục chung
                        </span>
                        {lead.sourcePath && (
                          <div className="text-xs text-slate-400 font-mono">
                            Nguồn: {lead.sourcePath}
                          </div>
                        )}
                      </div>
                    )}
                  </td>

                  {/* Thời gian tạo */}
                  <td className="px-6 py-4 whitespace-nowrap">
                    <div className="text-sm font-medium text-slate-700">
                      {createdTime.relative}
                    </div>
                    {createdTime.exact && (
                      <div className="text-xs text-slate-400 font-mono mt-0.5">
                        {createdTime.exact}
                      </div>
                    )}
                  </td>

                  {/* Trạng thái & Thao tác nhanh */}
                  <td className="px-6 py-4 text-right whitespace-nowrap">
                    <LeadStatusSelect
                      key={`${lead.id}-${lead.status}`}
                      leadId={lead.id}
                      initialStatus={lead.status}
                      leadName={lead.fullName}
                    />
                  </td>
                </tr>
              );
            })}

            {!backendError && leads.length === 0 && (
              <tr>
                <td
                  colSpan={5}
                  className="px-6 py-20 text-center text-slate-400 italic"
                >
                  Chưa có khách hàng tiềm năng nào phù hợp với bộ lọc hiện tại.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

