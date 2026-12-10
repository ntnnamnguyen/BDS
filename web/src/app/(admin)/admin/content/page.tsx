import Link from "next/link";
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileText,
  Pencil,
} from "lucide-react";

import { CreateArticleButton } from "@/app/(admin)/admin/content/_components/CreateArticleButton";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
import { getAdminArticles } from "@/features/insights/content.server";
import { getPostIndexabilityIssues } from "@/features/insights/editorial";
import type { AdminArticle } from "@/features/insights/schemas";
import { getApiErrorMessage } from "@/lib/api/errors";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { hasAdminPermission } from "@/lib/rbac";

export const dynamic = "force-dynamic";

const STATUS_BADGES: Record<
  AdminArticle["status"],
  { label: string; className: string }
> = {
  PUBLISHED: {
    label: "Đã xuất bản",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200",
  },
  DRAFT: {
    label: "Bản nháp",
    className: "bg-amber-50 text-amber-800 border-amber-200",
  },
  ARCHIVED: {
    label: "Đã lưu trữ",
    className: "bg-slate-100 text-slate-600 border-slate-200",
  },
};

export default async function AdminContentInventoryPage() {
  const actor = await requireAdminPermission("content:read");
  const canWrite = hasAdminPermission(actor.role, "content:write");

  let articles: AdminArticle[] = [];
  let usingMock = false;
  let errorMessage: string | null = null;

  try {
    const result = await getAdminArticles();
    articles = result.articles;
    usingMock = result.usingMock;
  } catch (error) {
    errorMessage = getApiErrorMessage(error, "Không thể tải danh sách bài viết.");
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold text-slate-800">
              CMS Bài viết &amp; Editorial Gate
            </h1>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 border border-indigo-100">
              <FileText size={14} aria-hidden="true" />
              {articles.length} bài viết
            </span>
            {usingMock && (
              <MockDataBadge className="border-amber-300 bg-amber-50 text-amber-800" />
            )}
          </div>
          <p className="text-slate-500 text-sm mt-1">
            Quản lý bài phân tích chuyên sâu trong Cloudflare D1. Trạng thái{" "}
            <code className="font-mono text-xs bg-slate-100 px-1 py-0.5 rounded">
              indexable
            </code>{" "}
            chỉ hợp lệ khi đạt đủ kiểm duyệt tác giả, nguồn và phương pháp.
          </p>
        </div>

        {canWrite && <CreateArticleButton />}
      </div>

      {errorMessage ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
        >
          {errorMessage}
        </div>
      ) : articles.length === 0 ? (
        <div className="bg-white rounded-xl border border-slate-200 p-10 text-center">
          <p className="text-slate-500 text-sm">
            Chưa có bài viết nào trong hệ thống. Bấm &quot;Viết bài mới&quot; để bắt đầu.
          </p>
        </div>
      ) : (
        <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
          <table className="w-full min-w-[840px] text-left border-collapse">
            <thead className="bg-slate-50 border-b text-slate-500 text-xs uppercase tracking-wider">
              <tr>
                <th className="px-6 py-4 font-semibold">Bài viết &amp; Slug</th>
                <th className="px-6 py-4 font-semibold">Trạng thái</th>
                <th className="px-6 py-4 font-semibold">Tác giả / Reviewer / Nguồn</th>
                <th className="px-6 py-4 font-semibold">Editorial Gate SEO</th>
                <th className="px-6 py-4 font-semibold">Cập nhật</th>
                <th className="px-6 py-4 font-semibold text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 text-sm">
              {articles.map((post) => {
                const issues = getPostIndexabilityIssues(post);
                const passed = issues.length === 0;
                const badge = STATUS_BADGES[post.status];

                return (
                  <tr key={post.id} className="align-top hover:bg-slate-50/50">
                    <td className="px-6 py-4 max-w-xs">
                      <div className="font-semibold text-slate-800">
                        {post.title}
                      </div>
                      <div className="mt-1 text-xs font-mono text-slate-400">
                        /expert-insights/{post.slug}
                      </div>
                      <div className="mt-1.5 inline-block rounded bg-slate-100 px-2 py-0.5 text-[11px] font-medium text-slate-600">
                        {post.category}
                      </div>
                    </td>

                    <td className="px-6 py-4">
                      <span
                        className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold ${badge.className}`}
                      >
                        {badge.label}
                      </span>
                    </td>

                    <td className="px-6 py-4 text-xs text-slate-600 space-y-1">
                      <div>
                        Tác giả: <strong>{post.author || "Chưa có"}</strong>
                      </div>
                      <div>
                        Reviewer: <strong>{post.reviewer || "Chưa có"}</strong>
                      </div>
                      <div>
                        Nguồn: <strong>{post.sources.length} liên kết</strong>
                      </div>
                    </td>

                    <td className="px-6 py-4 max-w-sm">
                      {passed ? (
                        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                          <CheckCircle2 size={14} aria-hidden="true" />
                          Indexable (Chuẩn SEO)
                        </span>
                      ) : (
                        <div className="space-y-1">
                          <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 border border-amber-200 px-2.5 py-1 text-xs font-semibold text-amber-800">
                            <AlertCircle size={14} aria-hidden="true" />
                            noindex ({issues.length} điều kiện chưa đạt)
                          </span>
                          <ul className="text-[11px] text-slate-500 list-disc pl-4">
                            {issues.slice(0, 3).map((issue) => (
                              <li key={issue}>{issue}</li>
                            ))}
                          </ul>
                        </div>
                      )}
                    </td>

                    <td className="px-6 py-4 text-xs font-mono text-slate-500 whitespace-nowrap">
                      {post.updated || post.date}
                    </td>

                    <td className="px-6 py-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <Link
                          href={`/admin/content/${post.id}/edit`}
                          className="inline-flex items-center gap-1 rounded-lg bg-indigo-50 px-3 py-1.5 text-xs font-semibold text-indigo-700 hover:bg-indigo-100"
                        >
                          <Pencil size={13} aria-hidden="true" />
                          Sửa
                        </Link>
                        {post.status === "PUBLISHED" && (
                          <Link
                            href={`/expert-insights/${post.slug}`}
                            target="_blank"
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-600 hover:bg-slate-50"
                          >
                            <ExternalLink size={13} aria-hidden="true" />
                          </Link>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
