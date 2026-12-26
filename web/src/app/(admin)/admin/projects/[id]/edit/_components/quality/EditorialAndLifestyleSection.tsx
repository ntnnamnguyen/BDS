"use client";

import {
  adminCompactLabelClass,
  adminSubtleInputClass,
} from "@/components/admin/form-styles";
import { HANOI_AREA_GROUPS } from "@/features/projects/areas";
import type {
  ProjectProductType,
  SalesStatus,
} from "@/features/projects/schemas";
import type { PROJECT_LIFESTYLE_TAG_GROUPS } from "@/features/projects/tags";

import { LifestyleTagSelector } from "./LifestyleTagSelector";
import { ProjectQualitySection } from "./ProjectQualitySection";

export interface EditorialAndLifestyleValues {
  description: string;
  location: string;
  areaKey: string;
  productType: ProjectProductType;
  priceRange: string;
  minPriceBillion: string;
  maxPriceBillion: string;
  photoTakenAt: string;
  priceAsOf: string;
  salesStatus: SalesStatus;
  handoverTime: string;
  tags: string[];
}

interface EditorialAndLifestyleSectionProps {
  value: EditorialAndLifestyleValues;
  tagGroups: typeof PROJECT_LIFESTYLE_TAG_GROUPS;
  open: boolean;
  onToggle: () => void;
  onChange: (patch: Partial<EditorialAndLifestyleValues>) => void;
  onAddCustomTag: (rawTag: string) => boolean;
}

const inputClass = `mt-1.5 ${adminSubtleInputClass}`;
const labelClass = adminCompactLabelClass;

export function EditorialAndLifestyleSection({
  value,
  tagGroups,
  open,
  onToggle,
  onChange,
  onAddCustomTag,
}: EditorialAndLifestyleSectionProps) {
  return (
    <ProjectQualitySection
      title="1. Mô tả nguyên bản, Vị trí & Khung giá"
      description="Thông tin cốt lõi hiển thị ở đầu trang hồ sơ, bộ lọc ngân sách và bản đồ."
      open={open}
      onToggle={onToggle}
    >
      <div>
        <label htmlFor="project-description" className={labelClass}>
          Mô tả nguyên bản (&ge; 80 ký tự)
        </label>
        <textarea
          id="project-description"
          value={value.description}
          onChange={(event) => onChange({ description: event.target.value })}
          rows={5}
          className={inputClass}
        />
      </div>

      <LifestyleTagSelector
        tags={value.tags}
        tagGroups={tagGroups}
        onChangeTags={(tags) => onChange({ tags })}
        onAddCustomTag={onAddCustomTag}
      />

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="project-location" className={labelClass}>
            Địa điểm
          </label>
          <input
            id="project-location"
            value={value.location}
            onChange={(event) => onChange({ location: event.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="project-area-key" className={labelClass}>
            Khu vực chuẩn hóa (lọc &amp; bản đồ Hà Nội)
          </label>
          <select
            id="project-area-key"
            value={value.areaKey}
            onChange={(event) => onChange({ areaKey: event.target.value })}
            className={inputClass}
          >
            <option value="">— Tự nhận diện theo địa điểm —</option>
            {HANOI_AREA_GROUPS.map((group) => (
              <optgroup key={group.id} label={group.label}>
                {group.areas.map((area) => (
                  <option key={area.key} value={area.key}>
                    {area.label}
                  </option>
                ))}
              </optgroup>
            ))}
          </select>
        </div>
        <div>
          <label htmlFor="project-product-type" className={labelClass}>
            Phân loại sản phẩm
          </label>
          <select
            id="project-product-type"
            value={value.productType}
            onChange={(event) =>
              onChange({
                productType: event.target.value as ProjectProductType,
              })
            }
            className={inputClass}
          >
            <option value="APARTMENT">Căn hộ cao tầng</option>
            <option value="LOW_RISE">Thấp tầng &amp; Biệt thự</option>
          </select>
        </div>
        <div>
          <label htmlFor="project-sales-status" className={labelClass}>
            Trạng thái bán hàng
          </label>
          <select
            id="project-sales-status"
            value={value.salesStatus}
            onChange={(event) =>
              onChange({ salesStatus: event.target.value as SalesStatus })
            }
            className={inputClass}
          >
            <option value="OPEN_FOR_SALE">Đang mở bán</option>
            <option value="COMING_SOON">Sắp ra mắt</option>
            <option value="HANDED_OVER">Đã bàn giao</option>
          </select>
        </div>
        <div>
          <label htmlFor="project-handover-time" className={labelClass}>
            Thời điểm bàn giao (tuỳ chọn)
          </label>
          <input
            id="project-handover-time"
            value={value.handoverTime}
            placeholder="VD: T8/2028, Q4/2027"
            onChange={(event) => onChange({ handoverTime: event.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="project-photo-taken-at" className={labelClass}>
            Thời điểm cập nhật hình ảnh / giỏ hàng
          </label>
          <input
            id="project-photo-taken-at"
            value={value.photoTakenAt}
            placeholder="VD: T12/2026"
            onChange={(event) => onChange({ photoTakenAt: event.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="project-price-range" className={labelClass}>
            Khoảng / trạng thái giá (hiển thị)
          </label>
          <input
            id="project-price-range"
            value={value.priceRange}
            placeholder="VD chung cư: 3,2 – 11,5 tỷ (82 – 105 tr/m²) · thấp tầng: 62 – 98 tỷ (Đất + Xây)"
            onChange={(event) => onChange({ priceRange: event.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="project-price-as-of" className={labelClass}>
            Giá kiểm tra ngày
          </label>
          <input
            id="project-price-as-of"
            type="date"
            value={value.priceAsOf}
            onChange={(event) => onChange({ priceAsOf: event.target.value })}
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="project-min-price-billion" className={labelClass}>
            Ngân sách tối thiểu (Tỷ VNĐ — phục vụ lọc)
          </label>
          <input
            id="project-min-price-billion"
            type="number"
            step="0.1"
            min="0"
            value={value.minPriceBillion}
            placeholder="VD: 18.5"
            onChange={(event) =>
              onChange({ minPriceBillion: event.target.value })
            }
            className={inputClass}
          />
        </div>
        <div>
          <label htmlFor="project-max-price-billion" className={labelClass}>
            Ngân sách tối đa (Tỷ VNĐ — phục vụ lọc)
          </label>
          <input
            id="project-max-price-billion"
            type="number"
            step="0.1"
            min="0"
            value={value.maxPriceBillion}
            placeholder="VD: 32"
            onChange={(event) =>
              onChange({ maxPriceBillion: event.target.value })
            }
            className={inputClass}
          />
        </div>
        <p className="text-[11px] text-slate-500 md:col-span-2">
          Nhập theo rổ căn phổ thông (Studio / 1PN–3PN), loại trừ ngoại lệ
          Penthouse / Sky Villa để bộ lọc ngân sách trên /projects chính xác.
        </p>
      </div>
    </ProjectQualitySection>
  );
}
