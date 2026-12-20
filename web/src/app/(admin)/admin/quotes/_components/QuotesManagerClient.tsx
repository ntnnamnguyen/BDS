"use client";

import { useCallback, useState } from "react";
import { useRouter } from "next/navigation";
import {
  ExternalLink,
  Eye,
  Plus,
  RotateCcw,
  Search,
  Trash2,
  XCircle,
} from "lucide-react";

import {
  CreateQuoteForm,
  type QuoteFormProjectOption,
  type QuotePreviewState,
} from "@/app/(admin)/admin/quotes/_components/CreateQuoteForm";
import { QuoteLivePreviewCard } from "@/app/(admin)/admin/quotes/_components/QuoteLivePreviewCard";
import {
  adminInputClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/form-styles";
import { PaginationBar } from "@/components/admin/PaginationBar";
import { useAdminAction } from "@/components/admin/use-admin-action";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  deleteRevokedQuoteSnapshotAction,
  restoreProjectQuoteSnapshotAction,
  revokeProjectQuoteSnapshotAction,
} from "@/features/quotes/actions";
import type { AdminQuoteSnapshot } from "@/features/quotes/schemas";
import type { PaginationMeta } from "@/lib/api/pagination";
import { buildQueryHref, formatCompactVnd, formatViDate } from "@/lib/format";

interface QuotesManagerClientProps {
  quotes: AdminQuoteSnapshot[];
  meta: PaginationMeta;
  projects: QuoteFormProjectOption[];
  canWrite: boolean;
  canDelete: boolean;
  initialFilters: {
    search: string;
    projectId: string;
    status: string;
  };
}

const EMPTY_PREVIEW: QuotePreviewState = {
  preview: null,
  previewError: null,
  projectName: "",
  policyVersionCode: "",
  unitCode: "",
  customerName: "",
  opportunityRatePercent: 6,
};

export function QuotesManagerClient({
  quotes,
  meta,
  projects,
  canWrite,
  canDelete,
  initialFilters,
}: QuotesManagerClientProps) {
  const router = useRouter();
  const { isPending, runAction } = useAdminAction();

  const [search, setSearch] = useState(initialFilters.search);
  const [projectFilter, setProjectFilter] = useState(initialFilters.projectId);
  const [statusFilter, setStatusFilter] = useState(initialFilters.status);

  const [createOpen, setCreateOpen] = useState(false);
  const [createdQuote, setCreatedQuote] = useState<AdminQuoteSnapshot | null>(
    null,
  );
  const [previewState, setPreviewState] =
    useState<QuotePreviewState>(EMPTY_PREVIEW);

  const [viewingQuote, setViewingQuote] = useState<AdminQuoteSnapshot | null>(
    null,
  );

  const handlePreviewChange = useCallback((state: QuotePreviewState) => {
    setPreviewState(state);
  }, []);

  const applyFilters = (nextSearch: string, nextProject: string, nextStatus: string) => {
    router.push(
      buildQueryHref("/admin/quotes", {
        search: nextSearch.trim() || undefined,
        projectId: nextProject || undefined,
        status: nextStatus || undefined,
      }),
    );
  };

  const handleOpenCreate = () => {
    setCreatedQuote(null);
    setCreateOpen(true);
  };

  const handleCreated = (quote: AdminQuoteSnapshot) => {
    setCreatedQuote(quote);
    router.refresh();
  };

  const handleRevoke = (quote: AdminQuoteSnapshot) => {
    if (!canWrite) return;
    runAction(() => revokeProjectQuoteSnapshotAction(quote.id), {
      successMessage: `Đã thu hồi phiếu /q/${quote.shortCode}.`,
    });
  };

  const handleRestore = (quote: AdminQuoteSnapshot) => {
    if (!canWrite) return;
    runAction(() => restoreProjectQuoteSnapshotAction(quote.id), {
      successMessage: `Đã mở lại phiếu /q/${quote.shortCode}.`,
    });
  };

  const handleDelete = (quote: AdminQuoteSnapshot) => {
    if (!canDelete || quote.status !== "REVOKED") return;
    const confirmed = window.confirm(
      `Xóa vĩnh viễn phiếu /q/${quote.shortCode} (${quote.unitCode})? Thao tác này không thể hoàn tác.`,
    );
    if (!confirmed) return;

    runAction(() => deleteRevokedQuoteSnapshotAction(quote.id), {
      successMessage: `Đã xóa vĩnh viễn phiếu /q/${quote.shortCode}.`,
      onSuccess: () => {
        if (viewingQuote?.id === quote.id) {
          setViewingQuote(null);
        }
      },
    });
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-3 rounded-[4px] border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <form
          onSubmit={(e) => {
            e.preventDefault();
            applyFilters(search, projectFilter, statusFilter);
          }}
          className="grid flex-1 grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-[minmax(0,1fr)_220px_160px_auto]"
        >
          <div className="relative">
            <Search
              className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              type="search"
              placeholder="Tìm mã phiếu, mã căn, tên khách..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className={`${adminInputClass} rounded-[4px] pl-9`}
            />
          </div>
          <select
            aria-label="Lọc theo dự án"
            value={projectFilter}
            onChange={(e) => {
              const next = e.target.value;
              setProjectFilter(next);
              applyFilters(search, next, statusFilter);
            }}
            className={`${adminInputClass} rounded-[4px]`}
          >
            <option value="">Tất cả dự án</option>
            {projects.map((project) => (
              <option key={project.id} value={project.id}>
                {project.name}
              </option>
            ))}
          </select>
          <select
            aria-label="Lọc theo trạng thái"
            value={statusFilter}
            onChange={(e) => {
              const next = e.target.value;
              setStatusFilter(next);
              applyFilters(search, projectFilter, next);
            }}
            className={`${adminInputClass} rounded-[4px]`}
          >
            <option value="">Mọi trạng thái</option>
            <option value="ACTIVE">Đang hiệu lực</option>
            <option value="REVOKED">Đã thu hồi</option>
          </select>
          <button
            type="submit"
            className={`${adminSecondaryButtonClass} rounded-[4px]`}
          >
            Lọc
          </button>
        </form>

        {canWrite ? (
          <button
            type="button"
            onClick={handleOpenCreate}
            className={`${adminPrimaryButtonClass} shrink-0 rounded-[4px]`}
          >
            <Plus className="h-4 w-4" aria-hidden="true" />
            <span>Tạo phiếu mới</span>
          </button>
        ) : null}
      </div>

      <div className="overflow-hidden rounded-[4px] border border-slate-200 bg-white">
        {quotes.length === 0 ? (
          <div className="p-10 text-center text-sm text-slate-500">
            Chưa có phiếu tính giá nào khớp bộ lọc.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full min-w-[900px] text-left text-xs">
              <thead className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                <tr>
                  <th className="px-4 py-3">Mã phiếu</th>
                  <th className="px-4 py-3">Dự án / Căn</th>
                  <th className="px-4 py-3">Khách hàng</th>
                  <th className="px-4 py-3">CSBH</th>
                  <th className="px-4 py-3 text-right">Giá thực trả</th>
                  <th className="px-4 py-3">Trạng thái</th>
                  <th className="px-4 py-3">Ngày lập</th>
                  <th className="px-4 py-3 text-right">Thao tác</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {quotes.map((quote) => {
                  const isRevoked = quote.status === "REVOKED";
                  return (
                    <tr key={quote.id} className="hover:bg-slate-50/70">
                      <td className="px-4 py-3 font-mono font-semibold text-slate-900">
                        {quote.shortCode}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-semibold text-slate-900">
                          {quote.projectName}
                        </div>
                        <div className="text-slate-500">
                          Căn {quote.unitCode}
                          {quote.unitType ? ` · ${quote.unitType}` : ""}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-slate-700">
                        {quote.customerName || "—"}
                      </td>
                      <td className="px-4 py-3">
                        <div className="font-mono text-[11px] text-slate-800">
                          {quote.policyVersionCode}
                        </div>
                        <div className="max-w-[180px] truncate text-slate-500">
                          {quote.computedSnapshot.schemeName}
                        </div>
                      </td>
                      <td className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-[#183930]">
                        {formatCompactVnd(
                          quote.computedSnapshot.pricing.effectivePriceWithVat,
                        )}
                      </td>
                      <td className="px-4 py-3">
                        {isRevoked ? (
                          <span className="inline-flex rounded-[4px] border border-rose-200 bg-rose-50 px-2 py-0.5 text-[11px] font-semibold text-rose-700">
                            Đã thu hồi
                          </span>
                        ) : (
                          <span className="inline-flex rounded-[4px] border border-emerald-200 bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700">
                            Đang hiệu lực
                          </span>
                        )}
                      </td>
                      <td className="px-4 py-3 text-slate-600">
                        <div>{formatViDate(quote.createdAt)}</div>
                        {quote.expiresAt ? (
                          <div className="text-[11px] text-slate-400">
                            Hạn: {formatViDate(quote.expiresAt)}
                          </div>
                        ) : null}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            title="Xem & Xuất PNG/PDF"
                            onClick={() => setViewingQuote(quote)}
                            className="inline-flex cursor-pointer items-center gap-1 rounded-[4px] border border-slate-200 bg-white px-2 py-1 text-[11px] font-medium text-slate-700 hover:bg-slate-50"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>Xem</span>
                          </button>

                          {!isRevoked ? (
                            <a
                              href={`/q/${quote.shortCode}`}
                              target="_blank"
                              rel="noopener noreferrer"
                              title="Mở link công khai"
                              className="inline-flex items-center rounded-[4px] border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-50 hover:text-[#183930]"
                            >
                              <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                            </a>
                          ) : null}

                          {canWrite ? (
                            isRevoked ? (
                              <button
                                type="button"
                                disabled={isPending}
                                title="Mở lại phiếu"
                                onClick={() => handleRestore(quote)}
                                className="inline-flex cursor-pointer items-center rounded-[4px] border border-emerald-200 bg-emerald-50 p-1.5 text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                              >
                                <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={isPending}
                                title="Thu hồi phiếu"
                                onClick={() => handleRevoke(quote)}
                                className="inline-flex cursor-pointer items-center rounded-[4px] border border-amber-200 bg-amber-50 p-1.5 text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                              >
                                <XCircle className="h-3.5 w-3.5" aria-hidden="true" />
                              </button>
                            )
                          ) : null}

                          {canDelete && quote.status === "REVOKED" ? (
                            <button
                              type="button"
                              disabled={isPending}
                              title="Xóa vĩnh viễn"
                              onClick={() => handleDelete(quote)}
                              className="inline-flex cursor-pointer items-center rounded-[4px] border border-rose-200 bg-rose-50 p-1.5 text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                            >
                              <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            </button>
                          ) : null}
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

      <PaginationBar
        page={meta.page}
        totalPages={meta.totalPages}
        total={meta.total}
        itemLabel="phiếu"
        hrefForPage={(nextPage) =>
          buildQueryHref("/admin/quotes", {
            search: initialFilters.search || undefined,
            projectId: initialFilters.projectId || undefined,
            status: initialFilters.status || undefined,
            page: nextPage,
          })
        }
      />

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-5xl">
          <DialogHeader>
            <DialogTitle>
              {createdQuote ? "Đã tạo phiếu tính giá" : "Tạo phiếu tính giá mới"}
            </DialogTitle>
            <DialogDescription>
              {createdQuote
                ? "Tải ngay ảnh PNG, file PDF A4 hoặc copy link Zalo gửi khách hàng."
                : "Chọn dự án, phiên bản CSBH và nhập thông tin căn hộ để xem trước dòng tiền."}
            </DialogDescription>
          </DialogHeader>

          {createdQuote ? (
            <div className="space-y-4">
              <QuoteLivePreviewCard
                savedQuote={createdQuote}
                preview={null}
                previewError={null}
                projectName={createdQuote.projectName}
                policyVersionCode={createdQuote.policyVersionCode}
                unitCode={createdQuote.unitCode}
                customerName={createdQuote.customerName ?? ""}
                opportunityRatePercent={createdQuote.opportunityRatePercent}
              />
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setCreatedQuote(null)}
                  className={`${adminSecondaryButtonClass} rounded-[4px]`}
                >
                  Tạo thêm phiếu khác
                </button>
                <button
                  type="button"
                  onClick={() => setCreateOpen(false)}
                  className={`${adminPrimaryButtonClass} rounded-[4px]`}
                >
                  Đóng
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
              <CreateQuoteForm
                projects={projects}
                onPreviewChange={handlePreviewChange}
                onCreated={handleCreated}
              />
              <QuoteLivePreviewCard
                savedQuote={null}
                preview={previewState.preview}
                previewError={previewState.previewError}
                projectName={previewState.projectName}
                policyVersionCode={previewState.policyVersionCode}
                unitCode={previewState.unitCode}
                customerName={previewState.customerName}
                opportunityRatePercent={previewState.opportunityRatePercent}
              />
            </div>
          )}
        </DialogContent>
      </Dialog>

      <Dialog
        open={Boolean(viewingQuote)}
        onOpenChange={(open) => {
          if (!open) setViewingQuote(null);
        }}
      >
        <DialogContent className="max-h-[90vh] overflow-y-auto sm:max-w-3xl">
          <DialogHeader>
            <DialogTitle>Chi tiết &amp; xuất phiếu tính giá</DialogTitle>
            <DialogDescription>
              Bản snapshot đã đóng băng. Dữ liệu nội bộ chỉ hiển thị tại trang quản trị.
            </DialogDescription>
          </DialogHeader>
          {viewingQuote ? (
            <QuoteLivePreviewCard
              savedQuote={viewingQuote}
              preview={null}
              previewError={null}
              projectName={viewingQuote.projectName}
              policyVersionCode={viewingQuote.policyVersionCode}
              unitCode={viewingQuote.unitCode}
              customerName={viewingQuote.customerName ?? ""}
              opportunityRatePercent={viewingQuote.opportunityRatePercent}
            />
          ) : null}
        </DialogContent>
      </Dialog>
    </div>
  );
}
