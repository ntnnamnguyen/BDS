"use client";

import React, { useMemo, useState } from "react";
import { Loader2 } from "lucide-react";

import {
  adminInputClass,
  adminLabelClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/form-styles";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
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

export interface PoiEditorDialogProps {
  open: boolean;
  editingPoi: PoiLandmark | null;
  isPending: boolean;
  onOpenChange: (nextOpen: boolean) => void;
  onClose: () => void;
  onSubmit: (payload: CreatePoiLandmarkInput) => void;
}

export function PoiEditorDialog({
  open,
  editingPoi,
  isPending,
  onOpenChange,
  onClose,
  onSubmit,
}: PoiEditorDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white p-6 sm:max-w-lg">
        {open && (
          <PoiFormDialogContent
            key={editingPoi?.id ?? "new"}
            editingPoi={editingPoi}
            isPending={isPending}
            onClose={onClose}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
