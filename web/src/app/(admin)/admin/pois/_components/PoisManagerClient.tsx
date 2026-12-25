"use client";

import { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";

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
  createPoiLandmarkAction,
  deletePoiLandmarkAction,
  updatePoiLandmarkAction,
} from "@/features/pois/actions";
import {
  POI_CATEGORIES,
  type CreatePoiLandmarkInput,
  type PoiLandmark,
} from "@/features/pois/schemas";

import { PoiEditorDialog } from "./PoiEditorDialog";
import { PoiFiltersToolbar } from "./PoiFiltersToolbar";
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
}

export function PoisManagerClient({ pois, canWrite }: PoisManagerClientProps) {
  const { isPending, runAction } = useAdminAction();
  const [search, setSearch] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<string>("ALL");
  const [formOpen, setFormOpen] = useState(false);
  const [editingPoi, setEditingPoi] = useState<PoiLandmark | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<PoiLandmark | null>(null);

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
      if (!needle) return true;
      const haystack = normalizeSearch(
        `${poi.name} ${poi.category} ${poi.address ?? ""} ${poi.note ?? ""} ${poi.slug}`,
      );
      return haystack.includes(needle);
    });
  }, [pois, search, selectedCategory]);

  const openCreateDialog = () => {
    setEditingPoi(null);
    setFormOpen(true);
  };

  const openEditDialog = (poi: PoiLandmark) => {
    setEditingPoi(poi);
    setFormOpen(true);
  };

  const closeFormDialog = () => {
    setFormOpen(false);
    setEditingPoi(null);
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
      onSuccess: () => setFormOpen(false),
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

  return (
    <div className="space-y-5">
      <PoiFiltersToolbar
        search={search}
        onSearchChange={setSearch}
        selectedCategory={selectedCategory}
        onCategoryChange={setSelectedCategory}
        totalCount={pois.length}
        categoriesWithCounts={categoriesWithCounts}
        canWrite={canWrite}
        onCreateClick={openCreateDialog}
      />

      <PoiTableList
        pois={filteredPois}
        hasActiveFilter={Boolean(search) || selectedCategory !== "ALL"}
        canWrite={canWrite}
        isPending={isPending}
        onEdit={openEditDialog}
        onDelete={setDeleteTarget}
      />

      <PoiEditorDialog
        open={formOpen}
        editingPoi={editingPoi}
        isPending={isPending}
        onOpenChange={(nextOpen) => {
          setFormOpen(nextOpen);
          if (!nextOpen) setEditingPoi(null);
        }}
        onClose={closeFormDialog}
        onSubmit={handleSave}
      />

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
