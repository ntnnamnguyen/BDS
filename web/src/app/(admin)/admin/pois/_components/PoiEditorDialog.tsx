"use client";

import React, { useState } from "react";
import { Loader2, Lock, Unlock } from "lucide-react";

import {
  adminInputClass,
  adminLabelClass,
  adminPrimaryButtonClass,
  adminSecondaryButtonClass,
} from "@/components/admin/form-styles";
import { PresetOrCustomSelect } from "@/components/admin/PresetOrCustomSelect";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { roundCoordinate6 } from "@/features/pois/coordinate-quality";
import {
  POI_CATEGORIES,
  type CreatePoiLandmarkInput,
  type PoiLandmark,
} from "@/features/pois/schemas";
import {
  POI_OPERATIONAL_STATUSES,
  POI_STATUS_META,
  type PoiOperationalStatus,
} from "@/features/pois/visuals";
import { slugifyVietnamese } from "@/lib/format";

import { PoiCoordinatePickerMap } from "./PoiCoordinatePickerMap";

interface PoiFormState {
  name: string;
  slug: string;
  category: string;
  status: PoiOperationalStatus;
  address: string;
  lat: string;
  lng: string;
  note: string;
  isRegional: boolean;
}

function toInitialFormState(
  poi: PoiLandmark | null,
  initialCoords?: { lat: number; lng: number } | null,
): PoiFormState {
  if (!poi) {
    return {
      name: "",
      slug: "",
      category: POI_CATEGORIES[0],
      status: "OPERATIONAL",
      address: "",
      lat: String(initialCoords?.lat ?? 21.0288),
      lng: String(initialCoords?.lng ?? 105.8525),
      note: "",
      isRegional: false,
    };
  }

  return {
    name: poi.name,
    slug: poi.slug,
    category: poi.category,
    status: poi.status ?? "OPERATIONAL",
    address: poi.address ?? "",
    lat: String(poi.lat),
    lng: String(poi.lng),
    note: poi.note ?? "",
    isRegional: poi.isRegional,
  };
}

function PoiFormDialogContent({
  editingPoi,
  initialCoords,
  existingPois,
  isPending,
  onClose,
  onSubmit,
}: {
  editingPoi: PoiLandmark | null;
  initialCoords?: { lat: number; lng: number } | null;
  existingPois: readonly PoiLandmark[];
  isPending: boolean;
  onClose: () => void;
  onSubmit: (payload: CreatePoiLandmarkInput) => void;
}) {
  const [form, setForm] = useState<PoiFormState>(() =>
    toInitialFormState(editingPoi, initialCoords),
  );
  const [unlockSlugEdit, setUnlockSlugEdit] = useState(false);
  const [validationError, setValidationError] = useState<string | null>(null);

  const numericLat = Number(form.lat);
  const numericLng = Number(form.lng);
  const safeMapLat =
    Number.isFinite(numericLat) && numericLat >= -90 && numericLat <= 90
      ? numericLat
      : 21.0288;
  const safeMapLng =
    Number.isFinite(numericLng) && numericLng >= -180 && numericLng <= 180
      ? numericLng
      : 105.8525;

  const autoSlugPreview = slugifyVietnamese(form.name);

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

    const trimmedSlug = form.slug.trim();
    const shouldSendSlug = editingPoi
      ? unlockSlugEdit && trimmedSlug && trimmedSlug !== editingPoi.slug
      : Boolean(trimmedSlug);

    const trimmedCategory = form.category.trim();
    if (!trimmedCategory) {
      setValidationError("Vui lòng chọn hoặc nhập nhóm danh mục.");
      return;
    }

    onSubmit({
      name: trimmedName,
      ...(shouldSendSlug ? { slug: trimmedSlug } : {}),
      category: trimmedCategory,
      status: form.status,
      address: form.address.trim() || null,
      lat: roundCoordinate6(lat),
      lng: roundCoordinate6(lng),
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
          Nhập thông tin và kéo-thả ghim trên bản đồ để đặt đúng cổng
          vào ô tô; bấm Kiểm tra Snap trước khi lưu.
        </DialogDescription>
      </DialogHeader>

      {validationError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {validationError}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.25fr)] gap-5 items-start">
        {/* Cột trái: Form thông tin */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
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
            <div className="flex items-center justify-between mb-1.5">
              <label
                htmlFor="poi-slug"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600"
              >
                Slug {editingPoi ? "(Định danh)" : "(Tùy chọn — tự sinh nếu trống)"}
              </label>
              {editingPoi && (
                <button
                  type="button"
                  onClick={() => setUnlockSlugEdit((prev) => !prev)}
                  className="inline-flex items-center gap-1 text-[11px] font-medium text-slate-500 hover:text-slate-800 cursor-pointer"
                >
                  {unlockSlugEdit ? (
                    <>
                      <Unlock size={11} aria-hidden="true" />
                      Khóa lại
                    </>
                  ) : (
                    <>
                      <Lock size={11} aria-hidden="true" />
                      Mở sửa slug
                    </>
                  )}
                </button>
              )}
            </div>
            <input
              id="poi-slug"
              type="text"
              maxLength={180}
              disabled={Boolean(editingPoi && !unlockSlugEdit)}
              placeholder={
                autoSlugPreview || "tu-dong-tao-khong-dau-tu-ten-dia-diem"
              }
              value={form.slug}
              onChange={(event) =>
                setForm((prev) => ({ ...prev, slug: event.target.value }))
              }
              className={`${adminInputClass} font-mono text-xs`}
            />
          </div>

          <div>
            <label htmlFor="poi-category" className={adminLabelClass}>
              Nhóm danh mục *
            </label>
            <PresetOrCustomSelect
              id="poi-category"
              value={form.category}
              presets={POI_CATEGORIES}
              required
              maxLength={80}
              customPlaceholder="VD: Khu công nghệ cao..."
              selectClassName={adminInputClass}
              inputClassName={adminInputClass}
              onChange={(nextCategory) =>
                setForm((prev) => ({ ...prev, category: nextCategory }))
              }
            />
          </div>

          <div>
            <label htmlFor="poi-status" className={adminLabelClass}>
              Trạng thái vận hành *
            </label>
            <select
              id="poi-status"
              value={form.status}
              onChange={(event) =>
                setForm((prev) => ({
                  ...prev,
                  status: event.target.value as PoiOperationalStatus,
                }))
              }
              className={adminInputClass}
            >
              {POI_OPERATIONAL_STATUSES.map((statusKey) => (
                <option key={statusKey} value={statusKey}>
                  {POI_STATUS_META[statusKey].label}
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
              placeholder="Số nhà, đường, phường/xã..."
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
                  Luôn xuất hiện trong gợi ý cho mọi dự án kể cả khi vượt bán
                  kính mặc định (VD: Sân bay Nội Bài, Hồ Hoàn Kiếm).
                </span>
              </span>
            </label>
          </div>
        </div>

        {/* Cột phải: Bản đồ vệ tinh + Snap Check */}
        <PoiCoordinatePickerMap
          lat={safeMapLat}
          lng={safeMapLng}
          address={form.address}
          excludeId={editingPoi?.id}
          existingPois={existingPois}
          onCoordinatesChange={(nextLat, nextLng) =>
            setForm((prev) => ({
              ...prev,
              lat: String(nextLat),
              lng: String(nextLng),
            }))
          }
        />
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
  initialCoords?: { lat: number; lng: number } | null;
  existingPois?: readonly PoiLandmark[];
  isPending: boolean;
  onOpenChange: (nextOpen: boolean) => void;
  onClose: () => void;
  onSubmit: (payload: CreatePoiLandmarkInput) => void;
}

export function PoiEditorDialog({
  open,
  editingPoi,
  initialCoords,
  existingPois = [],
  isPending,
  onOpenChange,
  onClose,
  onSubmit,
}: PoiEditorDialogProps) {
  const formKey = editingPoi
    ? editingPoi.id
    : initialCoords
      ? `new:${initialCoords.lat}:${initialCoords.lng}`
      : "new";

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white p-6 sm:max-w-5xl max-h-[92vh] overflow-y-auto">
        {open && (
          <PoiFormDialogContent
            key={formKey}
            editingPoi={editingPoi}
            initialCoords={initialCoords}
            existingPois={existingPois}
            isPending={isPending}
            onClose={onClose}
            onSubmit={onSubmit}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
