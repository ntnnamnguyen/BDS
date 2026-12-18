"use client";

import { AlertTriangle, FileCheck2, Plus, Trash2 } from "lucide-react";

import {
  adminCompactLabelClass,
  adminSubtleInputClass,
} from "@/components/admin/form-styles";
import { MediaPickerInput } from "@/features/media/components/MediaPickerInput";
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
} from "@/features/projects/schemas";

const inputClass = `mt-1.5 ${adminSubtleInputClass}`;

export function LegalDossierEditor({
  dossier,
  onChange,
}: {
  dossier: LegalDossier | null;
  onChange: (next: LegalDossier | null) => void;
}) {
  const normalized = dossier ? normalizeLegalDossier(dossier) : null;

  const updateMilestone = (index: number, patch: Partial<LegalMilestone>) => {
    if (!normalized) return;
    onChange({
      ...normalized,
      milestones: normalized.milestones.map((item, itemIndex) =>
        itemIndex === index ? { ...item, ...patch } : item,
      ),
    });
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2">
          <FileCheck2 size={16} className="text-[#1F3A32]" aria-hidden="true" />
          <div>
            <h5 className="text-xs font-bold uppercase tracking-wider text-slate-800">
              Chi tiết 6 cột mốc pháp lý
            </h5>
            <p className="text-[11px] text-slate-500">
              Mốc đánh dấu &quot;Đã xác minh&quot; bắt buộc có Số hiệu văn bản
              hoặc Tài liệu PDF/ảnh R2.
            </p>
          </div>
        </div>
        {normalized ? (
          <button
            type="button"
            onClick={() => onChange(null)}
            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-600 hover:text-red-600 cursor-pointer"
          >
            <Trash2 size={13} aria-hidden="true" />
            Gỡ hồ sơ 6 mốc
          </button>
        ) : (
          <button
            type="button"
            onClick={() => onChange(createEmptyLegalDossier())}
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#1F3A32] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#162B25] cursor-pointer"
          >
            <Plus size={13} aria-hidden="true" />
            Khởi tạo hồ sơ 6 cột mốc
          </button>
        )}
      </div>

      {normalized && (
        <div className="space-y-4">
          <div>
            <label
              htmlFor="project-legal-dossier-note"
              className={adminCompactLabelClass}
            >
              Ghi chú tổng quan hồ sơ pháp lý (tùy chọn)
            </label>
            <input
              id="project-legal-dossier-note"
              value={normalized.summaryNote ?? ""}
              onChange={(event) =>
                onChange({ ...normalized, summaryNote: event.target.value })
              }
              placeholder="VD: Hồ sơ đã được đối chiếu trực tiếp văn bản công khai của Sở Xây dựng Hà Nội."
              className={inputClass}
            />
          </div>

          <div className="space-y-3">
            {normalized.milestones.map((milestone, index) => {
              const definition = LEGAL_MILESTONE_DEFINITIONS.find(
                (item) => item.key === milestone.key,
              );
              const statusMeta = LEGAL_MILESTONE_STATUS_META[milestone.status];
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
                      {definition?.guidance && (
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {definition.guidance}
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
                      <label className={adminCompactLabelClass}>Trạng thái</label>
                      <select
                        value={milestone.status}
                        onChange={(event) =>
                          updateMilestone(index, {
                            status: event.target.value as LegalMilestoneStatus,
                          })
                        }
                        className={inputClass}
                      >
                        {LEGAL_MILESTONE_STATUSES.map((statusOption) => (
                          <option key={statusOption} value={statusOption}>
                            {LEGAL_MILESTONE_STATUS_META[statusOption].label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div>
                      <label className={adminCompactLabelClass}>
                        Số hiệu văn bản
                      </label>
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
                      <label className={adminCompactLabelClass}>
                        Ngày ban hành
                      </label>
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
                      <label className={adminCompactLabelClass}>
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
                      <label className={adminCompactLabelClass}>
                        Ghi chú kiểm chứng
                      </label>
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
                      Cần nhập Số hiệu văn bản hoặc chọn Tài liệu nguồn hợp lệ
                      cho mốc Đã xác minh.
                    </p>
                  )}
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
