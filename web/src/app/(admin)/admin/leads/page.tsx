import Link from "next/link";
import { format, formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import {
  Bell,
  Building2,
  CalendarClock,
  ExternalLink,
  History,
  Mail,
  MessageSquare,
  Phone,
  Search,
  Users,
} from "lucide-react";

import { LeadStatusSelect } from "@/app/(admin)/admin/leads/_components/LeadStatusSelect";
import { PaginationBar } from "@/components/admin/PaginationBar";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { getAdminLeads } from "@/features/leads/api.server";
import {
  getLeadIntentLabel,
  getLeadStatusLabel,
  LEAD_FOLLOW_UP_FILTERS,
  LEAD_INTENTS,
  LEAD_PRIORITY_LABELS,
  LEAD_STATUSES,
  leadFollowUpFilterSchema,
  leadIntentSchema,
  leadStatusSchema,
  WATCHLIST_TOPIC_LABELS,
  type AdminLead,
  type LeadFollowUpFilter,
  type LeadIntent,
  type LeadStatus,
} from "@/features/leads/schemas";
import { getApiErrorMessage } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";

export const dynamic = "force-dynamic";

interface AdminLeadsPageProps {
  searchParams?: Promise<{
    status?: string;
    intent?: string;
    followUp?: string;
    projectId?: string;
    search?: string;
    page?: string;
  }>;
}

const FOLLOW_UP_LABELS: Record<LeadFollowUpFilter, string> = {
  overdue: "Quá hạn hẹn",
  today: "Hẹn hôm nay",
  upcoming: "Sắp tới",
};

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
  intent?: LeadIntent;
  followUp?: LeadFollowUpFilter;
  projectId?: string;
  search?: string;
  page?: number;
}): string {
  const query = new URLSearchParams();
  if (params.status) query.set("status", params.status);
  if (params.intent) query.set("intent", params.intent);
  if (params.followUp) query.set("followUp", params.followUp);
  if (params.projectId) query.set("projectId", params.projectId);
  if (params.search) query.set("search", params.search);
  if (params.page && params.page > 1) query.set("page", String(params.page));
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
  const parsedIntent = leadIntentSchema.safeParse(resolvedParams.intent);
  const activeIntent: LeadIntent | undefined = parsedIntent.success
    ? parsedIntent.data
    : undefined;
  const parsedFollowUp = leadFollowUpFilterSchema.safeParse(
    resolvedParams.followUp,
  );
  const activeFollowUp: LeadFollowUpFilter | undefined = parsedFollowUp.success
    ? parsedFollowUp.data
    : undefined;
  const activeProjectId = resolvedParams.projectId?.trim() || undefined;
  const searchQuery = resolvedParams.search?.trim() || undefined;
  const parsedPage = Number(resolvedParams.page);
  const currentPage =
    Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  let leads: AdminLead[] = [];
  let totalLeads = 0;
  let totalPages = 1;
  let backendError: string | null = null;
  const showMockData = isApiMockFallbackEnabled();

  try {
    const response = await getAdminLeads({
      page: currentPage,
      limit: 50,
      status: activeStatus,
      intent: activeIntent,
      followUp: activeFollowUp,
      projectId: activeProjectId,
      search: searchQuery,
    });
    leads = response.data;
    totalLeads = response.meta.total;
    totalPages = response.meta.totalPages;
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
              <Users size={14} aria-hidden="true" />
              {totalLeads} lead
            </span>
            {showMockData && (
              <MockDataBadge className="border-amber-300 bg-amber-50 text-amber-800" />
            )}
          </div>
          <p className="text-slate-500 text-sm mt-1">
            Quản lý yêu cầu tư vấn, lịch hẹn follow-up và lịch sử chăm sóc khách hàng
          </p>
        </div>

        {/* Search box */}
        <form action="/admin/leads" method="GET" className="flex flex-wrap items-center gap-2">
          {activeStatus && (
            <input type="hidden" name="status" value={activeStatus} />
          )}
          {activeIntent && (
            <input type="hidden" name="intent" value={activeIntent} />
          )}
          {activeFollowUp && (
            <input type="hidden" name="followUp" value={activeFollowUp} />
          )}
          {activeProjectId && (
            <input type="hidden" name="projectId" value={activeProjectId} />
          )}
          <div className="relative">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              name="search"
              aria-label="Tìm khách hàng theo tên, số điện thoại hoặc email"
              defaultValue={searchQuery ?? ""}
              placeholder="Tìm tên, SĐT, email..."
              className="w-64 max-w-full rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-sm text-slate-700 placeholder:text-slate-400 focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20"
            />
          </div>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-4 py-2 text-sm font-medium text-white hover:bg-slate-800 transition-colors"
          >
            Lọc
          </button>
          {(activeStatus || activeIntent || activeFollowUp || activeProjectId || searchQuery) && (
            <Link
              href="/admin/leads"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 hover:bg-slate-50 transition-colors"
            >
              Xóa bộ lọc
            </Link>
          )}
        </form>
      </div>

      {/* Filter Tabs theo trạng thái, phân loại intent & lịch hẹn */}
      <div className="space-y-2">
        <div className="flex flex-wrap items-center gap-2">
          <Link
            href={buildFilterHref({
              intent: activeIntent,
              followUp: activeFollowUp,
              projectId: activeProjectId,
              search: searchQuery,
            })}
            className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all border ${
              !activeStatus
                ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            Tất cả trạng thái
          </Link>
          {LEAD_STATUSES.map((status) => {
            const isActive = activeStatus === status;
            return (
              <Link
                key={status}
                href={buildFilterHref({
                  status,
                  intent: activeIntent,
                  followUp: activeFollowUp,
                  projectId: activeProjectId,
                  search: searchQuery,
                })}
                className={`rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-all border ${
                  isActive
                    ? "bg-indigo-600 text-white border-indigo-600 shadow-xs"
                    : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
                }`}
              >
                {getLeadStatusLabel(status)}
              </Link>
            );
          })}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
            <Bell size={14} aria-hidden="true" />
            Phân loại:
          </span>
          <Link
            href={buildFilterHref({
              status: activeStatus,
              followUp: activeFollowUp,
              projectId: activeProjectId,
              search: searchQuery,
            })}
            className={`rounded-md px-2.5 py-1 text-xs font-medium border ${
              !activeIntent
                ? "bg-slate-800 text-white border-slate-800"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            Tất cả
          </Link>
          {LEAD_INTENTS.map((intent) => (
            <Link
              key={intent}
              href={buildFilterHref({
                status: activeStatus,
                intent,
                followUp: activeFollowUp,
                projectId: activeProjectId,
                search: searchQuery,
              })}
              className={`rounded-md px-2.5 py-1 text-xs font-medium border ${
                activeIntent === intent
                  ? intent === "WATCHLIST"
                    ? "bg-teal-700 text-white border-teal-700"
                    : "bg-indigo-700 text-white border-indigo-700"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {getLeadIntentLabel(intent)}
            </Link>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
            <CalendarClock size={14} aria-hidden="true" />
            Lịch hẹn:
          </span>
          <Link
            href={buildFilterHref({
              status: activeStatus,
              intent: activeIntent,
              projectId: activeProjectId,
              search: searchQuery,
            })}
            className={`rounded-md px-2.5 py-1 text-xs font-medium border ${
              !activeFollowUp
                ? "bg-slate-800 text-white border-slate-800"
                : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
            }`}
          >
            Tất cả
          </Link>
          {LEAD_FOLLOW_UP_FILTERS.map((filter) => (
            <Link
              key={filter}
              href={buildFilterHref({
                status: activeStatus,
                intent: activeIntent,
                followUp: filter,
                projectId: activeProjectId,
                search: searchQuery,
              })}
              className={`rounded-md px-2.5 py-1 text-xs font-medium border ${
                activeFollowUp === filter
                  ? "bg-amber-600 text-white border-amber-600"
                  : "bg-white text-slate-600 border-slate-200 hover:bg-slate-50"
              }`}
            >
              {FOLLOW_UP_LABELS[filter]}
            </Link>
          ))}
        </div>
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
      <div className="bg-white rounded-xl shadow-xs border border-slate-200 overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead className="bg-slate-50 border-b text-slate-500 text-xs font-sans">
            <tr>
              <th className="px-3 py-3.5 font-semibold uppercase tracking-wider">
                Người gửi
              </th>
              <th className="px-3 py-3.5 font-semibold uppercase tracking-wider">
                Liên hệ
              </th>
              <th className="px-3 py-3.5 font-semibold uppercase tracking-wider">
                Dự án & Phụ trách
              </th>
              <th className="px-3 py-3.5 font-semibold uppercase tracking-wider">
                Thời gian & Hẹn gọi lại
              </th>
              <th className="px-3 py-3.5 font-semibold text-right uppercase tracking-wider">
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
                  <td className="px-3 py-3.5 max-w-[250px]">
                    <div className="flex items-center gap-2">
                      <Link
                        href={`/admin/leads/${lead.id}`}
                        className="font-semibold text-slate-800 hover:text-indigo-600 hover:underline"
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
                          aria-hidden="true"
                          className="text-slate-400 shrink-0 mt-0.5"
                        />
                        <p className="line-clamp-2 leading-relaxed">
                          {lead.message}
                        </p>
                      </div>
                    )}
                    <div className="mt-2 flex flex-wrap items-center gap-2">
                      <Link
                        href={`/admin/leads/${lead.id}`}
                        className="inline-flex items-center gap-1 text-[11px] font-semibold text-indigo-600 hover:text-indigo-800"
                      >
                        <History size={12} aria-hidden="true" />
                        Chi tiết & Ghi chú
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
                      {lead.interestData &&
                        typeof lead.interestData === "object" &&
                        !Array.isArray(lead.interestData) &&
                        lead.intent !== "WATCHLIST" && (
                          <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700 border border-indigo-100">
                            Có kịch bản đính kèm
                          </span>
                        )}
                    </div>
                  </td>

                  {/* Số điện thoại */}
                  <td className="px-3 py-3.5 whitespace-nowrap">
                    {lead.phone ? (
                      <a
                        href={lead.phone === "REDACTED" ? undefined : `tel:${lead.phone}`}
                        className="inline-flex items-center gap-2 rounded-lg bg-slate-100 px-3 py-1.5 text-sm font-mono font-semibold text-slate-700 hover:bg-indigo-50 hover:text-indigo-700 transition-colors"
                      >
                        <Phone size={14} className="text-indigo-500" aria-hidden="true" />
                        {lead.phone}
                      </a>
                    ) : (
                      <span className="inline-flex items-center rounded-lg bg-teal-50 px-2.5 py-1 text-xs font-medium text-teal-800 border border-teal-200">
                        Chỉ nhận qua Email
                      </span>
                    )}
                  </td>

                  {/* Dự án & Phụ trách */}
                  <td className="px-3 py-3.5 max-w-[200px]">
                    {lead.project ? (
                      <div className="space-y-1">
                        <Link
                          href={`/projects/${lead.project.slug}`}
                          target="_blank"
                          className="inline-flex items-center gap-1.5 font-medium text-sm text-indigo-600 hover:text-indigo-800 hover:underline"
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

                  {/* Thời gian tạo & follow-up */}
                  <td className="px-3 py-3.5">
                    <div className="text-sm font-medium text-slate-700">
                      {createdTime.relative}
                    </div>
                    {createdTime.exact && (
                      <div className="text-xs text-slate-400 font-mono mt-0.5">
                        {createdTime.exact}
                      </div>
                    )}
                    {lead.followUpAt && (
                      <div className="mt-1.5 inline-flex items-center gap-1 rounded bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        <CalendarClock size={11} aria-hidden="true" />
                        Hẹn: {format(new Date(lead.followUpAt), "dd/MM HH:mm")}
                      </div>
                    )}
                  </td>

                  {/* Trạng thái & Thao tác nhanh */}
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

      <PaginationBar
        page={currentPage}
        totalPages={totalPages}
        total={totalLeads}
        itemLabel="khách hàng"
        hrefForPage={(page) =>
          buildFilterHref({
            status: activeStatus,
            intent: activeIntent,
            followUp: activeFollowUp,
            projectId: activeProjectId,
            search: searchQuery,
            page,
          })
        }
      />
    </div>
  );
}
