"use client";

import {
  adminCompactLabelClass,
  adminSubtleInputClass,
} from "@/components/admin/form-styles";
import type { LegalDossier } from "@/features/projects/schemas";

import { LegalDossierEditor } from "./LegalDossierEditor";
import { ProjectQualitySection } from "./ProjectQualitySection";

export interface LegalDossierSectionValues {
  legalStatus: string;
  legalSourceUrl: string;
  legalCheckedAt: string;
  legalDossier: LegalDossier | null;
}

interface LegalDossierEditorSectionProps {
  value: LegalDossierSectionValues;
  open: boolean;
  onToggle: () => void;
  onChange: (patch: Partial<LegalDossierSectionValues>) => void;
}

const inputClass = `mt-1.5 ${adminSubtleInputClass}`;
const labelClass = adminCompactLabelClass;

export function LegalDossierEditorSection({
  value,
  open,
  onToggle,
  onChange,
}: LegalDossierEditorSectionProps) {
  return (
    <ProjectQualitySection
      title="2. Pháp lý & Hồ sơ 6 cột mốc kiểm chứng"
      description="Nguồn pháp lý gốc, ngày đối chiếu và từng cột mốc văn bản / minh chứng R2."
      open={open}
      onToggle={onToggle}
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
  );
}
