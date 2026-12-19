import { useState } from "react";

import {
  adminCompactLabelClass,
  adminSubtleInputClass,
} from "@/components/admin/form-styles";
import type { ProjectCompletenessIssue } from "@/features/projects/completeness";
import type {
  LegalDossier,
  ProjectProductType,
  SalesStatus,
} from "@/features/projects/schemas";
import {
  MAX_PROJECT_TAGS,
  normalizeProjectTags,
  PROJECT_LIFESTYLE_TAG_GROUPS,
} from "@/features/projects/tags";
import { cn } from "@/lib/utils";

import { LegalDossierEditor } from "./quality/LegalDossierEditor";
import { LifestyleTagSelector } from "./quality/LifestyleTagSelector";
import { ProjectQualitySection } from "./quality/ProjectQualitySection";

export interface ProjectQualityDraft {
  description: string;
  location: string;
  productType: ProjectProductType;
  priceRange: string;
  minPriceBillion: string;
  maxPriceBillion: string;
  photoTakenAt: string;
  priceAsOf: string;
  salesStatus: SalesStatus;
  handoverTime: string;
  legalStatus: string;
  legalSourceUrl: string;
  legalCheckedAt: string;
  legalDossier: LegalDossier | null;
  expectedYield: string;
  yieldAssumptions: string;
  analystName: string;
  reviewerName: string;
  pros: string;
  cons: string;
  notSuitableFor: string;
  investmentTarget: string;
  commercialDisclosure: string;
  imageRightsConfirmed: boolean;
  seoTitle: string;
  seoDescription: string;
  featured: boolean;
  sortOrder: number;
  features: string;
  tags: string[];
}

interface ProjectQualityEditorProps {
  value: ProjectQualityDraft;
  issues: ProjectCompletenessIssue[];
  onChange: (patch: Partial<ProjectQualityDraft>) => void;
}

const inputClass = `mt-1.5 ${adminSubtleInputClass}`;
const labelClass = adminCompactLabelClass;

export function ProjectQualityEditor({
  value,
  issues,
  onChange,
}: ProjectQualityEditorProps) {
  const [sections, setSections] = useState({
    overview: true,
    legal: true,
    assessment: true,
    seoAndDisplay: false,
  });

  const toggleSection = (key: keyof typeof sections) => {
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const handleAddCustomTag = (rawTag: string): boolean => {
    const cleaned = rawTag.trim().replace(/\s+/g, " ");
    const current = normalizeProjectTags(value.tags);
    if (!cleaned || current.length >= MAX_PROJECT_TAGS) return false;
    onChange({ tags: normalizeProjectTags([...current, cleaned]) });
    return true;
  };

  return (
    <div className="space-y-5" aria-labelledby="quality-editor-heading">
      <div className="rounded-2xl border border-slate-200 bg-white p-6 shadow-sm space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h3
              id="quality-editor-heading"
              className="font-bold text-slate-800 text-base"
            >
              Chất lượng xuất bản &amp; Hồ sơ thẩm định
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-slate-500">
              Backend sẽ chặn Published nếu còn mục bắt buộc. Dữ liệu thiếu cũng
              khiến trang project bị noindex và bị loại khỏi sitemap.
            </p>
          </div>
          <div className="flex flex-wrap gap-1.5">
            {(
              [
                ["overview", "Tổng quan & Giá"],
                ["legal", "Pháp lý 6 mốc"],
                ["assessment", "2 chiều & Rủi ro"],
                ["seoAndDisplay", "SEO & Danh mục"],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                onClick={() =>
                  setSections((prev) => ({ ...prev, [key]: true }))
                }
                className={cn(
                  "rounded-lg border px-2.5 py-1 text-[11px] font-semibold transition-colors cursor-pointer",
                  sections[key]
                    ? "border-[#1F3A32] bg-[#EDF3F0] text-[#1F3A32]"
                    : "border-slate-200 bg-slate-50 text-slate-600 hover:bg-slate-100",
                )}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div
          className={
            issues.length > 0
              ? "rounded-xl border border-amber-200 bg-amber-50 p-4"
              : "rounded-xl border border-emerald-200 bg-emerald-50 p-4"
          }
        >
          <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
            {issues.length > 0
              ? `Còn thiếu ${issues.length} mục`
              : "Đủ dữ liệu cho quality gate"}
          </p>
          {issues.length > 0 && (
            <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-amber-900">
              {issues.map((issue) => (
                <li key={issue.field}>{issue.label}</li>
              ))}
            </ul>
          )}
        </div>
      </div>

      <ProjectQualitySection
        title="1. Mô tả nguyên bản, Vị trí & Khung giá"
        description="Thông tin cốt lõi hiển thị ở đầu trang hồ sơ, bộ lọc ngân sách và bản đồ."
        open={sections.overview}
        onToggle={() => toggleSection("overview")}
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
          tagGroups={PROJECT_LIFESTYLE_TAG_GROUPS}
          onChangeTags={(tags) => onChange({ tags })}
          onAddCustomTag={handleAddCustomTag}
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
            <label htmlFor="project-product-type" className={labelClass}>
              Phân loại sản phẩm
            </label>
            <select
              id="project-product-type"
              value={value.productType}
              onChange={(event) =>
                onChange({ productType: event.target.value as ProjectProductType })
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
              onChange={(event) =>
                onChange({ handoverTime: event.target.value })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="project-photo-taken-at" className={labelClass}>
              Tem thời điểm ảnh thực địa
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
        </div>
      </ProjectQualitySection>

      <ProjectQualitySection
        title="2. Pháp lý & Hồ sơ 6 cột mốc kiểm chứng"
        description="Nguồn pháp lý gốc, ngày đối chiếu và từng cột mốc văn bản / minh chứng R2."
        open={sections.legal}
        onToggle={() => toggleSection("legal")}
      >
        <div>
          <label htmlFor="project-legal-status" className={labelClass}>
            Tình trạng pháp lý (tóm tắt)
          </label>
          <textarea
            id="project-legal-status"
            value={value.legalStatus}
            onChange={(event) => onChange({ legalStatus: event.target.value })}
            rows={3}
            className={inputClass}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="project-legal-source" className={labelClass}>
              URL nguồn pháp lý
            </label>
            <input
              id="project-legal-source"
              type="url"
              value={value.legalSourceUrl}
              onChange={(event) =>
                onChange({ legalSourceUrl: event.target.value })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="project-legal-checked" className={labelClass}>
              Pháp lý kiểm tra ngày
            </label>
            <input
              id="project-legal-checked"
              type="date"
              value={value.legalCheckedAt}
              onChange={(event) =>
                onChange({ legalCheckedAt: event.target.value })
              }
              className={inputClass}
            />
          </div>
        </div>

        <LegalDossierEditor
          dossier={value.legalDossier}
          onChange={(legalDossier) => onChange({ legalDossier })}
        />
      </ProjectQualitySection>

      <ProjectQualitySection
        title="3. Thẩm định 2 chiều, Lợi suất & Minh bạch"
        description="Ưu/nhược điểm, cảnh báo không phù hợp, giả định lợi suất và thông tin người kiểm duyệt."
        open={sections.assessment}
        onToggle={() => toggleSection("assessment")}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="project-yield" className={labelClass}>
              Lợi suất công bố (nếu có)
            </label>
            <input
              id="project-yield"
              value={value.expectedYield}
              onChange={(event) =>
                onChange({ expectedYield: event.target.value })
              }
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="project-target" className={labelClass}>
              Đối tượng / mục tiêu phù hợp
            </label>
            <input
              id="project-target"
              value={value.investmentTarget}
              onChange={(event) =>
                onChange({ investmentTarget: event.target.value })
              }
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="project-yield-assumptions" className={labelClass}>
            Giả định và giới hạn lợi suất
          </label>
          <textarea
            id="project-yield-assumptions"
            value={value.yieldAssumptions}
            onChange={(event) =>
              onChange({ yieldAssumptions: event.target.value })
            }
            rows={4}
            className={inputClass}
            placeholder="Nếu chưa đủ dữ liệu, ghi rõ chưa đủ dữ liệu và lý do."
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="project-pros" className={labelClass}>
              Ưu điểm — mỗi dòng một ý
            </label>
            <textarea
              id="project-pros"
              value={value.pros}
              onChange={(event) => onChange({ pros: event.target.value })}
              rows={5}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="project-cons" className={labelClass}>
              Rủi ro — mỗi dòng một ý
            </label>
            <textarea
              id="project-cons"
              value={value.cons}
              onChange={(event) => onChange({ cons: event.target.value })}
              rows={5}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="project-not-suitable" className={labelClass}>
            Đối tượng KHÔNG phù hợp (notSuitableFor) — mỗi dòng một ý
          </label>
          <textarea
            id="project-not-suitable"
            value={value.notSuitableFor}
            onChange={(event) =>
              onChange({ notSuitableFor: event.target.value })
            }
            rows={3}
            placeholder={"Nhà đầu tư kỳ vọng lướt sóng ngắn hạn dưới 6 tháng\nKhách hàng phụ thuộc đòn bẩy 100% khi thu nhập không ổn định"}
            className={inputClass}
          />
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="project-analyst" className={labelClass}>
              Người phân tích
            </label>
            <input
              id="project-analyst"
              value={value.analystName}
              onChange={(event) => onChange({ analystName: event.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="project-reviewer" className={labelClass}>
              Người kiểm duyệt
            </label>
            <input
              id="project-reviewer"
              value={value.reviewerName}
              onChange={(event) =>
                onChange({ reviewerName: event.target.value })
              }
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="project-disclosure" className={labelClass}>
            Công bố quan hệ thương mại / xung đột lợi ích
          </label>
          <textarea
            id="project-disclosure"
            value={value.commercialDisclosure}
            onChange={(event) =>
              onChange({ commercialDisclosure: event.target.value })
            }
            rows={4}
            className={inputClass}
          />
        </div>

        <label className="flex items-start gap-3 rounded-xl border border-slate-200 bg-slate-50/60 p-4 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={value.imageRightsConfirmed}
            onChange={(event) =>
              onChange({ imageRightsConfirmed: event.target.checked })
            }
            className="mt-1 h-4 w-4 rounded border-slate-300 accent-[#1F3A32]"
          />
          <span>
            Tôi xác nhận website có quyền sử dụng ảnh đại diện này trong nội dung
            và social preview.
          </span>
        </label>
      </ProjectQualitySection>

      <ProjectQualitySection
        title="4. SEO, Thứ tự hiển thị & Giá trị độc bản"
        description="Metadata tìm kiếm, ưu tiên ghim trang chủ/danh mục và các điểm nhấn đặc trưng."
        open={sections.seoAndDisplay}
        onToggle={() => toggleSection("seoAndDisplay")}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="project-seo-title" className={labelClass}>
              SEO title tùy chọn
            </label>
            <input
              id="project-seo-title"
              value={value.seoTitle}
              onChange={(event) => onChange({ seoTitle: event.target.value })}
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="project-sort-order" className={labelClass}>
              Thứ tự hiển thị (số nhỏ ưu tiên trước)
            </label>
            <input
              id="project-sort-order"
              type="number"
              min={0}
              max={100000}
              value={value.sortOrder}
              onChange={(event) => {
                const parsed = Number.parseInt(event.target.value, 10);
                onChange({
                  sortOrder: Number.isNaN(parsed) ? 0 : Math.max(0, parsed),
                });
              }}
              className={inputClass}
            />
          </div>
        </div>

        <div>
          <label htmlFor="project-seo-description" className={labelClass}>
            SEO description tùy chọn
          </label>
          <textarea
            id="project-seo-description"
            value={value.seoDescription}
            onChange={(event) =>
              onChange({ seoDescription: event.target.value })
            }
            rows={3}
            className={inputClass}
          />
        </div>

        <label className="flex items-center gap-2.5 rounded-xl border border-slate-200 bg-slate-50/60 p-3.5 text-sm text-slate-700 cursor-pointer">
          <input
            type="checkbox"
            checked={value.featured}
            onChange={(event) => onChange({ featured: event.target.checked })}
            className="h-4 w-4 rounded border-slate-300 accent-[#1F3A32]"
          />
          <span>Hiển thị nổi bật trên Trang chủ</span>
        </label>

        <div>
          <label htmlFor="project-features" className={labelClass}>
            Giá trị độc bản (features) — mỗi dòng một ý
          </label>
          <textarea
            id="project-features"
            value={value.features}
            onChange={(event) => onChange({ features: event.target.value })}
            rows={4}
            placeholder={"Sảnh thang máy riêng cho từng căn hộ\nBể bơi vô cực nước ấm trên cao"}
            className={inputClass}
          />
        </div>
      </ProjectQualitySection>
    </div>
  );
}
