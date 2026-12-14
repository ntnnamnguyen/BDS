"use client";

import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "./styles";

export function GenericOpaqueFields({
  data,
  onChange,
}: {
  data: Record<string, unknown>;
  onChange: (next: Record<string, unknown>) => void;
}) {
  return (
    <div className="space-y-4">
      <div>
        <label className={labelClass}>Tiêu đề (Heading / Title)</label>
        <input
          type="text"
          value={String(data.heading ?? data.title ?? "")}
          onChange={(e) =>
            onChange({ ...data, heading: e.target.value, title: e.target.value })
          }
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass}>Mô tả phụ (SubHeading)</label>
        <input
          type="text"
          value={String(data.subHeading ?? "")}
          onChange={(e) => onChange({ ...data, subHeading: e.target.value })}
          className={inputClass}
        />
      </div>
      <div>
        <label className={labelClass}>Nội dung chi tiết</label>
        <textarea
          rows={5}
          value={String(data.content ?? data.description ?? "")}
          onChange={(e) => onChange({ ...data, content: e.target.value })}
          className={inputClass}
        />
      </div>
    </div>
  );
}
