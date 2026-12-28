import Link from "next/link";
import { Edit3, Eye } from "lucide-react";

import {
  getProjectCompletenessIssues,
  getProjectPublishReadinessIssues,
} from "@/features/projects/completeness";
import type { ProjectSummary, PublicationStatus } from "@/features/projects/schemas";
import { formatRelativeTimeVi } from "@/lib/format";

const PUBLICATION_BADGE_CLASSES: Record<PublicationStatus, string> = {
  PUBLISHED: "bg-emerald-50 text-emerald-700 border-emerald-200",
  ARCHIVED: "bg-slate-100 text-slate-600 border-slate-200",
  DRAFT: "bg-amber-50 text-amber-700 border-amber-200",
};

export function ProjectTableRow({ project }: { project: ProjectSummary }) {
  const issues =
    project.publicationStatus === "PUBLISHED"
      ? getProjectCompletenessIssues(project)
      : getProjectPublishReadinessIssues(project);
  const isPublished = project.publicationStatus === "PUBLISHED";
  const viewHref = isPublished
    ? `/projects/${project.slug}`
    : `/admin/projects/${project.id}/preview`;
  const viewLabel = isPublished
    ? `Xem công khai ${project.name}`
    : `Xem trước bảo vệ ${project.name}`;

  return (
    <tr className="hover:bg-slate-50/50 transition-colors">
      <td className="px-6 py-4">
        <div className="font-medium text-slate-800">{project.name}</div>
        <div className="text-[11px] text-slate-400 font-mono">
          v{project.contentVersion} · ID: {project.id.slice(0, 8)}
        </div>
      </td>
      <td className="px-6 py-4 text-sm">
        <div className="text-slate-600 font-mono text-xs">/{project.slug}</div>
        {project.location && (
          <div className="text-xs text-slate-400 mt-0.5">{project.location}</div>
        )}
      </td>
      <td className="px-6 py-4">
        <div className="flex flex-wrap items-center gap-1.5">
          <span
            className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold tracking-wider border ${
              PUBLICATION_BADGE_CLASSES[project.publicationStatus]
            }`}
          >
            {project.publicationStatus}
          </span>
          <span
            className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
              issues.length === 0
                ? "bg-[#EDF3F0] text-[#1F3A32] border-[#C5D8CF]"
                : "bg-rose-50 text-rose-700 border-rose-200"
            }`}
          >
            {issues.length === 0 ? "Đủ chuẩn" : `Thiếu ${issues.length} mục`}
          </span>
        </div>
      </td>
      <td className="px-6 py-4 text-slate-500 text-sm whitespace-nowrap">
        {formatRelativeTimeVi(project.updatedAt, "Chưa có dữ liệu")}
      </td>
      <td className="px-6 py-4 text-right whitespace-nowrap">
        <div className="inline-flex justify-end gap-1.5">
          <Link
            href={viewHref}
            target="_blank"
            aria-label={viewLabel}
            title={isPublished ? "Xem trang công khai" : "Xem trước bảo vệ"}
            className="inline-flex items-center gap-1 rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:border-[#8DB3A4] hover:text-[#1F3A32] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3A32]"
          >
            <Eye size={14} aria-hidden="true" />
            <span>{isPublished ? "Xem" : "Preview"}</span>
          </Link>
          <Link
            href={`/admin/projects/${project.id}/edit`}
            aria-label={`Chỉnh sửa ${project.name}`}
            title="Chỉnh sửa"
            className="inline-flex items-center gap-1 rounded-md bg-[#EDF3F0] px-2.5 py-1.5 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#1F3A32]"
          >
            <Edit3 size={14} aria-hidden="true" />
            <span>Sửa</span>
          </Link>
        </div>
      </td>
    </tr>
  );
}
