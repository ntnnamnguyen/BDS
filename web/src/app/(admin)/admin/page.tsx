import Link from "next/link";
import { formatDistanceToNow } from "date-fns";
import { vi } from "date-fns/locale";
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  Building2,
  Clock,
  HardDrive,
  Image as ImageIcon,
  Users,
} from "lucide-react";

import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { getAdminDashboardSummary } from "@/features/dashboard/api.server";
import { getApiErrorMessage } from "@/lib/api/errors";

export const dynamic = "force-dynamic";

function formatStorageSize(bytes: number): string {
  if (bytes <= 0) return "0 MB";
  const mb = bytes / (1024 * 1024);
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

function formatRelativeTime(value: string): string {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Không xác định";
  return formatDistanceToNow(date, { addSuffix: true, locale: vi });
}

export default async function AdminDashboard() {
  let summary = null;
  let usingMock = false;
  let backendError: string | null = null;

  try {
    const result = await getAdminDashboardSummary();
    summary = result.summary;
    usingMock = result.usingMock;
  } catch (error) {
    backendError = getApiErrorMessage(error);
  }

  if (backendError || !summary) {
    return (
      <div className="space-y-6">
        <h1 className="text-2xl font-bold text-slate-800">Tổng quan</h1>
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
        >
          <p className="font-semibold">
            Không tải được số liệu vận hành từ backend.
          </p>
          <p className="mt-1 text-xs text-red-600">{backendError}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-8">
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-800">
            Tổng quan hệ thống
          </h1>
          {usingMock && (
            <MockDataBadge className="border-amber-300 bg-amber-50 text-amber-800" />
          )}
        </div>
        <p className="text-slate-500 text-sm mt-1">
          Số liệu thực tế về dự án, khách hàng tiềm năng và thư viện tài nguyên.
        </p>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <Link
          href="/admin/projects"
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-xl text-white bg-blue-600">
              <Building2 size={20} aria-hidden="true" />
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {summary.projects.published} đã xuất bản
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-800">
            {summary.projects.total}
          </div>
          <div className="text-slate-500 text-sm mt-1">
            Tổng Dự án ({summary.projects.draft} nháp · {summary.projects.archived} lưu trữ)
          </div>
        </Link>

        <Link
          href="/admin/leads?status=NEW"
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-xl text-white bg-emerald-600">
              <Users size={20} aria-hidden="true" />
            </div>
            <span className="text-xs font-semibold text-emerald-700">
              +{summary.leads.recent7Days} trong 7 ngày
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-800">
            {summary.leads.total}
          </div>
          <div className="text-slate-500 text-sm mt-1">
            Khách hàng ({summary.leads.newCount} mới · {summary.leads.watchlistCount} theo dõi Watchlist)
          </div>
        </Link>

        <Link
          href="/admin/media"
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all"
        >
          <div className="flex items-center justify-between mb-4">
            <div className="p-3 rounded-xl text-white bg-indigo-600">
              <ImageIcon size={20} aria-hidden="true" />
            </div>
            <span className="text-xs font-semibold text-slate-500">
              {summary.media.totalItems} tệp
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-800">
            {formatStorageSize(summary.media.totalBytes)}
          </div>
          <div className="text-slate-500 text-sm mt-1">
            Dung lượng Media đã lưu
          </div>
        </Link>

        <Link
          href="/admin/media"
          className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-indigo-300 hover:shadow-md transition-all"
        >
          <div className="flex items-center justify-between mb-4">
            <div
              className={`p-3 rounded-xl text-white ${
                summary.media.deleteFailedCount + summary.media.pendingReconciliations > 0
                  ? "bg-amber-600"
                  : "bg-slate-700"
              }`}
            >
              {summary.media.deleteFailedCount + summary.media.pendingReconciliations > 0 ? (
                <AlertTriangle size={20} aria-hidden="true" />
              ) : (
                <HardDrive size={20} aria-hidden="true" />
              )}
            </div>
            <span className="text-xs font-semibold text-slate-500">
              Đồng bộ storage
            </span>
          </div>
          <div className="text-2xl font-bold text-slate-800">
            {summary.media.deleteFailedCount + summary.media.pendingReconciliations}
          </div>
          <div className="text-slate-500 text-sm mt-1">
            Tác vụ media cần xử lý lại
          </div>
        </Link>
      </div>

      {/* Top dự án được theo dõi (Watchlist demand) */}
      <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
        <div className="p-5 border-b border-slate-100 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2">
            <Bell size={18} className="text-teal-700" aria-hidden="true" />
            <div>
              <h2 className="font-bold text-slate-800">
                Top dự án được theo dõi nhiều nhất (Watchlist demand)
              </h2>
              <p className="text-xs text-slate-500">
                Nhu cầu nhận cập nhật bảng giá, pháp lý và tiến độ của nhóm khách nghiên cứu sớm.
              </p>
            </div>
          </div>
          <Link
            href="/admin/leads?intent=WATCHLIST"
            className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800 shrink-0"
          >
            Xem danh sách Watchlist <ArrowRight size={14} aria-hidden="true" />
          </Link>
        </div>
        <div className="divide-y divide-slate-100">
          {summary.watchlistDemand.length === 0 ? (
            <p className="p-6 text-sm text-slate-400 italic">
              Chưa có lượt đăng ký theo dõi dự án nào.
            </p>
          ) : (
            summary.watchlistDemand.map((item) => (
              <Link
                key={item.projectId}
                href={`/admin/leads?intent=WATCHLIST&projectId=${item.projectId}`}
                className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
              >
                <div className="min-w-0">
                  <div className="text-sm font-semibold text-slate-800 truncate">
                    {item.projectName}
                  </div>
                  <div className="text-xs text-slate-500 font-mono">
                    /{item.projectSlug}
                  </div>
                </div>
                <span className="inline-flex items-center gap-1.5 rounded-full border border-teal-200 bg-teal-50 px-3 py-1 text-xs font-bold text-teal-800 shrink-0">
                  <Bell size={12} aria-hidden="true" />
                  {item.subscriberCount} lượt theo dõi
                </span>
              </Link>
            ))
          )}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Dự án cập nhật gần đây */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-slate-800">Dự án cập nhật gần đây</h2>
            <Link
              href="/admin/projects"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              Xem tất cả <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {summary.recentProjects.length === 0 ? (
              <p className="p-6 text-sm text-slate-400 italic">
                Chưa có dự án nào.
              </p>
            ) : (
              summary.recentProjects.map((project) => (
                <Link
                  key={project.id}
                  href={`/admin/projects/${project.id}/edit`}
                  className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-800 truncate">
                      {project.name}
                    </div>
                    <div className="text-xs text-slate-500 font-mono">
                      /{project.slug} · {project.publicationStatus}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-slate-400 shrink-0">
                    <Clock size={12} aria-hidden="true" />
                    {formatRelativeTime(project.updatedAt)}
                  </div>
                </Link>
              ))
            )}
          </div>
        </section>

        {/* Khách hàng mới nhất */}
        <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-slate-800">Khách hàng tiềm năng mới</h2>
            <Link
              href="/admin/leads"
              className="inline-flex items-center gap-1 text-xs font-semibold text-indigo-600 hover:text-indigo-800"
            >
              Quản lý Leads <ArrowRight size={14} aria-hidden="true" />
            </Link>
          </div>
          <div className="divide-y divide-slate-100">
            {summary.recentLeads.length === 0 ? (
              <p className="p-6 text-sm text-slate-400 italic">
                Chưa có khách hàng nào.
              </p>
            ) : (
              summary.recentLeads.map((lead) => (
                <Link
                  key={lead.id}
                  href="/admin/leads"
                  className="p-4 flex items-center justify-between gap-4 hover:bg-slate-50 transition-colors"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-semibold text-slate-800 truncate">
                      {lead.fullName}
                    </div>
                    <div className="text-xs text-slate-500 truncate">
                      {lead.project?.name || "Tư vấn danh mục chung"} ·{" "}
                      {lead.status}
                    </div>
                  </div>
                  <div className="flex items-center gap-1 text-xs text-slate-400 shrink-0">
                    <Clock size={12} aria-hidden="true" />
                    {formatRelativeTime(lead.createdAt)}
                  </div>
                </Link>
              ))
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
