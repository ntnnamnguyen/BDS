"use client";

import { Globe2, MapPin, Pencil, Trash2 } from "lucide-react";

import { PoiStatusDot } from "@/features/pois/components/PoiStatusDot";
import type { PoiLandmark } from "@/features/pois/schemas";
import {
  POI_STATUS_META,
  resolvePoiCategoryColor,
} from "@/features/pois/visuals";

export interface PoiTableListProps {
  pois: PoiLandmark[];
  hasActiveFilter: boolean;
  canWrite: boolean;
  isPending: boolean;
  onEdit: (poi: PoiLandmark) => void;
  onDelete: (poi: PoiLandmark) => void;
}

export function PoiTableList({
  pois,
  hasActiveFilter,
  canWrite,
  isPending,
  onEdit,
  onDelete,
}: PoiTableListProps) {
  return (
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
          {pois.map((poi) => (
            <tr
              key={poi.id}
              className="hover:bg-slate-50/70 transition-colors"
            >
              <td className="px-6 py-4 align-top">
                <div className="flex flex-wrap items-center gap-2">
                  <PoiStatusDot
                    status={poi.status}
                    color={resolvePoiCategoryColor(poi.category, false)}
                    size={12}
                  />
                  <span className="font-semibold text-slate-900">
                    {poi.name}
                  </span>
                  {poi.status !== "OPERATIONAL" && (
                    <span
                      className={`inline-flex items-center rounded border px-1.5 py-0.5 text-[11px] font-semibold ${POI_STATUS_META[poi.status].adminBadgeClass}`}
                    >
                      {POI_STATUS_META[poi.status].label}
                    </span>
                  )}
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
                <span className="inline-flex items-center gap-1.5 rounded-md bg-slate-100 border border-slate-200 px-2.5 py-1 text-xs font-semibold text-slate-800">
                  <span
                    aria-hidden="true"
                    className="h-2 w-2 rounded-full shrink-0"
                    style={{
                      backgroundColor: resolvePoiCategoryColor(
                        poi.category,
                        false,
                      ),
                    }}
                  />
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
                  <div className="mt-1 text-xs text-slate-500">{poi.note}</div>
                )}
              </td>
              {canWrite && (
                <td className="px-6 py-4 align-top text-right whitespace-nowrap">
                  <div className="inline-flex items-center justify-end gap-1.5">
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => onEdit(poi)}
                      className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50 cursor-pointer"
                    >
                      <Pencil size={13} aria-hidden="true" />
                      Sửa
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => onDelete(poi)}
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

          {pois.length === 0 && (
            <tr>
              <td
                colSpan={canWrite ? 5 : 4}
                className="px-6 py-16 text-center text-slate-400 italic"
              >
                {hasActiveFilter
                  ? "Không tìm thấy địa điểm POI nào khớp với bộ lọc hiện tại."
                  : 'Kho địa điểm đang trống. Nhấn "Thêm địa điểm POI" để tạo mới.'}
              </td>
            </tr>
          )}
        </tbody>
      </table>
    </div>
  );
}
