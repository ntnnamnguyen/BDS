"use client";

import {
  adminCompactLabelClass,
  adminSubtleInputClass,
} from "@/components/admin/form-styles";

import { ProjectQualitySection } from "./ProjectQualitySection";

export interface RiskAndDisclosureValues {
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
}

interface RiskAndDisclosureSectionProps {
  value: RiskAndDisclosureValues;
  open: boolean;
  onToggle: () => void;
  onChange: (patch: Partial<RiskAndDisclosureValues>) => void;
}

const inputClass = `mt-1.5 ${adminSubtleInputClass}`;
const labelClass = adminCompactLabelClass;

export function RiskAndDisclosureSection({
  value,
  open,
  onToggle,
  onChange,
}: RiskAndDisclosureSectionProps) {
  return (
    <ProjectQualitySection
      title="3. Thẩm định 2 chiều, Lợi suất & Minh bạch"
      description="Ưu/nhược điểm, cảnh báo không phù hợp, giả định lợi suất và thông tin người kiểm duyệt."
      open={open}
      onToggle={onToggle}
    >
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="project-yield" className={labelClass}>
            Lợi suất công bố (nếu có)
          </label>
          <input
            id="project-yield"
            value={value.expectedYield}
            onChange={(event) => onChange({ expectedYield: event.target.value })}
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
          placeholder={
            "Nhà đầu tư kỳ vọng lướt sóng ngắn hạn dưới 6 tháng\nKhách hàng phụ thuộc đòn bẩy 100% khi thu nhập không ổn định"
          }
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
            onChange={(event) => onChange({ reviewerName: event.target.value })}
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
  );
}
