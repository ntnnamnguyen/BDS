import { useState } from "react";

import {
  adminCompactLabelClass,
  adminSubtleInputClass,
} from "@/components/admin/form-styles";
import type { ProjectCompletenessIssue } from "@/features/projects/completeness";
import type { ProjectFaqItem } from "@/features/projects/faq";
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

import { EditorialAndLifestyleSection } from "./quality/EditorialAndLifestyleSection";
import { LegalDossierEditorSection } from "./quality/LegalDossierEditorSection";
import { ProjectFaqEditorSection } from "./quality/ProjectFaqEditorSection";
import { ProjectQualitySection } from "./quality/ProjectQualitySection";
import { RiskAndDisclosureSection } from "./quality/RiskAndDisclosureSection";

export interface ProjectQualityDraft {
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
  faq: ProjectFaqItem[];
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

const SECTION_NAV = [
  ["overview", "Tổng quan & Giá"],
  ["legal", "Pháp lý 6 mốc"],
  ["assessment", "2 chiều & Rủi ro"],
  ["faq", "Hỏi – Đáp"],
  ["seoAndDisplay", "SEO & Danh mục"],
] as const;

export function ProjectQualityEditor({
  value,
  issues,
  onChange,
}: ProjectQualityEditorProps) {
  const [sections, setSections] = useState({
    overview: true,
    legal: true,
    assessment: true,
    faq: value.faq.length > 0,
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
            {SECTION_NAV.map(([key, label]) => (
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

      <EditorialAndLifestyleSection
        value={value}
        tagGroups={PROJECT_LIFESTYLE_TAG_GROUPS}
        open={sections.overview}
        onToggle={() => toggleSection("overview")}
        onChange={onChange}
        onAddCustomTag={handleAddCustomTag}
      />

      <LegalDossierEditorSection
        value={value}
        open={sections.legal}
        onToggle={() => toggleSection("legal")}
        onChange={onChange}
      />

      <RiskAndDisclosureSection
        value={value}
        open={sections.assessment}
        onToggle={() => toggleSection("assessment")}
        onChange={onChange}
      />

      <ProjectFaqEditorSection
        value={value.faq}
        open={sections.faq}
        onToggle={() => toggleSection("faq")}
        onChange={(faq) => onChange({ faq })}
      />

      <ProjectQualitySection
        title="5. SEO, Thứ tự hiển thị & Giá trị độc bản"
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
            Tóm tắt điểm nổi bật cho AI / SEO (features) — tùy chọn, mỗi dòng một ý
          </label>
          <textarea
            id="project-features"
            value={value.features}
            onChange={(event) => onChange({ features: event.target.value })}
            rows={4}
            placeholder={
              "Sảnh thang máy riêng cho từng căn hộ\nBể bơi vô cực nước ấm trên cao"
            }
            className={inputClass}
          />
          <p className="mt-1 text-[11px] text-slate-500">
            Phục vụ /llms.txt và Public MCP; không hiển thị trùng trên trang dự
            án (ưu điểm khách xem nằm ở Đánh giá 2 chiều, thông số kỹ thuật ở
            Tab Tổng quan).
          </p>
        </div>
      </ProjectQualitySection>
    </div>
  );
}
