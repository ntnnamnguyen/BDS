"use client";

import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";

import { adminSecondaryButtonClass } from "@/components/admin/form-styles";
import { useAdminAction } from "@/components/admin/use-admin-action";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  bulkImportPoiLandmarksAction,
  createPoiLandmarkAction,
  deletePoiLandmarkAction,
  updatePoiLandmarkAction,
} from "@/features/pois/actions";
import {
  POI_CATEGORIES,
  type BulkImportPoisInput,
  type CreatePoiLandmarkInput,
  type PoiLandmark,
} from "@/features/pois/schemas";
import type { PoiOperationalStatus } from "@/features/pois/visuals";

import { PoiBulkImportDialog } from "./PoiBulkImportDialog";
import { PoiEditorDialog } from "./PoiEditorDialog";
import {
  PoiFiltersToolbar,
  type PoiManagerViewMode,
} from "./PoiFiltersToolbar";
import { PoiOverviewMap } from "./PoiOverviewMap";
import { PoiTableList } from "./PoiTableList";

function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

export interface PoisManagerClientProps {
  pois: PoiLandmark[];
  canWrite: boolean;
  canBulkImport?: boolean;
}

export function PoisManagerClient({
  pois,
  canWrite,
  canBulkImport = false,
}: PoisManagerClientProps) {
  const { isPending, runAction } = useAdminAction();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [selectedStatus, setSelectedStatus] = useState<
    "ALL" | PoiOperationalStatus
  >("ALL");
  const [onlyRegional, setOnlyRegional] = useState(false);
  const [viewMode, setViewMode] = useState<PoiManagerViewMode>("table");

  const [formOpen, setFormOpen] = useState(false);
  const [editingPoi, setEditingPoi] = useState<PoiLandmark | null>(null);
  const [initialCoords, setInitialCoords] = useState<{
    lat: number;
    lng: number;
  } | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PoiLandmark | null>(null);
  const [importOpen, setImportOpen] = useState(false);

  const regionalCount = useMemo(
    () => pois.filter((poi) => poi.isRegional).length,
    [pois],
  );

  const statusCounts = useMemo(() => {
    const counts: Record<PoiOperationalStatus, number> = {
      OPERATIONAL: 0,
      UNDER_CONSTRUCTION: 0,
      PLANNED: 0,
    };
    for (const poi of pois) {
      counts[poi.status] = (counts[poi.status] ?? 0) + 1;
    }
    return counts;
  }, [pois]);

  const categoriesWithCounts = useMemo(() => {
    const counts = new Map<string, number>();
    for (const poi of pois) {
      counts.set(poi.category, (counts.get(poi.category) ?? 0) + 1);
    }
    const ordered: string[] = [...POI_CATEGORIES];
    for (const key of counts.keys()) {
      if (!ordered.includes(key)) ordered.push(key);
    }
    return ordered.map((category) => ({
      category,
      count: counts.get(category) ?? 0,
    }));
  }, [pois]);

  const filteredPois = useMemo(() => {
    const needle = normalizeSearch(search);
    return pois.filter((poi) => {
      if (selectedCategory !== "ALL" && poi.category !== selectedCategory) {
        return false;
      }
      if (selectedStatus !== "ALL" && poi.status !== selectedStatus) {
        return false;
      }
      if (onlyRegional && !poi.isRegional) {
        return false;
      }
      if (!needle) return true;
      const haystack = normalizeSearch(
        `${poi.name} ${poi.category} ${poi.address ?? ""} ${poi.note ?? ""} ${poi.slug}`,
      );
      return haystack.includes(needle);
    });
  }, [pois, search, selectedCategory, selectedStatus, onlyRegional]);

  const openCreateDialog = (coords: { lat: number; lng: number } | null = null) => {
    setEditingPoi(null);
    setInitialCoords(coords);
    setFormOpen(true);
  };

  const openEditDialog = (poi: PoiLandmark) => {
    setEditingPoi(poi);
    setInitialCoords(null);
    setFormOpen(true);
  };

  const closeFormDialog = () => {
    setFormOpen(false);
    setEditingPoi(null);
    setInitialCoords(null);
  };

  const handleSave = (payload: CreatePoiLandmarkInput) => {
    if (editingPoi) {
      runAction(() => updatePoiLandmarkAction(editingPoi.id, payload), {
        successMessage: `Đã cập nhật địa điểm "${payload.name}".`,
        onSuccess: closeFormDialog,
      });
      return;
    }

    runAction(() => createPoiLandmarkAction(payload), {
      successMessage: `Đã thêm địa điểm "${payload.name}" vào kho POI.`,
      onSuccess: closeFormDialog,
    });
  };

  const handleConfirmDelete = () => {
    if (!deleteTarget) return;
    const targetName = deleteTarget.name;
    runAction(() => deletePoiLandmarkAction(deleteTarget.id), {
      successMessage: `Đã xóa địa điểm "${targetName}" khỏi kho POI.`,
      onSuccess: () => setDeleteTarget(null),
    });
  };

  const handleExportJson = () => {
    const payload = {
      schema_version: "1.0",
      exported_at: new Date().toISOString(),
      total: filteredPois.length,
      pois: filteredPois.map((poi) => ({
        id: poi.id,
        name: poi.name,
        slug: poi.slug,
        category: poi.category,
        status: poi.status,
        address: poi.address,
        lat: poi.lat,
        lng: poi.lng,
        note: poi.note,
        isRegional: poi.isRegional,
      })),
    };
    const blob = new Blob([JSON.stringify(payload, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "poi-landmarks-export.json";
    link.click();
    URL.revokeObjectURL(url);
    toast.success(`Đã xuất ${filteredPois.length} địa điểm POI ra JSON.`);
  };

  const handleConfirmBulkImport = (items: BulkImportPoisInput) => {
    runAction(() => bulkImportPoiLandmarksAction(items), {
      successMessage: (res) =>
        `Đã nhập ${res.data.totalProcessed} POI (tạo mới ${res.data.created}, cập nhật ${res.data.updated}).`,
      onSuccess: () => setImportOpen(false),
    });
  };

  return (
    <div className="space-y-5">
      <PoiFiltersToolbar
        search={search}
        onSearchChange={setSearch}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        selectedStatus={selectedStatus}
        onStatusChange={setSelectedStatus}
        statusCounts={statusCounts}
        onlyRegional={onlyRegional}
        onOnlyRegionalChange={setOnlyRegional}
        regionalCount={regionalCount}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        totalCount={pois.length}
        categoriesWithCounts={categoriesWithCounts}
        canWrite={canWrite}
        canBulkImport={canBulkImport}
        onCreateClick={() => openCreateDialog(null)}
        onExportJsonClick={handleExportJson}
        onImportJsonClick={() => setImportOpen(true)}
      />

      {viewMode === "table" ? (
        <PoiTableList
          pois={filteredPois}
          hasActiveFilter={
            Boolean(search) ||
            selectedCategory !== "ALL" ||
            selectedStatus !== "ALL" ||
            onlyRegional
          }
          canWrite={canWrite}
          isPending={isPending}
          onEdit={openEditDialog}
          onDelete={setDeleteTarget}
        />
      ) : (
        <PoiOverviewMap
          pois={filteredPois}
          canWrite={canWrite}
          onEditPoi={openEditDialog}
          onCreateAtCoords={(lat, lng) => openCreateDialog({ lat, lng })}
        />
      )}

      <PoiEditorDialog
        open={formOpen}
        editingPoi={editingPoi}
        initialCoords={initialCoords}
        existingPois={pois}
        isPending={isPending}
        onOpenChange={(nextOpen) => {
          setFormOpen(nextOpen);
          if (!nextOpen) {
            setEditingPoi(null);
            setInitialCoords(null);
          }
        }}
        onClose={closeFormDialog}
        onSubmit={handleSave}
      />

      {canBulkImport && importOpen && (
        <PoiBulkImportDialog
          open={importOpen}
          isPending={isPending}
          onOpenChange={setImportOpen}
          onConfirmImport={handleConfirmBulkImport}
        />
      )}

      <Dialog
        open={Boolean(deleteTarget)}
        onOpenChange={(nextOpen) => {
          if (!nextOpen) setDeleteTarget(null);
        }}
      >
        <DialogContent className="bg-white p-6 sm:max-w-md">
          {deleteTarget && (
            <div className="space-y-4">
              <DialogHeader>
                <DialogTitle>Xác nhận xóa địa điểm POI</DialogTitle>
                <DialogDescription>
                  Bạn có chắc muốn xóa{" "}
                  <strong className="text-slate-900">
                    {deleteTarget.name}
                  </strong>{" "}
                  khỏi kho dùng chung? Các dự án đã chèn địa điểm này trước đó
                  vẫn giữ nguyên dữ liệu đã lưu.
                </DialogDescription>
              </DialogHeader>

              <DialogFooter className="flex justify-end gap-2">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => setDeleteTarget(null)}
                  className={adminSecondaryButtonClass}
                >
                  Hủy
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={handleConfirmDelete}
                  className="inline-flex items-center justify-center gap-2 rounded-lg bg-red-600 px-4 py-2 text-sm font-semibold text-white shadow-sm hover:bg-red-700 disabled:opacity-50 cursor-pointer"
                >
                  {isPending && (
                    <Loader2
                      size={14}
                      className="animate-spin"
                      aria-hidden="true"
                    />
                  )}
                  Xóa địa điểm
                </button>
              </DialogFooter>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
