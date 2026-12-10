import Link from "next/link";
import { format } from "date-fns";
import { History, Search } from "lucide-react";

import { PaginationBar } from "@/components/admin/PaginationBar";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { getAdminAuditLogs } from "@/features/audit/api.server";
import type { AuditLogItem } from "@/features/audit/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { getApiErrorMessage } from "@/lib/api/errors";

export const dynamic = "force-dynamic";

function buildHref(params: {
  action?: string;
  entityType?: string;
  page?: number;
}): string {
  const query = new URLSearchParams();
  if (params.action) query.set("action", params.action);
  if (params.entityType) query.set("entityType", params.entityType);
  if (params.page && params.page > 1) query.set("page", String(params.page));
  const qs = query.toString();
  return qs ? `/admin/audit?${qs}` : "/admin/audit";
}

export default async function AdminAuditPage({
  searchParams,
}: {
  searchParams?: Promise<{ action?: string; entityType?: string; page?: string }>;
}) {
  await requireAdminPermission("audit:read");

  const resolved = (await searchParams) ?? {};
  const actionFilter = resolved.action?.trim() || undefined;
  const entityTypeFilter = resolved.entityType?.trim() || undefined;
  const parsedPage = Number(resolved.page);
  const currentPage =
    Number.isInteger(parsedPage) && parsedPage > 0 ? parsedPage : 1;

  let logs: AuditLogItem[] = [];
  let total = 0;
  let totalPages = 1;
  let usingMock = false;
  let backendError: string | null = null;

  try {
    const result = await getAdminAuditLogs({
      page: currentPage,
      limit: 30,
      action: actionFilter,
      entityType: entityTypeFilter,
    });
    logs = result.response.data;
    total = result.response.meta.total;
    totalPages = result.response.meta.totalPages;
    usingMock = result.usingMock;
  } catch (error) {
    backendError = getApiErrorMessage(error);
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-800">
              Nhật ký Audit hệ thống
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 border border-indigo-100">
              <History size={14} aria-hidden="true" />
              {total} bản ghi
            </span>
            {usingMock && (
              <MockDataBadge className="border-amber-300 bg-amber-50 text-amber-800" />
            )}
          </div>
          <p className="text-slate-500 text-sm mt-1">
            Truy vết các thao tác quan trọng (dữ liệu nhạy cảm và PII đã được ẩn tự động).
          </p>
        </div>

        <form action="/admin/audit" method="GET" className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search
              size={15}
              aria-hidden="true"
              className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              name="action"
              aria-label="Lọc theo mã hành động"
              defaultValue={actionFilter ?? ""}
              placeholder="Lọc action (vd: PROJECT_PUBLISHED)"
              className="w-60 rounded-lg border border-slate-200 bg-white pl-9 pr-3 py-2 text-xs text-slate-700"
            />
          </div>
          <select
            name="entityType"
            aria-label="Lọc theo loại đối tượng"
            defaultValue={entityTypeFilter ?? ""}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700"
          >
            <option value="">Tất cả đối tượng</option>
            <option value="project">project</option>
            <option value="media">media</option>
            <option value="lead">lead</option>
            <option value="session">session</option>
            <option value="admin_user">admin_user</option>
          </select>
          <button
            type="submit"
            className="rounded-lg bg-slate-900 px-3.5 py-2 text-xs font-semibold text-white"
          >
            Lọc
          </button>
          {(actionFilter || entityTypeFilter) && (
            <Link
              href="/admin/audit"
              className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs text-slate-600"
            >
              Xóa lọc
            </Link>
          )}
        </form>
      </div>

      {backendError && (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
        >
          {backendError}
        </div>
      )}

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
        <table className="w-full min-w-[760px] text-left border-collapse text-xs">
          <thead className="bg-slate-50 border-b text-slate-500 uppercase tracking-wider">
            <tr>
              <th className="px-5 py-3.5 font-semibold">Thời gian</th>
              <th className="px-5 py-3.5 font-semibold">Actor</th>
              <th className="px-5 py-3.5 font-semibold">Action & Đối tượng</th>
              <th className="px-5 py-3.5 font-semibold">Trạng thái</th>
              <th className="px-5 py-3.5 font-semibold">Diff (Redacted)</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {logs.map((entry) => (
              <tr key={entry.id} className="align-top hover:bg-slate-50/50">
                <td className="px-5 py-3.5 font-mono text-slate-500 whitespace-nowrap">
                  {format(new Date(entry.createdAt), "dd/MM/yyyy HH:mm:ss")}
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-semibold text-slate-800">
                    {entry.actorName || entry.actorEmail || "System"}
                  </div>
                  {entry.actorRole && (
                    <span className="inline-block mt-0.5 rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-slate-600">
                      {entry.actorRole}
                    </span>
                  )}
                </td>
                <td className="px-5 py-3.5">
                  <div className="font-mono font-bold text-indigo-700">
                    {entry.action}
                  </div>
                  <div className="text-slate-500 font-mono mt-0.5">
                    {entry.entityType}
                    {entry.entityId ? ` · ${entry.entityId.slice(0, 8)}...` : ""}
                  </div>
                </td>
                <td className="px-5 py-3.5 whitespace-nowrap">
                  <span
                    className={`rounded-full px-2 py-0.5 text-[10px] font-bold ${
                      entry.success
                        ? "bg-emerald-50 text-emerald-700"
                        : "bg-red-50 text-red-700"
                    }`}
                  >
                    {entry.success ? "SUCCESS" : "FAILED"}
                  </span>
                  {entry.reason && (
                    <p className="mt-1 text-slate-500 max-w-xs">{entry.reason}</p>
                  )}
                </td>
                <td className="px-5 py-3.5 font-mono text-[11px] text-slate-600 max-w-sm">
                  {entry.afterState !== undefined && entry.afterState !== null && (
                    <pre className="whitespace-pre-wrap break-all bg-slate-50 p-2 rounded border border-slate-100">
                      {JSON.stringify(entry.afterState)}
                    </pre>
                  )}
                </td>
              </tr>
            ))}
            {!backendError && logs.length === 0 && (
              <tr>
                <td colSpan={5} className="px-6 py-16 text-center text-slate-400 italic">
                  Chưa có bản ghi audit nào.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <PaginationBar
        page={currentPage}
        totalPages={totalPages}
        total={total}
        itemLabel="bản ghi"
        hrefForPage={(page) =>
          buildHref({ action: actionFilter, entityType: entityTypeFilter, page })
        }
      />
    </div>
  );
}
