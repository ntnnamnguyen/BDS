"use client";

import {
  adminCompactLabelClass,
  adminInputClass,
} from "@/components/admin/form-styles";
import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";

export interface PolicyVersionMetadata {
  versionCode: string;
  title: string;
  effectiveFrom: string;
  effectiveTo: string;
  sourceDocumentUrl: string;
  sourceDocumentName: string;
  note: string;
  defaultOpportunityRatePercent: number;
}

function parseFiniteNumber(raw: string, fallback = 0): number {
  const value = Number(raw);
  return Number.isFinite(value) ? value : fallback;
}

interface PolicyVersionMetadataSectionProps {
  value: PolicyVersionMetadata;
  onChange: (patch: Partial<PolicyVersionMetadata>) => void;
}

export function PolicyVersionMetadataSection({
  value,
  onChange,
}: PolicyVersionMetadataSectionProps) {
  return (
    <section className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4">
      <h4 className="text-sm font-bold text-slate-900">Thông tin phiên bản</h4>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <div>
          <label className={adminCompactLabelClass} htmlFor="sp-version-code">
            Mã phiên bản *
          </label>
          <input
            id="sp-version-code"
            type="text"
            required
            value={value.versionCode}
            onChange={(event) => onChange({ versionCode: event.target.value })}
            placeholder="CSBH-2026-06-v1"
            className={`${adminInputClass} mt-1 font-mono`}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={adminCompactLabelClass} htmlFor="sp-title">
            Tiêu đề chính sách *
          </label>
          <input
            id="sp-title"
            type="text"
            required
            value={value.title}
            onChange={(event) => onChange({ title: event.target.value })}
            placeholder="Chính sách bán hàng Tháng 6/2026"
            className={`${adminInputClass} mt-1`}
          />
        </div>
        <div>
          <label className={adminCompactLabelClass} htmlFor="sp-opp-rate">
            Chi phí cơ hội mặc định (%/năm)
          </label>
          <input
            id="sp-opp-rate"
            type="number"
            step="0.1"
            min={0}
            max={50}
            value={value.defaultOpportunityRatePercent}
            onChange={(event) =>
              onChange({
                defaultOpportunityRatePercent: parseFiniteNumber(
                  event.target.value,
                  6,
                ),
              })
            }
            className={`${adminInputClass} mt-1 tabular-nums`}
          />
        </div>
        <div>
          <label className={adminCompactLabelClass} htmlFor="sp-effective-from">
            Hiệu lực từ
          </label>
          <input
            id="sp-effective-from"
            type="date"
            value={value.effectiveFrom}
            onChange={(event) =>
              onChange({ effectiveFrom: event.target.value })
            }
            className={`${adminInputClass} mt-1`}
          />
        </div>
        <div>
          <label className={adminCompactLabelClass} htmlFor="sp-effective-to">
            Hiệu lực đến
          </label>
          <input
            id="sp-effective-to"
            type="date"
            value={value.effectiveTo}
            onChange={(event) => onChange({ effectiveTo: event.target.value })}
            className={`${adminInputClass} mt-1`}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={adminCompactLabelClass}>
            Link tài liệu gốc CĐT (PDF / R2 Media)
          </label>
          <div className="mt-1">
            <MediaPickerInput
              value={value.sourceDocumentUrl}
              onChange={(sourceDocumentUrl) => onChange({ sourceDocumentUrl })}
              accept="pdf"
              assetKind="SALES_DOC"
              folder="documents"
              placeholder="Chọn/tải PDF CSBH hoặc dán https://..."
              onSelectAsset={(asset) => {
                if (!value.sourceDocumentName.trim()) {
                  const suggested =
                    asset.title?.trim() || asset.fileName?.trim();
                  if (suggested) {
                    onChange({ sourceDocumentName: suggested });
                  }
                }
              }}
            />
          </div>
        </div>
        <div className="sm:col-span-2">
          <label className={adminCompactLabelClass} htmlFor="sp-source-name">
            Tên tài liệu gốc
          </label>
          <input
            id="sp-source-name"
            type="text"
            value={value.sourceDocumentName}
            onChange={(event) =>
              onChange({ sourceDocumentName: event.target.value })
            }
            placeholder="TBCS số 12/2026"
            className={`${adminInputClass} mt-1`}
          />
        </div>
        <div className="sm:col-span-2">
          <label className={adminCompactLabelClass} htmlFor="sp-note">
            Ghi chú nội bộ / phạm vi áp dụng
          </label>
          <input
            id="sp-note"
            type="text"
            value={value.note}
            onChange={(event) => onChange({ note: event.target.value })}
            placeholder="Áp dụng cho giỏ hàng đợt mới..."
            className={`${adminInputClass} mt-1`}
          />
        </div>
      </div>
    </section>
  );
}
