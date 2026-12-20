import { Calculator } from "lucide-react";

import { QuotesManagerClient } from "@/app/(admin)/admin/quotes/_components/QuotesManagerClient";
import {
  loadAdminQuoteProjectOptions,
  type QuoteProjectOption,
} from "@/app/(admin)/admin/quotes/_lib/quote-project-options.server";
import { AdminErrorAlert } from "@/components/admin/AdminErrorAlert";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import type {
  AdminQuoteSnapshot,
  QuoteSnapshotStatus,
} from "@/features/quotes/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { getApiErrorMessage } from "@/lib/api/errors";
import { buildPaginationMeta, type PaginationMeta } from "@/lib/api/pagination";
import { hasAdminPermission } from "@/lib/rbac";
import { listAdminQuoteSnapshots } from "@/server/quotes/quotes.service";

export const dynamic = "force-dynamic";

interface AdminQuotesPageProps {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}

function firstParam(value: string | string[] | undefined): string {
  if (Array.isArray(value)) return value[0]?.trim() ?? "";
  return value?.trim() ?? "";
}

function parseStatusParam(raw: string): QuoteSnapshotStatus | undefined {
  if (raw === "ACTIVE" || raw === "REVOKED") return raw;
  return undefined;
}

export default async function AdminQuotesPage({
  searchParams,
}: AdminQuotesPageProps) {
  const actor = await requireAdminPermission("projects:read");
  const canWrite = hasAdminPermission(actor.role, "projects:write");
  const canDelete = hasAdminPermission(actor.role, "projects:delete_draft");

  const resolvedParams = await searchParams;
  const search = firstParam(resolvedParams.search);
  const projectId = firstParam(resolvedParams.projectId);
  const status = parseStatusParam(firstParam(resolvedParams.status));
  const rawPage = Number.parseInt(firstParam(resolvedParams.page), 10);
  const page = Number.isFinite(rawPage) && rawPage > 0 ? rawPage : 1;

  let quotes: AdminQuoteSnapshot[] = [];
  let meta: PaginationMeta = buildPaginationMeta(page, 20, 0);
  let projects: QuoteProjectOption[] = [];
  let backendError: string | null = null;

  try {
    const [quoteResult, projectOptions] = await Promise.all([
      listAdminQuoteSnapshots({
        search: search || undefined,
        projectId: projectId || undefined,
        status,
        page,
        limit: 20,
      }),
      loadAdminQuoteProjectOptions(),
    ]);
    quotes = quoteResult.data;
    meta = quoteResult.meta;
    projects = projectOptions;
  } catch (error) {
    backendError = getApiErrorMessage(
      error,
      "Không thể tải danh sách phiếu tính giá lúc này.",
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Phiếu tính giá khách hàng"
        description="Lập phiếu tính giá đóng băng theo phiên bản CSBH, xuất ảnh PNG/PDF A4, gửi link /q/[code] và quản lý thu hồi."
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-[4px] border border-[#C5D8CF] bg-[#EDF3F0] px-3 py-1 text-xs font-semibold text-[#1F3A32]">
            <Calculator size={14} aria-hidden="true" />
            {meta.total} phiếu
          </span>
        }
      />

      {backendError ? (
        <AdminErrorAlert
          title="Không tải được dữ liệu phiếu tính giá."
          message={backendError}
        />
      ) : (
        <QuotesManagerClient
          quotes={quotes}
          meta={meta}
          projects={projects}
          canWrite={canWrite}
          canDelete={canDelete}
          initialFilters={{
            search,
            projectId,
            status: status ?? "",
          }}
        />
      )}
    </div>
  );
}
