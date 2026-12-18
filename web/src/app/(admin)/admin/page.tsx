import React from "react";
import Link from "next/link";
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

import { AdminErrorAlert } from "@/components/admin/AdminErrorAlert";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { getAdminDashboardSummary } from "@/features/dashboard/api.server";
import { getApiErrorMessage } from "@/lib/api/errors";
import { formatRelativeTimeVi } from "@/lib/format";

export const dynamic = "force-dynamic";

function formatStorageSize(bytes: number): string {
  if (bytes <= 0) return "0 MB";
  const mb = bytes / (1024 * 1024);
  if (mb < 1024) return `${mb.toFixed(1)} MB`;
  return `${(mb / 1024).toFixed(2)} GB`;
}

function DashboardKpiCard({
  href,
  icon,
  iconBgClass,
  metaText,
  metaClassName = "text-slate-500",
  value,
  subtitle,
}: {
  href: string;
  icon: React.ReactNode;
  iconBgClass: string;
  metaText: string;
  metaClassName?: string;
  value: string | number;
  subtitle: string;
}) {
  return (
    <Link
      href={href}
      className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs hover:border-[#8DB3A4] hover:shadow-md transition-all"
    >
      <div className="flex items-center justify-between mb-4">
        <div className={`p-3 rounded-xl text-white ${iconBgClass}`}>{icon}</div>
        <span className={`text-xs font-semibold ${metaClassName}`}>
          {metaText}
        </span>
      </div>
      <div className="text-2xl font-bold text-slate-800">{value}</div>
      <div className="text-slate-500 text-sm mt-1">{subtitle}</div>
    </Link>
  );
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
        <AdminPageHeader title="Tổng quan" />
        <AdminErrorAlert
          title="Không tải được số liệu vận hành từ backend."
          message={backendError ?? "Dữ liệu tổng quan hiện không khả dụng."}
        />
      </div>
    );
  }

  const pendingMediaTasks =
    summary.media.deleteFailedCount + summary.media.pendingReconciliations;

  return (
    <div className="space-y-8">
      <AdminPageHeader
        title="Tổng quan hệ thống"
        description="Số liệu thực tế về dự án, khách hàng tiềm năng và thư viện tài nguyên."
        usingMock={usingMock}
      />

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
        <DashboardKpiCard
          href="/admin/projects"
          icon={<Building2 size={20} aria-hidden="true" />}
          iconBgClass="bg-blue-600"
          metaText={`${summary.projects.published} đã xuất bản`}
          value={summary.projects.total}
          subtitle={`Tổng Dự án (${summary.projects.draft} nháp · ${summary.projects.archived} lưu trữ)`}
        />
        <DashboardKpiCard
          href="/admin/leads?status=NEW"
          icon={<Users size={20} aria-hidden="true" />}
          iconBgClass="bg-emerald-600"
          metaText={`+${summary.leads.recent7Days} trong 7 ngày`}
          metaClassName="text-emerald-700"
          value={summary.leads.total}
          subtitle={`Khách hàng (${summary.leads.newCount} mới · ${summary.leads.watchlistCount} theo dõi Watchlist)`}
        />
        <DashboardKpiCard
          href="/admin/media"
          icon={<ImageIcon size={20} aria-hidden="true" />}
          iconBgClass="bg-[#1F3A32]"
          metaText={`${summary.media.totalItems} tệp`}
          value={formatStorageSize(summary.media.totalBytes)}
          subtitle="Dung lượng Media đã lưu"
        />
        <DashboardKpiCard
          href="/admin/media"
          icon={
            pendingMediaTasks > 0 ? (
              <AlertTriangle size={20} aria-hidden="true" />
            ) : (
              <HardDrive size={20} aria-hidden="true" />
            )
          }
          iconBgClass={pendingMediaTasks > 0 ? "bg-amber-600" : "bg-slate-700"}
          metaText="Đồng bộ storage"
          value={pendingMediaTasks}
          subtitle="Tác vụ media cần xử lý lại"
        />
      </div>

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
            className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F3A32] hover:text-[#162B25] shrink-0"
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
        <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-slate-800">Dự án cập nhật gần đây</h2>
            <Link
              href="/admin/projects"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F3A32] hover:text-[#162B25]"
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
                    {formatRelativeTimeVi(project.updatedAt)}
                  </div>
                </Link>
              ))
            )}
          </div>
        </section>

        <section className="bg-white rounded-2xl border border-slate-200 shadow-xs overflow-hidden">
          <div className="p-5 border-b border-slate-100 flex items-center justify-between">
            <h2 className="font-bold text-slate-800">Khách hàng tiềm năng mới</h2>
            <Link
              href="/admin/leads"
              className="inline-flex items-center gap-1 text-xs font-semibold text-[#1F3A32] hover:text-[#162B25]"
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
                  href={`/admin/leads/${lead.id}`}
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
                    {formatRelativeTimeVi(lead.createdAt)}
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
