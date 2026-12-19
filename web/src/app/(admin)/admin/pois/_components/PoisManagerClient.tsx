"use client";

import React, { useMemo, useState } from "react";
import {
  Globe2,
  Loader2,
  MapPin,
  Pencil,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";

import {
  adminInputClass,
  adminLabelClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
  adminSubtleInputClass,
} from "@/components/admin/form-styles";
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

interface PoiFormState {
  name: string;
  category: string;
  address: string;
  lat: string;
  lng: string;
  note: string;
  isRegional: boolean;
}

function toInitialFormState(poi: PoiLandmark | null): PoiFormState {
  if (!poi) {
    return {
      name: "",
      category: POI_CATEGORIES[0],
      address: "",
      lat: "21.066",
      lng: "105.815",
      note: "",
      isRegional: false,
    };
  }

  return {
    name: poi.name,
    category: poi.category,
    address: poi.address ?? "",
    lat: String(poi.lat),
    lng: String(poi.lng),
    note: poi.note ?? "",
    isRegional: poi.isRegional,
  };
}

function normalizeSearch(value: string): string {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
}

function PoiFormDialogContent({
  editingPoi,
  isPending,
  onClose,
  onSubmit,
}: {
  editingPoi: PoiLandmark | null;
  isPending: boolean;
  onClose: () => void;
  onSubmit: (payload: CreatePoiLandmarkInput) => void;
}) {
  const [form, setForm] = useState<PoiFormState>(() =>
    toInitialFormState(editingPoi),
  );
  const [validationError, setValidationError] = useState<string | null>(null);

  const categoryOptions = useMemo(() => {
    const options: string[] = [...POI_CATEGORIES];
    if (form.category && !options.includes(form.category)) {
      options.push(form.category);
    }
    return options;
  }, [form.category]);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setValidationError(null);

    const trimmedName = form.name.trim();
    if (trimmedName.length < 2) {
      setValidationError("Tên địa điểm phải có ít nhất 2 ký tự.");
      return;
    }

    const lat = Number(form.lat);
    const lng = Number(form.lng);
    if (!Number.isFinite(lat) || lat < -90 || lat > 90) {
      setValidationError("Vĩ độ (Lat) phải nằm trong khoảng -90 đến 90.");
      return;
    }
    if (!Number.isFinite(lng) || lng < -180 || lng > 180) {
      setValidationError("Kinh độ (Lng) phải nằm trong khoảng -180 đến 180.");
      return;
    }

    onSubmit({
      name: trimmedName,
      category: form.category.trim(),
      address: form.address.trim() || null,
      lat,
      lng,
      note: form.note.trim() || null,
      isRegional: form.isRegional,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>
          {editingPoi ? "Chỉnh sửa địa điểm POI" : "Thêm địa điểm POI mới"}
        </DialogTitle>
        <DialogDescription>
          Địa điểm trong kho dùng chung có thể được chọn nhanh vào nhiều dự án
          và tự động tính thời gian di chuyển.
        </DialogDescription>
      </DialogHeader>

      {validationError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {validationError}
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="sm:col-span-2">
          <label htmlFor="poi-name" className={adminLabelClass}>
            Tên địa điểm *
          </label>
          <input
            id="poi-name"
            type="text"
            required
            minLength={2}
            maxLength={160}
            placeholder="VD: UNIS Hanoi, Lotte Mall West Lake..."
            value={form.name}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, name: event.target.value }))
            }
            className={adminInputClass}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="poi-category" className={adminLabelClass}>
            Nhóm danh mục *
          </label>
          <select
            id="poi-category"
            value={form.category}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, category: event.target.value }))
            }
            className={adminInputClass}
          >
            {categoryOptions.map((category) => (
              <option key={category} value={category}>
                {category}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label htmlFor="poi-lat" className={adminLabelClass}>
            Vĩ độ (Latitude) *
          </label>
          <input
            id="poi-lat"
            type="number"
            step="any"
            required
            value={form.lat}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, lat: event.target.value }))
            }
            className={`${adminInputClass} font-mono tabular-nums`}
          />
        </div>

        <div>
          <label htmlFor="poi-lng" className={adminLabelClass}>
            Kinh độ (Longitude) *
          </label>
          <input
            id="poi-lng"
            type="number"
            step="any"
            required
            value={form.lng}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, lng: event.target.value }))
            }
            className={`${adminInputClass} font-mono tabular-nums`}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="poi-address" className={adminLabelClass}>
            Địa chỉ
          </label>
          <input
            id="poi-address"
            type="text"
            maxLength={300}
            placeholder="Số nhà, đường, phường/quận..."
            value={form.address}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, address: event.target.value }))
            }
            className={adminInputClass}
          />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="poi-note" className={adminLabelClass}>
            Ghi chú nội bộ / Mô tả ngắn
          </label>
          <textarea
            id="poi-note"
            rows={2}
            maxLength={500}
            placeholder="Thông tin tham khảo cho biên tập viên khi chọn tiện ích..."
            value={form.note}
            onChange={(event) =>
              setForm((prev) => ({ ...prev, note: event.target.value }))
            }
            className={adminInputClass}
          />
        </div>

        <div className="sm:col-span-2">
          <label className="flex items-start gap-2.5 rounded-lg border border-slate-200 bg-slate-50/70 p-3 cursor-pointer">
            <input
              type="checkbox"
              checked={form.isRegional}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  isRegional: event.target.checked,
                }))
              }
              className="mt-0.5 h-4 w-4 rounded border-slate-300 text-[#1F3A32] focus:ring-[#1F3A32]"
            />
            <span>
              <span className="block text-sm font-semibold text-slate-800">
                Tiện ích vùng (Regional Hub)
              </span>
              <span className="block text-xs text-slate-500">
                Luôn xuất hiện trong danh sách gợi ý cho mọi dự án kể cả khi
                cách xa hơn bán kính mặc định (VD: Sân bay Nội Bài, Hồ Hoàn
                Kiếm).
              </span>
            </span>
          </label>
        </div>
      </div>

      <DialogFooter className="flex justify-end gap-2">
        <button
          type="button"
          disabled={isPending}
          onClick={onClose}
          className={adminSecondaryButtonClass}
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={isPending}
          className={adminPrimaryButtonClass}
        >
          {isPending && (
            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
          )}
          {editingPoi ? "Lưu thay đổi" : "Thêm địa điểm"}
        </button>
      </DialogFooter>
    </form>
  );
}

export function PoisManagerClient({
  pois,
  canWrite,
}: {
  pois: PoiLandmark[];
  canWrite: boolean;
}) {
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

  const handleSave = (payload: CreatePoiLandmarkInput) => {
    if (editingPoi) {
      runAction(() => updatePoiLandmarkAction(editingPoi.id, payload), {
        successMessage: `Đã cập nhật địa điểm "${payload.name}".`,
        onSuccess: () => {
          setFormOpen(false);
          setEditingPoi(null);
        },
      });
      return;
    }

    runAction(() => createPoiLandmarkAction(payload), {
      successMessage: `Đã thêm địa điểm "${payload.name}" vào kho POI.`,
      onSuccess: () => {
        setFormOpen(false);
      },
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
      <div className="rounded-xl border border-slate-200 bg-white p-4 shadow-xs space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search
              size={16}
              aria-hidden="true"
              className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 text-slate-400"
            />
            <input
              type="search"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Tìm tên địa điểm, địa chỉ, ghi chú..."
              className={`${adminSubtleInputClass} pl-10 pr-9`}
            />
            {search && (
              <button
                type="button"
                aria-label="Xóa từ khóa tìm kiếm"
                onClick={() => setSearch("")}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 rounded p-1 text-slate-400 hover:text-slate-600"
              >
                <X size={14} aria-hidden="true" />
              </button>
            )}
          </div>

          {canWrite && (
            <button
              type="button"
              onClick={openCreateDialog}
              className={adminPrimaryButtonClass}
            >
              <Plus size={16} aria-hidden="true" />
              Thêm địa điểm POI
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setSelectedCategory("ALL")}
            className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
              selectedCategory === "ALL"
                ? "bg-[#1F3A32] text-white"
                : "bg-slate-100 text-slate-600 hover:bg-slate-200"
            }`}
          >
            Tất cả
            <span className="font-mono tabular-nums opacity-80">
              {pois.length}
            </span>
          </button>
          {categoriesWithCounts.map(({ category, count }) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={`inline-flex items-center gap-1.5 rounded-full px-3 py-1.5 text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? "bg-[#1F3A32] text-white"
                    : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                }`}
              >
                {category}
                <span className="font-mono tabular-nums opacity-80">
                  {count}
                </span>
              </button>
            );
          })}
        </div>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
        <table className="w-full min-w-[820px] text-left border-collapse text-sm">
          <thead className="bg-slate-50 border-b text-slate-500 text-xs uppercase tracking-wider">
            <tr>
              <th className="px-6 py-4 font-semibold">Địa điểm</th>
              <th className="px-6 py-4 font-semibold">Nhóm danh mục</th>
              <th className="px-6 py-4 font-semibold">Tọa độ (Lat, Lng)</th>
              <th className="px-6 py-4 font-semibold">Địa chỉ &amp; Ghi chú</th>
              {canWrite && (
                <th className="px-6 py-4 font-semibold text-right">Thao tác</th>
              )}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {filteredPois.map((poi) => (
              <tr
                key={poi.id}
                className="hover:bg-slate-50/70 transition-colors"
              >
                <td className="px-6 py-4 align-top">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="font-semibold text-slate-900">
                      {poi.name}
                    </span>
                    {poi.isRegional && (
                      <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 border border-amber-200 px-2 py-0.5 text-[11px] font-semibold text-amber-800">
                        <Globe2 size={11} aria-hidden="true" />
                        Tiện ích vùng
                      </span>
                    )}
                  </div>
                  <div className="mt-0.5 text-xs font-mono text-slate-400">
                    {poi.slug}
                  </div>
                </td>
                <td className="px-6 py-4 align-top">
                  <span className="inline-flex items-center rounded-md bg-[#EDF3F0] border border-[#C5D8CF] px-2.5 py-1 text-xs font-semibold text-[#1F3A32]">
                    {poi.category}
                  </span>
                </td>
                <td className="px-6 py-4 align-top">
                  <div className="inline-flex items-center gap-1.5 font-mono text-xs tabular-nums text-slate-700 whitespace-nowrap">
                    <MapPin
                      size={13}
                      aria-hidden="true"
                      className="text-slate-400 shrink-0"
                    />
                    {poi.lat.toFixed(5)}, {poi.lng.toFixed(5)}
                  </div>
                </td>
                <td className="px-6 py-4 align-top max-w-sm">
                  {poi.address ? (
                    <div className="text-slate-700">{poi.address}</div>
                  ) : (
                    <div className="text-slate-400 italic">Chưa có địa chỉ</div>
                  )}
                  {poi.note && (
                    <div className="mt-1 text-xs text-slate-500">
                      {poi.note}
                    </div>
                  )}
                </td>
                {canWrite && (
                  <td className="px-6 py-4 align-top text-right whitespace-nowrap">
                    <div className="inline-flex items-center justify-end gap-1.5">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => openEditDialog(poi)}
                        className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                      >
                        <Pencil size={13} aria-hidden="true" />
                        Sửa
                      </button>
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => setDeleteTarget(poi)}
                        className="inline-flex items-center gap-1 rounded-lg border border-red-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-red-600 hover:bg-red-50 disabled:opacity-50 cursor-pointer"
                      >
                        <Trash2 size={13} aria-hidden="true" />
                        Xóa
                      </button>
                    </div>
                  </td>
                )}
              </tr>
            ))}

            {filteredPois.length === 0 && (
              <tr>
                <td
                  colSpan={canWrite ? 5 : 4}
                  className="px-6 py-16 text-center text-slate-400 italic"
                >
                  {search || selectedCategory !== "ALL"
                    ? "Không tìm thấy địa điểm POI nào khớp với bộ lọc hiện tại."
                    : "Kho địa điểm đang trống. Nhấn \"Thêm địa điểm POI\" để tạo mới."}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <Dialog
        open={formOpen}
        onOpenChange={(nextOpen) => {
          setFormOpen(nextOpen);
          if (!nextOpen) setEditingPoi(null);
        }}
      >
        <DialogContent className="bg-white p-6 sm:max-w-lg">
          {formOpen && (
            <PoiFormDialogContent
              key={editingPoi?.id ?? "new"}
              editingPoi={editingPoi}
              isPending={isPending}
              onClose={() => {
                setFormOpen(false);
                setEditingPoi(null);
              }}
              onSubmit={handleSave}
            />
          )}
        </DialogContent>
      </Dialog>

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
