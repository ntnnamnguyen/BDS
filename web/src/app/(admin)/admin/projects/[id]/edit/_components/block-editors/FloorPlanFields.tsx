"use client";

import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";

import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";
import { normalizeFloorPlanZones } from "@/features/projects/floor-plan";
import type {
  FloorPlanBlockData,
  FloorPlanTower,
  FloorPlanZone,
} from "@/features/projects/schemas";

import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "./styles";

let floorPlanDraftCounter = 0;
function createFloorPlanDraftId(prefix: string): string {
  floorPlanDraftCounter += 1;
  return `${prefix}-${floorPlanDraftCounter}`;
}

export function FloorPlanFields({
  data,
  onChange,
}: {
  data: FloorPlanBlockData;
  onChange: (next: FloorPlanBlockData) => void;
}) {
  const zones = normalizeFloorPlanZones(data);
  const [selectedZoneIdx, setSelectedZoneIdx] = useState(0);
  const [selectedTowerIdx, setSelectedTowerIdx] = useState(0);

  const safeZoneIdx = selectedZoneIdx < zones.length ? selectedZoneIdx : 0;
  const currentZone = zones[safeZoneIdx];
  const towers = currentZone?.towers ?? [];
  const safeTowerIdx = selectedTowerIdx < towers.length ? selectedTowerIdx : 0;
  const currentTower = towers[safeTowerIdx];

  const commitZones = (nextZones: FloorPlanZone[]) => {
    onChange({
      ...data,
      zones: nextZones,
      tabs: [],
    });
  };

  const updateZone = (
    zoneIdx: number,
    updater: (zone: FloorPlanZone) => FloorPlanZone,
  ) => {
    const nextZones = [...zones];
    const target = nextZones[zoneIdx];
    if (!target) return;
    nextZones[zoneIdx] = updater(target);
    commitZones(nextZones);
  };

  const updateTower = (
    zoneIdx: number,
    towerIdx: number,
    updater: (tower: FloorPlanTower) => FloorPlanTower,
  ) => {
    updateZone(zoneIdx, (zone) => {
      const nextTowers = [...zone.towers];
      const target = nextTowers[towerIdx];
      if (!target) return zone;
      nextTowers[towerIdx] = updater(target);
      return { ...zone, towers: nextTowers };
    });
  };

  return (
    <div className="space-y-6">
      {/* Thông tin chung toàn block + Tổng mặt bằng */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div>
            <label className={labelClass}>Nhãn phụ (Tagline)</label>
            <input
              type="text"
              value={data.tagline ?? ""}
              placeholder="Quy hoạch & Mặt bằng kiến trúc"
              onChange={(e) => onChange({ ...data, tagline: e.target.value })}
              className={inputClass}
            />
          </div>
          <div className="md:col-span-2">
            <label className={labelClass}>Tiêu đề chính (Heading)</label>
            <input
              type="text"
              value={data.heading}
              onChange={(e) => onChange({ ...data, heading: e.target.value })}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label className={labelClass}>Mô tả tổng quan mặt bằng</label>
          <input
            type="text"
            value={data.description}
            onChange={(e) => onChange({ ...data, description: e.target.value })}
            className={inputClass}
          />
        </div>

        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-start">
          <div className="md:col-span-7">
            <label className={labelClass}>
              Ảnh Mặt bằng tổng thể toàn dự án (tùy chọn)
            </label>
            <MediaPickerInput
              value={data.masterPlanImage?.src ?? ""}
              folder="floor-plans"
              onChange={(url) => {
                if (!url.trim()) {
                  const next = { ...data };
                  delete next.masterPlanImage;
                  onChange(next);
                  return;
                }
                const existingCaption = data.masterPlanImage?.caption;
                onChange({
                  ...data,
                  masterPlanImage: {
                    src: url,
                    alt:
                      data.masterPlanImage?.alt ||
                      `Tổng mặt bằng ${data.heading}`,
                    ...(existingCaption ? { caption: existingCaption } : {}),
                  },
                });
              }}
            />
          </div>
          <div className="md:col-span-5">
            <label className={labelClass}>Chú thích tổng mặt bằng</label>
            <input
              type="text"
              value={data.masterPlanImage?.caption ?? ""}
              placeholder="Sơ đồ phân bố các phân khu và tòa tháp"
              disabled={!data.masterPlanImage?.src}
              onChange={(e) => {
                if (!data.masterPlanImage) return;
                onChange({
                  ...data,
                  masterPlanImage: {
                    ...data.masterPlanImage,
                    caption: e.target.value,
                  },
                });
              }}
              className={inputClass}
            />
          </div>
        </div>
      </div>

      {/* Cấp 1: Quản lý Phân khu / Khu */}
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h4 className="text-xs font-bold uppercase tracking-wider text-[#1F3A32]">
              Cấp 1 — Phân khu / Khu quy hoạch ({zones.length})
            </h4>
            <p className="text-[11px] text-slate-500">
              Nếu dự án chỉ có 1 khu chung (nhiều tòa), chỉ cần giữ 1 phân khu —
              trang công khai sẽ tự ẩn thanh chọn khu và hiện thẳng các Tòa.
            </p>
          </div>
          <button
            type="button"
            onClick={() => {
              const stamp = createFloorPlanDraftId("z");
              const nextZones: FloorPlanZone[] = [
                ...zones,
                {
                  id: `zone-${stamp}`,
                  name: `Phân khu ${zones.length + 1}`,
                  zoneType: "Cao tầng",
                  summary: "",
                  towers: [
                    {
                      id: `tower-${stamp}`,
                      shortCode: "TÒA MỚI",
                      name: "Tòa điển hình",
                      plans: [
                        {
                          id: `plan-${stamp}`,
                          unitCode: "CH-01",
                          unitType: "2 Phòng ngủ",
                          title: "Căn hộ tiêu chuẩn 2PN",
                          images: [
                            {
                              src: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=1600&auto=format&fit=crop",
                              alt: "Mặt bằng căn hộ",
                            },
                          ],
                          areaNet: "72 m²",
                          areaGross: "80 m²",
                          bedroom: 2,
                          bathroom: 2,
                          direction: "Đông Nam",
                          highlights: ["Thiết kế vuông vắn"],
                        },
                      ],
                    },
                  ],
                },
              ];
              commitZones(nextZones);
              setSelectedZoneIdx(nextZones.length - 1);
              setSelectedTowerIdx(0);
            }}
            className="inline-flex items-center gap-1 rounded-lg bg-[#EDF3F0] px-3 py-1.5 text-xs font-semibold text-[#1F3A32] hover:bg-[#DCEAE3]"
          >
            <Plus size={14} /> Thêm Khu / Phân khu
          </button>
        </div>

        {/* Thanh chuyển nhanh giữa các Phân khu */}
        {zones.length > 0 && (
          <div className="flex flex-wrap gap-2 border-b border-slate-200 pb-3">
            {zones.map((zone, zIdx) => {
              const active = zIdx === safeZoneIdx;
              return (
                <button
                  key={zone.id || zIdx}
                  type="button"
                  onClick={() => {
                    setSelectedZoneIdx(zIdx);
                    setSelectedTowerIdx(0);
                  }}
                  className={`rounded-lg px-3.5 py-2 text-xs font-semibold transition-colors ${
                    active
                      ? "bg-slate-900 text-white"
                      : "bg-slate-100 text-slate-600 hover:bg-slate-200"
                  }`}
                >
                  {zone.name || `Phân khu #${zIdx + 1}`} ({zone.towers.length}{" "}
                  tòa/khu)
                </button>
              );
            })}
          </div>
        )}

        {/* Chi tiết Phân khu đang chọn */}
        {currentZone && (
          <div className="rounded-xl border border-slate-200 bg-white p-4 space-y-5">
            <div className="flex items-start justify-between gap-3">
              <div className="grid flex-1 grid-cols-1 md:grid-cols-12 gap-3">
                <div className="md:col-span-5">
                  <label className={labelClass}>Tên Phân khu / Khu</label>
                  <input
                    type="text"
                    value={currentZone.name}
                    placeholder="VD: Phân khu Cao tầng — The Lake"
                    onChange={(e) =>
                      updateZone(safeZoneIdx, (z) => ({
                        ...z,
                        name: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div className="md:col-span-3">
                  <label className={labelClass}>Loại hình khu</label>
                  <input
                    type="text"
                    value={currentZone.zoneType ?? ""}
                    placeholder="Cao tầng / Thấp tầng"
                    onChange={(e) =>
                      updateZone(safeZoneIdx, (z) => ({
                        ...z,
                        zoneType: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <div className="md:col-span-4">
                  <label className={labelClass}>Mô tả ngắn phân khu</label>
                  <input
                    type="text"
                    value={currentZone.summary ?? ""}
                    placeholder="Quy mô, vị trí hoặc định vị phân khu"
                    onChange={(e) =>
                      updateZone(safeZoneIdx, (z) => ({
                        ...z,
                        summary: e.target.value,
                      }))
                    }
                    className={inputClass}
                  />
                </div>
              </div>

              {zones.length > 1 && (
                <button
                  type="button"
                  title="Xóa phân khu này"
                  onClick={() => {
                    const nextZones = zones.filter((_, i) => i !== safeZoneIdx);
                    commitZones(nextZones);
                    setSelectedZoneIdx(Math.max(0, safeZoneIdx - 1));
                    setSelectedTowerIdx(0);
                  }}
                  className="mt-5 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                >
                  <Trash2 size={16} />
                </button>
              )}
            </div>

            <div>
              <label className={labelClass}>
                Ảnh tổng mặt bằng riêng của Phân khu này (tùy chọn)
              </label>
              <MediaPickerInput
                value={currentZone.masterPlanImage?.src ?? ""}
                folder="floor-plans"
                onChange={(url) =>
                  updateZone(safeZoneIdx, (z) => {
                    if (!url.trim()) {
                      const nextZone = { ...z };
                      delete nextZone.masterPlanImage;
                      return nextZone;
                    }
                    const existingCaption = z.masterPlanImage?.caption;
                    return {
                      ...z,
                      masterPlanImage: {
                        src: url,
                        alt:
                          z.masterPlanImage?.alt ||
                          `Tổng mặt bằng ${z.name}`,
                        ...(existingCaption
                          ? { caption: existingCaption }
                          : {}),
                      },
                    };
                  })
                }
              />
            </div>

            {/* Cấp 2: Các Tòa / Tiểu khu trong Phân khu */}
            <div className="border-t border-slate-200 pt-4 space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h5 className="text-xs font-bold uppercase tracking-wider text-amber-700">
                  Cấp 2 — Các Tòa / Tiểu khu thuộc {currentZone.name} (
                  {towers.length})
                </h5>
                <button
                  type="button"
                  onClick={() => {
                    const stamp = createFloorPlanDraftId("t");
                    const nextIndex = towers.length + 1;
                    updateZone(safeZoneIdx, (z) => ({
                      ...z,
                      towers: [
                        ...z.towers,
                        {
                          id: `tower-${stamp}`,
                          shortCode: `TÒA ${nextIndex}`,
                          name: `Tòa ${nextIndex}`,
                          floors: "30 tầng nổi",
                          unitsPerFloor: "8 căn / sàn",
                          plans: [
                            {
                              id: `plan-${stamp}`,
                              unitCode: `T${nextIndex}-01`,
                              unitType: "2 Phòng ngủ",
                              title: "Căn hộ tiêu chuẩn 2PN",
                              images: [
                                {
                                  src: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=1600&auto=format&fit=crop",
                                  alt: "Mặt bằng căn hộ",
                                },
                              ],
                              areaNet: "70 m²",
                              areaGross: "77 m²",
                              bedroom: 2,
                              bathroom: 2,
                              direction: "Đông Nam",
                              highlights: ["Logia thông thoáng"],
                            },
                          ],
                        },
                      ],
                    }));
                    setSelectedTowerIdx(towers.length);
                  }}
                  className="inline-flex items-center gap-1 rounded-lg bg-amber-50 px-3 py-1.5 text-xs font-semibold text-amber-800 hover:bg-amber-100"
                >
                  <Plus size={14} /> Thêm Tòa / Tiểu khu
                </button>
              </div>

              {/* Tabs chọn Tòa */}
              {towers.length > 0 && (
                <div className="flex flex-wrap gap-2">
                  {towers.map((tower, tIdx) => {
                    const active = tIdx === safeTowerIdx;
                    return (
                      <button
                        key={tower.id || tIdx}
                        type="button"
                        onClick={() => setSelectedTowerIdx(tIdx)}
                        className={`rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors ${
                          active
                            ? "border-amber-700 bg-amber-700 text-white"
                            : "border-slate-200 bg-slate-50 text-slate-700 hover:border-amber-400"
                        }`}
                      >
                        {tower.shortCode
                          ? `${tower.shortCode} · ${tower.name}`
                          : tower.name}{" "}
                        ({tower.plans.length})
                      </button>
                    );
                  })}
                </div>
              )}

              {/* Form chi tiết Tòa đang chọn */}
              {currentTower && (
                <div className="rounded-xl border border-amber-200/70 bg-amber-50/25 p-4 space-y-5">
                  <div className="flex items-start justify-between gap-3">
                    <div className="grid flex-1 grid-cols-1 md:grid-cols-12 gap-3">
                      <div className="md:col-span-3">
                        <label className={labelClass}>
                          Mã ngắn (VD: TÒA A, KHU V1)
                        </label>
                        <input
                          type="text"
                          value={currentTower.shortCode ?? ""}
                          placeholder="TÒA A"
                          onChange={(e) =>
                            updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                              ...t,
                              shortCode: e.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div className="md:col-span-4">
                        <label className={labelClass}>
                          Tên Tòa / Tiểu khu / Dãy
                        </label>
                        <input
                          type="text"
                          value={currentTower.name}
                          placeholder="Tòa A — Lakeview Tower"
                          onChange={(e) =>
                            updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                              ...t,
                              name: e.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                      <div className="md:col-span-5">
                        <label className={labelClass}>
                          Mô tả đặc trưng của tòa
                        </label>
                        <input
                          type="text"
                          value={currentTower.summary ?? ""}
                          placeholder="Trực diện mặt hồ, sảnh thang máy riêng..."
                          onChange={(e) =>
                            updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                              ...t,
                              summary: e.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>

                    {towers.length > 1 && (
                      <button
                        type="button"
                        title="Xóa tòa/tiểu khu này"
                        onClick={() => {
                          updateZone(safeZoneIdx, (z) => ({
                            ...z,
                            towers: z.towers.filter(
                              (_, i) => i !== safeTowerIdx,
                            ),
                          }));
                          setSelectedTowerIdx(Math.max(0, safeTowerIdx - 1));
                        }}
                        className="mt-5 rounded-lg p-2 text-slate-400 hover:bg-red-50 hover:text-red-600"
                      >
                        <Trash2 size={16} />
                      </button>
                    )}
                  </div>

                  {/* Thông số kỹ thuật của Tòa */}
                  <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-3">
                    <div>
                      <label className={labelClass}>Quy mô tầng</label>
                      <input
                        type="text"
                        value={currentTower.floors ?? ""}
                        placeholder="36 tầng nổi • 3 hầm"
                        onChange={(e) =>
                          updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                            ...t,
                            floors: e.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Mật độ bố trí</label>
                      <input
                        type="text"
                        value={currentTower.unitsPerFloor ?? ""}
                        placeholder="8 căn / sàn (hoặc 18 căn)"
                        onChange={(e) =>
                          updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                            ...t,
                            unitsPerFloor: e.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Thang máy / Giao thông</label>
                      <input
                        type="text"
                        value={currentTower.elevators ?? ""}
                        placeholder="6 thang khách • 1 thang hàng"
                        onChange={(e) =>
                          updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                            ...t,
                            elevators: e.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                    </div>
                    <div>
                      <label className={labelClass}>Tiêu chuẩn / Quỹ căn</label>
                      <input
                        type="text"
                        value={currentTower.handoverStandard ?? ""}
                        placeholder="Liền tường cao cấp"
                        onChange={(e) =>
                          updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                            ...t,
                            handoverStandard: e.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                    </div>
                  </div>

                  {/* Mặt bằng tầng điển hình của Tòa (floorPlates) */}
                  <div className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-600">
                        Mặt bằng tầng điển hình của {currentTower.name} (
                        {currentTower.floorPlates?.length ?? 0})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const stamp = createFloorPlanDraftId("plate");
                          updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                            ...t,
                            floorPlates: [
                              ...(t.floorPlates ?? []),
                              {
                                id: `plate-${stamp}`,
                                label: "Mặt bằng tầng điển hình",
                                floorRange: "Tầng 6 – 28",
                                image: {
                                  src: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
                                  alt: `Mặt bằng tầng ${t.name}`,
                                },
                              },
                            ],
                          }));
                        }}
                        className="inline-flex items-center gap-1 rounded-md bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                      >
                        <Plus size={13} /> Thêm mặt bằng tầng
                      </button>
                    </div>

                    {(currentTower.floorPlates ?? []).map((plate, plateIdx) => (
                      <div
                        key={plate.id || plateIdx}
                        className="grid grid-cols-1 md:grid-cols-12 gap-2.5 items-start rounded-lg border border-slate-100 bg-slate-50 p-3"
                      >
                        <div className="md:col-span-3">
                          <label className={labelClass}>Tên mặt sàn</label>
                          <input
                            type="text"
                            value={plate.label}
                            placeholder="Mặt bằng tầng thấp"
                            onChange={(e) =>
                              updateTower(safeZoneIdx, safeTowerIdx, (t) => {
                                const nextPlates = [...(t.floorPlates ?? [])];
                                nextPlates[plateIdx] = {
                                  ...plate,
                                  label: e.target.value,
                                };
                                return { ...t, floorPlates: nextPlates };
                              })
                            }
                            className={inputClass}
                          />
                        </div>
                        <div className="md:col-span-3">
                          <label className={labelClass}>Khoảng tầng</label>
                          <input
                            type="text"
                            value={plate.floorRange ?? ""}
                            placeholder="Tầng 6 – 24"
                            onChange={(e) =>
                              updateTower(safeZoneIdx, safeTowerIdx, (t) => {
                                const nextPlates = [...(t.floorPlates ?? [])];
                                nextPlates[plateIdx] = {
                                  ...plate,
                                  floorRange: e.target.value,
                                };
                                return { ...t, floorPlates: nextPlates };
                              })
                            }
                            className={inputClass}
                          />
                        </div>
                        <div className="md:col-span-5">
                          <label className={labelClass}>Ảnh bản vẽ mặt sàn</label>
                          <MediaPickerInput
                            value={plate.image.src}
                            folder="floor-plans"
                            onChange={(url) =>
                              updateTower(safeZoneIdx, safeTowerIdx, (t) => {
                                const nextPlates = [...(t.floorPlates ?? [])];
                                nextPlates[plateIdx] = {
                                  ...plate,
                                  image: {
                                    ...plate.image,
                                    src: url,
                                    alt:
                                      plate.image.alt ||
                                      `${plate.label} - ${t.name}`,
                                  },
                                };
                                return { ...t, floorPlates: nextPlates };
                              })
                            }
                          />
                        </div>
                        <div className="md:col-span-1 flex justify-end pt-5">
                          <button
                            type="button"
                            onClick={() =>
                              updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                                ...t,
                                floorPlates: (t.floorPlates ?? []).filter(
                                  (_, i) => i !== plateIdx,
                                ),
                              }))
                            }
                            className="rounded-lg p-2 text-slate-400 hover:text-red-600"
                          >
                            <Trash2 size={15} />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>

                  {/* Danh sách Mặt bằng căn hộ / sản phẩm trong Tòa */}
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-bold uppercase tracking-wider text-slate-700">
                        Mặt bằng căn hộ / sản phẩm thuộc {currentTower.name} (
                        {currentTower.plans.length})
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          const stamp = createFloorPlanDraftId("plan");
                          updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                            ...t,
                            plans: [
                              ...t.plans,
                              {
                                id: `plan-${stamp}`,
                                unitCode: `CH-0${t.plans.length + 1}`,
                                unitType: "2 Phòng ngủ",
                                floorRange: "Tầng 6 – 30",
                                title: "Căn hộ tiêu chuẩn",
                                images: [
                                  {
                                    src: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=1600&auto=format&fit=crop",
                                    alt: "Mặt bằng căn hộ",
                                  },
                                ],
                                areaNet: "75 m²",
                                areaGross: "82 m²",
                                bedroom: 2,
                                bathroom: 2,
                                direction: "Đông Nam",
                                highlights: ["Thiết kế vuông vắn"],
                              },
                            ],
                          }));
                        }}
                        className="inline-flex items-center gap-1 rounded-lg bg-[#1F3A32] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#162B25]"
                      >
                        <Plus size={14} /> Thêm mặt bằng căn
                      </button>
                    </div>

                    {currentTower.plans.map((plan, planIdx) => {
                      const patchPlan = (
                        updater: (
                          current: FloorPlanTower["plans"][number],
                        ) => FloorPlanTower["plans"][number],
                      ) => {
                        updateTower(safeZoneIdx, safeTowerIdx, (t) => {
                          const nextPlans = [...t.plans];
                          const target = nextPlans[planIdx];
                          if (!target) return t;
                          nextPlans[planIdx] = updater(target);
                          return { ...t, plans: nextPlans };
                        });
                      };

                      return (
                        <div
                          key={plan.id || planIdx}
                          className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3"
                        >
                          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 items-end">
                            <div className="sm:col-span-2">
                              <label className={labelClass}>Mã / Trục căn</label>
                              <input
                                type="text"
                                value={plan.unitCode ?? ""}
                                placeholder="A-02"
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    unitCode: e.target.value,
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-4">
                              <label className={labelClass}>Tên mặt bằng</label>
                              <input
                                type="text"
                                value={plan.title}
                                placeholder="Căn góc Suite 3PN"
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    title: e.target.value,
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-3">
                              <label className={labelClass}>Nhóm loại hình</label>
                              <input
                                type="text"
                                value={plan.unitType ?? ""}
                                placeholder="2 Phòng ngủ / Đơn lập"
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    unitType: e.target.value,
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className={labelClass}>Phạm vi tầng</label>
                              <input
                                type="text"
                                value={plan.floorRange ?? ""}
                                placeholder="Tầng 6 – 30"
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    floorRange: e.target.value,
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-1 flex justify-end">
                              <button
                                type="button"
                                onClick={() =>
                                  updateTower(safeZoneIdx, safeTowerIdx, (t) => ({
                                    ...t,
                                    plans: t.plans.filter(
                                      (_, i) => i !== planIdx,
                                    ),
                                  }))
                                }
                                className="rounded-lg p-2 text-slate-400 hover:text-red-600"
                              >
                                <Trash2 size={15} />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-2 sm:grid-cols-12 gap-2.5">
                            <div className="sm:col-span-2">
                              <label className={labelClass}>
                                DT Thông thủy / Đất
                              </label>
                              <input
                                type="text"
                                value={plan.areaNet}
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    areaNet: e.target.value,
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className={labelClass}>
                                DT Tim tường / Sàn
                              </label>
                              <input
                                type="text"
                                value={plan.areaGross}
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    areaGross: e.target.value,
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className={labelClass}>Số PN</label>
                              <input
                                type="number"
                                min={0}
                                value={plan.bedroom}
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    bedroom: Math.max(
                                      0,
                                      Number.parseInt(e.target.value || "0", 10) ||
                                        0,
                                    ),
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className={labelClass}>Số WC</label>
                              <input
                                type="number"
                                min={0}
                                value={plan.bathroom}
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    bathroom: Math.max(
                                      0,
                                      Number.parseInt(e.target.value || "0", 10) ||
                                        0,
                                    ),
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className={labelClass}>Hướng</label>
                              <input
                                type="text"
                                value={plan.direction}
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    direction: e.target.value,
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                            <div className="sm:col-span-2">
                              <label className={labelClass}>Tầm nhìn</label>
                              <input
                                type="text"
                                value={plan.view ?? ""}
                                placeholder="Trực diện hồ"
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    view: e.target.value,
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                            <div>
                              <label className={labelClass}>
                                Giá ước tính (VNĐ)
                              </label>
                              <input
                                type="number"
                                min={0}
                                step={100_000_000}
                                value={plan.estimatedPrice ?? ""}
                                placeholder="8500000000"
                                onChange={(e) => {
                                  const raw = e.target.value.trim();
                                  const parsed = Number(raw);
                                  patchPlan((p) => {
                                    const next = { ...p };
                                    if (raw === "" || Number.isNaN(parsed)) {
                                      delete next.estimatedPrice;
                                      return next;
                                    }
                                    next.estimatedPrice = Math.max(0, parsed);
                                    return next;
                                  });
                                }}
                                className={inputClass}
                              />
                            </div>
                            <div>
                              <label className={labelClass}>
                                Đơn giá (VNĐ/m²)
                              </label>
                              <input
                                type="number"
                                min={0}
                                step={1_000_000}
                                value={plan.pricePerSqm ?? ""}
                                placeholder="115000000"
                                onChange={(e) => {
                                  const raw = e.target.value.trim();
                                  const parsed = Number(raw);
                                  patchPlan((p) => {
                                    const next = { ...p };
                                    if (raw === "" || Number.isNaN(parsed)) {
                                      delete next.pricePerSqm;
                                      return next;
                                    }
                                    next.pricePerSqm = Math.max(0, parsed);
                                    return next;
                                  });
                                }}
                                className={inputClass}
                              />
                            </div>
                            <div>
                              <label className={labelClass}>
                                Giá thuê dự kiến / tháng (VNĐ)
                              </label>
                              <input
                                type="number"
                                min={0}
                                step={1_000_000}
                                value={plan.estimatedRentMonthly ?? ""}
                                placeholder="32000000"
                                onChange={(e) => {
                                  const raw = e.target.value.trim();
                                  const parsed = Number(raw);
                                  patchPlan((p) => {
                                    const next = { ...p };
                                    if (raw === "" || Number.isNaN(parsed)) {
                                      delete next.estimatedRentMonthly;
                                      return next;
                                    }
                                    next.estimatedRentMonthly = Math.max(
                                      0,
                                      parsed,
                                    );
                                    return next;
                                  });
                                }}
                                className={inputClass}
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                            <div>
                              <label className={labelClass}>
                                Điểm nhấn không gian (mỗi dòng 1 ý)
                              </label>
                              <textarea
                                rows={2}
                                value={(plan.highlights ?? []).join("\n")}
                                placeholder="Sảnh thang máy riêng&#10;Logia dài 6m kết nối phòng khách"
                                onChange={(e) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    highlights: e.target.value
                                      .split("\n")
                                      .map((line) => line.trim())
                                      .filter(Boolean),
                                  }))
                                }
                                className={inputClass}
                              />
                            </div>

                            <div>
                              <label className={labelClass}>
                                Ảnh bản vẽ mặt bằng chính
                              </label>
                              <MediaPickerInput
                                value={plan.images[0]?.src ?? ""}
                                folder="floor-plans"
                                onChange={(url) =>
                                  patchPlan((p) => ({
                                    ...p,
                                    images: [
                                      {
                                        src: url,
                                        alt:
                                          p.images[0]?.alt ||
                                          p.title ||
                                          "Mặt bằng",
                                        caption:
                                          p.images[0]?.caption ||
                                          "Bản vẽ mặt bằng 2D",
                                      },
                                      ...p.images.slice(1),
                                    ],
                                  }))
                                }
                              />
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
