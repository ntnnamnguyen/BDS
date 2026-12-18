import { Users } from "lucide-react";

import {
  buildLeadsFilterHref,
  LeadsFilterTabs,
  LeadsSearchForm,
} from "@/app/(admin)/admin/leads/_components/LeadsFilterBar";
import { LeadTableRow } from "@/app/(admin)/admin/leads/_components/LeadTableRow";
import { AdminErrorAlert } from "@/components/admin/AdminErrorAlert";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { PaginationBar } from "@/components/admin/PaginationBar";
import { getAdminLeads } from "@/features/leads/api.server";
import {
  LEAD_INTENTS,
  leadFollowUpFilterSchema,
  leadIntentSchema,
  leadStatusSchema,
  type AdminLead,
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

export default async function AdminLeadsPage({
  searchParams,
}: AdminLeadsPageProps) {
  const resolvedParams = (await searchParams) ?? {};
  const parsedStatus = leadStatusSchema.safeParse(resolvedParams.status);
  const parsedIntent = leadIntentSchema.safeParse(resolvedParams.intent);
  const parsedFollowUp = leadFollowUpFilterSchema.safeParse(
    resolvedParams.followUp,
  );
  const activeProjectId = resolvedParams.projectId?.trim() || undefined;
  const searchQuery = resolvedParams.search?.trim() || undefined;
  const parsedPage = Number(resolvedParams.page);
  const currentPage =
    Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  const filters = {
    status: parsedStatus.success ? parsedStatus.data : undefined,
    intent: parsedIntent.success ? parsedIntent.data : undefined,
    followUp: parsedFollowUp.success ? parsedFollowUp.data : undefined,
    projectId: activeProjectId,
    search: searchQuery,
  };

  let leads: AdminLead[] = [];
  let totalLeads = 0;
  let totalPages = 1;
  let backendError: string | null = null;
  const showMockData = isApiMockFallbackEnabled();

  try {
    const response = await getAdminLeads({
      page: currentPage,
      limit: 50,
      ...filters,
    });
    leads = response.data;
    totalLeads = response.meta.total;
    totalPages = response.meta.totalPages;
  } catch (error) {
    backendError = getApiErrorMessage(error);
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Danh sách Khách hàng tiềm năng"
        description="Quản lý yêu cầu tư vấn, lịch hẹn follow-up và lịch sử chăm sóc khách hàng"
        usingMock={showMockData}
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDF3F0] px-3 py-1 text-xs font-bold text-[#1F3A32] border border-[#C5D8CF]">
            <Users size={14} aria-hidden="true" />
            {totalLeads} lead
          </span>
        }
        actions={<LeadsSearchForm filters={filters} />}
      />

      <LeadsFilterTabs filters={filters} intents={LEAD_INTENTS} />

      {backendError && (
        <AdminErrorAlert
          title="Không tải được dữ liệu từ backend."
          message={backendError}
        />
      )}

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
                Dự án &amp; Phụ trách
              </th>
              <th className="px-3 py-3.5 font-semibold uppercase tracking-wider">
                Thời gian &amp; Hẹn gọi lại
              </th>
              <th className="px-3 py-3.5 font-semibold text-right uppercase tracking-wider">
                Trạng thái &amp; Thao tác
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {leads.map((lead) => (
              <LeadTableRow key={lead.id} lead={lead} />
            ))}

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
        hrefForPage={(page) => buildLeadsFilterHref({ ...filters, page })}
      />
    </div>
  );
}
