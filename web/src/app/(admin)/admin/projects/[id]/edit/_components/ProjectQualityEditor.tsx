import { useState } from "react";
import {
  AlertTriangle,
  ChevronDown,
  ChevronUp,
  FileCheck2,
  Plus,
  Trash2,
  X,
} from "lucide-react";

import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";
import type { ProjectCompletenessIssue } from "@/features/projects/completeness";
import {
  createEmptyLegalDossier,
  LEGAL_MILESTONE_DEFINITIONS,
  LEGAL_MILESTONE_STATUS_META,
  normalizeLegalDossier,
} from "@/features/projects/legal-dossier";
import {
  hasLegalMilestoneEvidence,
  LEGAL_MILESTONE_STATUSES,
  type LegalDossier,
  type LegalMilestone,
  type LegalMilestoneStatus,
  type ProjectProductType,
  type SalesStatus,
} from "@/features/projects/schemas";
import {
  MAX_PROJECT_TAG_LENGTH,
  MAX_PROJECT_TAGS,
  normalizeProjectTagKey,
  normalizeProjectTags,
  PROJECT_LIFESTYLE_TAG_GROUPS,
} from "@/features/projects/tags";
import { cn } from "@/lib/utils";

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

const inputClass =
  "mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2.5 text-sm text-slate-900 placeholder:text-slate-400 focus:bg-white focus:border-[#1F3A32] focus:outline-none focus:ring-2 focus:ring-[#1F3A32]/20 transition-all";
const labelClass =
  "block text-[10px] font-bold uppercase tracking-widest text-slate-500";

function SectionCard({
  title,
  description,
  open,
  onToggle,
  children,
}: {
  title: string;
  description: string;
  open: boolean;
  onToggle: () => void;
  children: React.ReactNode;
}) {
  return (
    <section className="rounded-2xl border border-slate-200 bg-white shadow-sm overflow-hidden">
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        className="flex w-full items-center justify-between gap-4 px-6 py-4 text-left hover:bg-slate-50/80 transition-colors cursor-pointer"
      >
        <div>
          <h4 className="text-sm font-bold text-slate-800">{title}</h4>
          <p className="text-xs text-slate-500 mt-0.5">{description}</p>
        </div>
        <span className="inline-flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-slate-600">
          {open ? (
            <ChevronUp size={16} aria-hidden="true" />
          ) : (
            <ChevronDown size={16} aria-hidden="true" />
          )}
        </span>
      </button>
      {open && (
        <div className="border-t border-slate-100 p-6 space-y-5">{children}</div>
      )}
    </section>
  );
}

export function ProjectQualityEditor({
  value,
  issues,
  onChange,
}: ProjectQualityEditorProps) {
  const [sections, setSections] = useState({
    overview: true,
    legal: true,
    assessment: true,
    publishing: false,
  });
  const [customTagInput, setCustomTagInput] = useState("");

  const toggleSection = (key: keyof typeof sections) => {
    setSections((prev) => ({ ...prev, [key]: !prev[key] }));
  };

  const selectedTags = normalizeProjectTags(value.tags);
  const selectedTagKeys = new Set(
    selectedTags.map((tag) => normalizeProjectTagKey(tag)),
  );

  const togglePresetTag = (tag: string) => {
    const key = normalizeProjectTagKey(tag);
    if (selectedTagKeys.has(key)) {
      onChange({
        tags: selectedTags.filter(
          (item) => normalizeProjectTagKey(item) !== key,
        ),
      });
      return;
    }
    if (selectedTags.length >= MAX_PROJECT_TAGS) return;
    onChange({ tags: normalizeProjectTags([...selectedTags, tag]) });
  };

  const handleAddCustomTag = () => {
    const cleaned = customTagInput.trim().replace(/\s+/g, " ");
    if (!cleaned || selectedTags.length >= MAX_PROJECT_TAGS) return;
    onChange({ tags: normalizeProjectTags([...selectedTags, cleaned]) });
    setCustomTagInput("");
  };

  const removeTag = (tagToRemove: string) => {
    const key = normalizeProjectTagKey(tagToRemove);
    onChange({
      tags: selectedTags.filter((item) => normalizeProjectTagKey(item) !== key),
    });
  };

  const normalizedDossier = value.legalDossier
    ? normalizeLegalDossier(value.legalDossier)
    : null;

  const updateMilestone = (
    index: number,
    patch: Partial<LegalMilestone>,
  ) => {
    if (!normalizedDossier) return;
    const nextMilestones = normalizedDossier.milestones.map((item, idx) =>
      idx === index ? { ...item, ...patch } : item,
    );
    onChange({
      legalDossier: {
        ...normalizedDossier,
        milestones: nextMilestones,
      },
    });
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
                ["publishing", "SEO & Danh mục"],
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

      {/* 1. Mô tả, Địa điểm & Khung giá */}
      <SectionCard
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

        {/* Tag phong cách sống & phân loại tùy chỉnh */}
        <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <p className={labelClass}>
                Tag phong cách sống &amp; tìm kiếm ({selectedTags.length}/
                {MAX_PROJECT_TAGS})
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Chọn tag gợi ý chuẩn hóa hoặc thêm tag riêng ngắn gọn để khách ở
                thực cảm nhận vibe và lọc nhanh trên /projects.
              </p>
            </div>
          </div>

          {selectedTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5">
              {selectedTags.map((tag) => (
                <span
                  key={tag}
                  className="inline-flex items-center gap-1 rounded-full border border-[#1F3A32]/25 bg-[#EDF3F0] px-2.5 py-1 text-xs font-semibold text-[#1F3A32]"
                >
                  <span>{tag}</span>
                  <button
                    type="button"
                    onClick={() => removeTag(tag)}
                    aria-label={`Xóa tag ${tag}`}
                    className="rounded-full p-0.5 text-[#1F3A32]/70 transition-colors hover:bg-[#1F3A32]/10 hover:text-[#1F3A32] cursor-pointer"
                  >
                    <X className="h-3 w-3" aria-hidden="true" />
                  </button>
                </span>
              ))}
            </div>
          )}

          <div className="flex items-center gap-2">
            <input
              type="text"
              value={customTagInput}
              maxLength={MAX_PROJECT_TAG_LENGTH}
              disabled={selectedTags.length >= MAX_PROJECT_TAGS}
              onChange={(event) => setCustomTagInput(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter") {
                  event.preventDefault();
                  handleAddCustomTag();
                }
              }}
              placeholder={
                selectedTags.length >= MAX_PROJECT_TAGS
                  ? `Đã đạt tối đa ${MAX_PROJECT_TAGS} tag`
                  : "Thêm tag tùy chỉnh (ví dụ: Sảnh thang máy riêng)..."
              }
              className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-900 placeholder:text-slate-400 focus:border-[#1F3A32] focus:outline-none focus:ring-2 focus:ring-[#1F3A32]/20 disabled:bg-slate-100"
            />
            <button
              type="button"
              onClick={handleAddCustomTag}
              disabled={
                !customTagInput.trim() ||
                selectedTags.length >= MAX_PROJECT_TAGS
              }
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#1F3A32] px-3 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" />
              Thêm
            </button>
          </div>

          <div className="space-y-2.5 pt-1">
            {PROJECT_LIFESTYLE_TAG_GROUPS.map((group) => (
              <div key={group.id} className="space-y-1.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  {group.label}
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {group.tags.map((preset) => {
                    const isSelected = selectedTagKeys.has(
                      normalizeProjectTagKey(preset),
                    );
                    const disabled =
                      !isSelected && selectedTags.length >= MAX_PROJECT_TAGS;
                    return (
                      <button
                        key={preset}
                        type="button"
                        disabled={disabled}
                        onClick={() => togglePresetTag(preset)}
                        aria-pressed={isSelected}
                        className={cn(
                          "rounded-full border px-2.5 py-1 text-[11px] font-medium transition-colors cursor-pointer disabled:cursor-not-allowed disabled:opacity-40",
                          isSelected
                            ? "border-[#1F3A32] bg-[#1F3A32] text-white"
                            : "border-slate-200 bg-white text-slate-600 hover:border-[#1F3A32] hover:text-[#1F3A32]",
                        )}
                      >
                        {isSelected ? `✓ ${preset}` : `+ ${preset}`}
                      </button>
                    );
                  })}
                </div>
              </div>
            ))}
          </div>
        </div>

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
      </SectionCard>

      {/* 2. Pháp lý & Hồ sơ 6 cột mốc */}
      <SectionCard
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

        <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <FileCheck2
                size={16}
                className="text-[#1F3A32]"
                aria-hidden="true"
              />
              <div>
                <h5 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                  Chi tiết 6 cột mốc pháp lý
                </h5>
                <p className="text-[11px] text-slate-500">
                  Mốc đánh dấu &quot;Đã xác minh&quot; bắt buộc có Số hiệu văn
                  bản hoặc Tài liệu PDF/ảnh R2.
                </p>
              </div>
            </div>
            {normalizedDossier ? (
              <button
                type="button"
                onClick={() => onChange({ legalDossier: null })}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-red-600 cursor-pointer"
              >
                <Trash2 size={13} aria-hidden="true" />
                Gỡ hồ sơ 6 mốc
              </button>
            ) : (
              <button
                type="button"
                onClick={() =>
                  onChange({ legalDossier: createEmptyLegalDossier() })
                }
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F3A32] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#162B25] cursor-pointer"
              >
                <Plus size={13} aria-hidden="true" />
                Khởi tạo hồ sơ 6 cột mốc
              </button>
            )}
          </div>

          {normalizedDossier && (
            <div className="space-y-4">
              <div>
                <label
                  htmlFor="project-legal-dossier-note"
                  className={labelClass}
                >
                  Ghi chú tổng quan hồ sơ pháp lý (tùy chọn)
                </label>
                <input
                  id="project-legal-dossier-note"
                  value={normalizedDossier.summaryNote ?? ""}
                  onChange={(event) =>
                    onChange({
                      legalDossier: {
                        ...normalizedDossier,
                        summaryNote: event.target.value,
                      },
                    })
                  }
                  placeholder="VD: Hồ sơ đã được đối chiếu trực tiếp văn bản công khai của Sở Xây dựng Hà Nội."
                  className={inputClass}
                />
              </div>

              <div className="space-y-3">
                {normalizedDossier.milestones.map((milestone, index) => {
                  const def = LEGAL_MILESTONE_DEFINITIONS.find(
                    (d) => d.key === milestone.key,
                  );
                  const statusMeta =
                    LEGAL_MILESTONE_STATUS_META[milestone.status];
                  const missingEvidence =
                    milestone.status === "VERIFIED" &&
                    !hasLegalMilestoneEvidence(milestone);

                  return (
                    <div
                      key={milestone.key}
                      className="rounded-xl border border-slate-200 bg-white p-4 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div>
                          <div className="flex items-center gap-2">
                            <span className="font-mono text-[11px] font-bold text-[#1F3A32]">
                              0{index + 1}
                            </span>
                            <span className="text-xs font-bold text-slate-800">
                              {milestone.label}
                            </span>
                          </div>
                          {def?.guidance && (
                            <p className="mt-0.5 text-[11px] text-slate-500">
                              {def.guidance}
                            </p>
                          )}
                        </div>
                        <span
                          className={`rounded-md border px-2 py-0.5 text-[10px] font-semibold ${statusMeta.adminBadgeClass}`}
                        >
                          {statusMeta.label}
                        </span>
                      </div>

                      <div className="grid gap-3 sm:grid-cols-3">
                        <div>
                          <label className={labelClass}>Trạng thái</label>
                          <select
                            value={milestone.status}
                            onChange={(event) =>
                              updateMilestone(index, {
                                status: event.target
                                  .value as LegalMilestoneStatus,
                              })
                            }
                            className={inputClass}
                          >
                            {LEGAL_MILESTONE_STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {LEGAL_MILESTONE_STATUS_META[st].label}
                              </option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className={labelClass}>Số hiệu văn bản</label>
                          <input
                            type="text"
                            value={milestone.documentNumber ?? ""}
                            placeholder="VD: QĐ 1234/QĐ-UBND"
                            onChange={(event) =>
                              updateMilestone(index, {
                                documentNumber: event.target.value,
                              })
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label className={labelClass}>Ngày ban hành</label>
                          <input
                            type="date"
                            value={milestone.issuedAt ?? ""}
                            onChange={(event) =>
                              updateMilestone(index, {
                                issuedAt: event.target.value,
                              })
                            }
                            className={inputClass}
                          />
                        </div>
                      </div>

                      <div className="grid gap-3 md:grid-cols-2">
                        <div>
                          <label className={labelClass}>
                            Tài liệu minh chứng (PDF / Ảnh R2 hoặc URL)
                          </label>
                          <div className="mt-1.5">
                            <MediaPickerInput
                              value={milestone.sourceUrl ?? ""}
                              folder="legal"
                              accept="all"
                              placeholder="/api/media/... hoặc https://..."
                              onChange={(url) =>
                                updateMilestone(index, { sourceUrl: url })
                              }
                            />
                          </div>
                        </div>
                        <div>
                          <label className={labelClass}>Ghi chú kiểm chứng</label>
                          <input
                            type="text"
                            value={milestone.note ?? ""}
                            placeholder="Ghi chú phạm vi / điều kiện..."
                            onChange={(event) =>
                              updateMilestone(index, { note: event.target.value })
                            }
                            className={inputClass}
                          />
                        </div>
                      </div>

                      {missingEvidence && (
                        <p className="flex items-center gap-1.5 rounded-md border border-amber-200 bg-amber-50 px-2.5 py-1.5 text-[11px] font-medium text-amber-900">
                          <AlertTriangle size={13} aria-hidden="true" />
                          Cần nhập Số hiệu văn bản hoặc chọn Tài liệu nguồn hợp
                          lệ cho mốc Đã xác minh.
                        </p>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          )}
        </div>
      </SectionCard>

      {/* 3. Thẩm định 2 chiều, Lợi suất & Trách nhiệm kiểm duyệt */}
      <SectionCard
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
      </SectionCard>

      {/* 4. SEO & Hiển thị danh mục */}
      <SectionCard
        title="4. SEO, Thứ tự hiển thị & Giá trị độc bản"
        description="Metadata tìm kiếm, ưu tiên ghim trang chủ/danh mục và các điểm nhấn đặc trưng."
        open={sections.publishing}
        onToggle={() => toggleSection("publishing")}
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
      </SectionCard>
    </div>
  );
}
