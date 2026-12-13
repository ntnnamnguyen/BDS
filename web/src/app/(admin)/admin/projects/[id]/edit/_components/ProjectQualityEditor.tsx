import { AlertTriangle, FileCheck2, Plus, Trash2 } from "lucide-react";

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
}

interface ProjectQualityEditorProps {
  value: ProjectQualityDraft;
  issues: ProjectCompletenessIssue[];
  onChange: (patch: Partial<ProjectQualityDraft>) => void;
}

const inputClass =
  "mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-sm focus:border-[#1F3A32] focus:outline-none focus:ring-2 focus:ring-[#1F3A32]/20";
const labelClass =
  "text-[10px] font-bold uppercase tracking-widest text-slate-500";

export function ProjectQualityEditor({
  value,
  issues,
  onChange,
}: ProjectQualityEditorProps) {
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
    <section className="space-y-6 rounded-2xl border border-slate-200 bg-white p-6 shadow-sm" aria-labelledby="quality-editor-heading">
      <div>
        <h3 id="quality-editor-heading" className="font-bold text-slate-800">
          Chất lượng xuất bản
        </h3>
        <p className="mt-1 text-xs leading-relaxed text-slate-500">
          Backend sẽ chặn Published nếu còn mục bắt buộc. Dữ liệu thiếu cũng khiến trang project bị noindex và bị loại khỏi sitemap.
        </p>
      </div>

      <div className={issues.length > 0 ? "border border-amber-200 bg-amber-50 p-4" : "border border-emerald-200 bg-emerald-50 p-4"}>
        <p className="text-xs font-bold uppercase tracking-wider text-slate-700">
          {issues.length > 0 ? `Còn thiếu ${issues.length} mục` : "Đủ dữ liệu cho quality gate"}
        </p>
        {issues.length > 0 && (
          <ul className="mt-2 list-disc space-y-1 pl-4 text-xs text-amber-900">
            {issues.map((issue) => <li key={issue.field}>{issue.label}</li>)}
          </ul>
        )}
      </div>

      <div>
        <label htmlFor="project-description" className={labelClass}>Mô tả nguyên bản</label>
        <textarea id="project-description" value={value.description} onChange={(event) => onChange({ description: event.target.value })} rows={5} className={inputClass} />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="project-location" className={labelClass}>Địa điểm</label>
          <input id="project-location" value={value.location} onChange={(event) => onChange({ location: event.target.value })} className={inputClass} />
        </div>
        <div>
          <label htmlFor="project-product-type" className={labelClass}>Phân loại sản phẩm</label>
          <select id="project-product-type" value={value.productType} onChange={(event) => onChange({ productType: event.target.value as ProjectProductType })} className={inputClass}>
            <option value="APARTMENT">Căn hộ cao tầng</option>
            <option value="LOW_RISE">Thấp tầng &amp; Biệt thự</option>
          </select>
        </div>
        <div>
          <label htmlFor="project-sales-status" className={labelClass}>Trạng thái bán hàng</label>
          <select id="project-sales-status" value={value.salesStatus} onChange={(event) => onChange({ salesStatus: event.target.value as SalesStatus })} className={inputClass}>
            <option value="OPEN_FOR_SALE">Đang mở bán</option>
            <option value="COMING_SOON">Sắp ra mắt</option>
            <option value="HANDED_OVER">Đã bàn giao</option>
          </select>
        </div>
        <div>
          <label htmlFor="project-photo-taken-at" className={labelClass}>Tem thời điểm ảnh thực địa</label>
          <input id="project-photo-taken-at" value={value.photoTakenAt} placeholder="VD: T12/2026" onChange={(event) => onChange({ photoTakenAt: event.target.value })} className={inputClass} />
        </div>
        <div>
          <label htmlFor="project-price-range" className={labelClass}>Khoảng / trạng thái giá (hiển thị)</label>
          <input id="project-price-range" value={value.priceRange} onChange={(event) => onChange({ priceRange: event.target.value })} className={inputClass} />
        </div>
        <div>
          <label htmlFor="project-price-as-of" className={labelClass}>Giá kiểm tra ngày</label>
          <input id="project-price-as-of" type="date" value={value.priceAsOf} onChange={(event) => onChange({ priceAsOf: event.target.value })} className={inputClass} />
        </div>
        <div>
          <label htmlFor="project-min-price-billion" className={labelClass}>Ngân sách tối thiểu (Tỷ VNĐ — phục vụ lọc)</label>
          <input id="project-min-price-billion" type="number" step="0.1" min="0" value={value.minPriceBillion} placeholder="VD: 18.5" onChange={(event) => onChange({ minPriceBillion: event.target.value })} className={inputClass} />
        </div>
        <div>
          <label htmlFor="project-max-price-billion" className={labelClass}>Ngân sách tối đa (Tỷ VNĐ — phục vụ lọc)</label>
          <input id="project-max-price-billion" type="number" step="0.1" min="0" value={value.maxPriceBillion} placeholder="VD: 32" onChange={(event) => onChange({ maxPriceBillion: event.target.value })} className={inputClass} />
        </div>
      </div>

      <div>
        <label htmlFor="project-legal-status" className={labelClass}>Tình trạng pháp lý (tóm tắt)</label>
        <textarea id="project-legal-status" value={value.legalStatus} onChange={(event) => onChange({ legalStatus: event.target.value })} rows={3} className={inputClass} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="project-legal-source" className={labelClass}>URL nguồn pháp lý</label>
          <input id="project-legal-source" type="url" value={value.legalSourceUrl} onChange={(event) => onChange({ legalSourceUrl: event.target.value })} className={inputClass} />
        </div>
        <div>
          <label htmlFor="project-legal-checked" className={labelClass}>Pháp lý kiểm tra ngày</label>
          <input id="project-legal-checked" type="date" value={value.legalCheckedAt} onChange={(event) => onChange({ legalCheckedAt: event.target.value })} className={inputClass} />
        </div>
      </div>

      {/* Hồ sơ pháp lý 6 cột mốc */}
      <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-2">
            <FileCheck2 size={16} className="text-[#1F3A32]" aria-hidden="true" />
            <div>
              <h4 className="text-xs font-bold uppercase tracking-wider text-slate-800">
                Hồ sơ Pháp lý 6 cột mốc kiểm chứng
              </h4>
              <p className="text-[11px] text-slate-500">
                Mốc đánh dấu &quot;Đã xác minh&quot; bắt buộc có Số hiệu văn bản hoặc Tài liệu PDF/ảnh R2.
              </p>
            </div>
          </div>
          {normalizedDossier ? (
            <button
              type="button"
              onClick={() => onChange({ legalDossier: null })}
              className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-red-600"
            >
              <Trash2 size={13} aria-hidden="true" />
              Gỡ hồ sơ 6 mốc
            </button>
          ) : (
            <button
              type="button"
              onClick={() => onChange({ legalDossier: createEmptyLegalDossier() })}
              className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F3A32] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#162B25]"
            >
              <Plus size={13} aria-hidden="true" />
              Khởi tạo hồ sơ 6 cột mốc
            </button>
          )}
        </div>

        {normalizedDossier && (
          <div className="space-y-4">
            <div>
              <label htmlFor="project-legal-dossier-note" className={labelClass}>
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
                const statusMeta = LEGAL_MILESTONE_STATUS_META[milestone.status];
                const missingEvidence =
                  milestone.status === "VERIFIED" &&
                  !hasLegalMilestoneEvidence(milestone);

                return (
                  <div
                    key={milestone.key}
                    className="rounded-lg border border-slate-200 bg-white p-3.5 space-y-3"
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
                              status: event.target.value as LegalMilestoneStatus,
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
                        <div className="mt-1">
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
                        Cần nhập Số hiệu văn bản hoặc chọn Tài liệu nguồn hợp lệ cho mốc Đã xác minh.
                      </p>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        )}
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="project-yield" className={labelClass}>Lợi suất công bố (nếu có)</label>
          <input id="project-yield" value={value.expectedYield} onChange={(event) => onChange({ expectedYield: event.target.value })} className={inputClass} />
        </div>
        <div>
          <label htmlFor="project-target" className={labelClass}>Đối tượng / mục tiêu phù hợp</label>
          <input id="project-target" value={value.investmentTarget} onChange={(event) => onChange({ investmentTarget: event.target.value })} className={inputClass} />
        </div>
      </div>
      <div>
        <label htmlFor="project-yield-assumptions" className={labelClass}>Giả định và giới hạn lợi suất</label>
        <textarea id="project-yield-assumptions" value={value.yieldAssumptions} onChange={(event) => onChange({ yieldAssumptions: event.target.value })} rows={4} className={inputClass} placeholder="Nếu chưa đủ dữ liệu, ghi rõ chưa đủ dữ liệu và lý do." />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="project-pros" className={labelClass}>Ưu điểm — mỗi dòng một ý</label>
          <textarea id="project-pros" value={value.pros} onChange={(event) => onChange({ pros: event.target.value })} rows={5} className={inputClass} />
        </div>
        <div>
          <label htmlFor="project-cons" className={labelClass}>Rủi ro — mỗi dòng một ý</label>
          <textarea id="project-cons" value={value.cons} onChange={(event) => onChange({ cons: event.target.value })} rows={5} className={inputClass} />
        </div>
      </div>

      <div>
        <label htmlFor="project-not-suitable" className={labelClass}>
          Đối tượng KHÔNG phù hợp (notSuitableFor) — mỗi dòng một ý
        </label>
        <textarea
          id="project-not-suitable"
          value={value.notSuitableFor}
          onChange={(event) => onChange({ notSuitableFor: event.target.value })}
          rows={3}
          placeholder="Nhà đầu tư kỳ vọng lướt sóng ngắn hạn dưới 6 tháng&#10;Khách hàng phụ thuộc đòn bẩy 100% khi thu nhập không ổn định"
          className={inputClass}
        />
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="project-analyst" className={labelClass}>Người phân tích</label>
          <input id="project-analyst" value={value.analystName} onChange={(event) => onChange({ analystName: event.target.value })} className={inputClass} />
        </div>
        <div>
          <label htmlFor="project-reviewer" className={labelClass}>Người kiểm duyệt</label>
          <input id="project-reviewer" value={value.reviewerName} onChange={(event) => onChange({ reviewerName: event.target.value })} className={inputClass} />
        </div>
      </div>

      <div>
        <label htmlFor="project-disclosure" className={labelClass}>Công bố quan hệ thương mại / xung đột lợi ích</label>
        <textarea id="project-disclosure" value={value.commercialDisclosure} onChange={(event) => onChange({ commercialDisclosure: event.target.value })} rows={4} className={inputClass} />
      </div>

      <label className="flex items-start gap-3 border border-slate-200 p-4 text-sm text-slate-700">
        <input type="checkbox" checked={value.imageRightsConfirmed} onChange={(event) => onChange({ imageRightsConfirmed: event.target.checked })} className="mt-1" />
        <span>Tôi xác nhận website có quyền sử dụng ảnh đại diện này trong nội dung và social preview.</span>
      </label>

      <div>
        <label htmlFor="project-seo-title" className={labelClass}>SEO title tùy chọn</label>
        <input id="project-seo-title" value={value.seoTitle} onChange={(event) => onChange({ seoTitle: event.target.value })} className={inputClass} />
      </div>
      <div>
        <label htmlFor="project-seo-description" className={labelClass}>SEO description tùy chọn</label>
        <textarea id="project-seo-description" value={value.seoDescription} onChange={(event) => onChange({ seoDescription: event.target.value })} rows={3} className={inputClass} />
      </div>

      <div className="border-t border-slate-100 pt-5 space-y-4">
        <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700">
          Hiển thị danh mục & Giá trị độc bản
        </h4>

        <div className="grid gap-4 sm:grid-cols-2 items-center">
          <label className="flex items-center gap-2.5 rounded-lg border border-slate-200 p-3 text-sm text-slate-700 cursor-pointer">
            <input
              type="checkbox"
              checked={value.featured}
              onChange={(event) => onChange({ featured: event.target.checked })}
            />
            <span>Hiển thị nổi bật trên Trang chủ</span>
          </label>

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
          <label htmlFor="project-features" className={labelClass}>
            Giá trị độc bản (features) — mỗi dòng một ý
          </label>
          <textarea
            id="project-features"
            value={value.features}
            onChange={(event) => onChange({ features: event.target.value })}
            rows={4}
            placeholder="Sảnh thang máy riêng cho từng căn hộ&#10;Bể bơi vô cực nước ấm trên cao"
            className={inputClass}
          />
        </div>
      </div>
    </section>
  );
}
