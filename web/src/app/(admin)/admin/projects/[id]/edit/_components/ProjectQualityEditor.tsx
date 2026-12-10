import type { ProjectCompletenessIssue } from "@/features/projects/completeness";
import type { SalesStatus } from "@/features/projects/schemas";

export interface ProjectQualityDraft {
  description: string;
  location: string;
  priceRange: string;
  priceAsOf: string;
  salesStatus: SalesStatus;
  legalStatus: string;
  legalSourceUrl: string;
  legalCheckedAt: string;
  expectedYield: string;
  yieldAssumptions: string;
  analystName: string;
  reviewerName: string;
  pros: string;
  cons: string;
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
  "mt-1 w-full rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-sm focus:border-indigo-500 focus:outline-none focus:ring-2 focus:ring-indigo-500/20";
const labelClass =
  "text-[10px] font-bold uppercase tracking-widest text-slate-500";

export function ProjectQualityEditor({
  value,
  issues,
  onChange,
}: ProjectQualityEditorProps) {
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
          <label htmlFor="project-sales-status" className={labelClass}>Trạng thái bán hàng</label>
          <select id="project-sales-status" value={value.salesStatus} onChange={(event) => onChange({ salesStatus: event.target.value as SalesStatus })} className={inputClass}>
            <option value="OPEN_FOR_SALE">Đang mở bán</option>
            <option value="COMING_SOON">Sắp ra mắt</option>
            <option value="HANDED_OVER">Đã bàn giao</option>
          </select>
        </div>
        <div>
          <label htmlFor="project-price-range" className={labelClass}>Khoảng / trạng thái giá</label>
          <input id="project-price-range" value={value.priceRange} onChange={(event) => onChange({ priceRange: event.target.value })} className={inputClass} />
        </div>
        <div>
          <label htmlFor="project-price-as-of" className={labelClass}>Giá kiểm tra ngày</label>
          <input id="project-price-as-of" type="date" value={value.priceAsOf} onChange={(event) => onChange({ priceAsOf: event.target.value })} className={inputClass} />
        </div>
      </div>

      <div>
        <label htmlFor="project-legal-status" className={labelClass}>Tình trạng pháp lý</label>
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
