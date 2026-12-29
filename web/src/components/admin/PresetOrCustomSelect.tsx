"use client";

import { useState } from "react";

export const CUSTOM_PRESET_OPTION_VALUE = "__custom__";

export interface PresetOrCustomSelectProps {
  id?: string;
  value: string;
  presets: readonly string[];
  onChange: (nextValue: string) => void;
  emptyOptionLabel?: string;
  customOptionLabel?: string;
  customPlaceholder?: string;
  selectClassName?: string;
  inputClassName?: string;
  required?: boolean;
  maxLength?: number;
  ariaLabel?: string;
}

/**
 * Reusable Admin selector backed by canonical preset options with an inline
 * free-text escape hatch (`Khác (tự nhập)...`) for special/legacy values.
 */
export function PresetOrCustomSelect({
  id,
  value,
  presets,
  onChange,
  emptyOptionLabel,
  customOptionLabel = "Khác (tự nhập)...",
  customPlaceholder = "Nhập giá trị tùy chỉnh...",
  selectClassName,
  inputClassName,
  required = false,
  maxLength,
  ariaLabel,
}: PresetOrCustomSelectProps) {
  const [forceCustomMode, setForceCustomMode] = useState(false);

  const trimmed = value.trim();
  const matchedPreset =
    presets.find((preset) => preset === value || preset === trimmed) ?? null;
  const isCustomMode =
    forceCustomMode || (trimmed.length > 0 && matchedPreset === null);
  const selectValue = isCustomMode
    ? CUSTOM_PRESET_OPTION_VALUE
    : (matchedPreset ?? "");

  return (
    <div className="space-y-1.5">
      <select
        id={id}
        aria-label={ariaLabel}
        required={required && !isCustomMode}
        value={selectValue}
        onChange={(event) => {
          const next = event.target.value;
          if (next === CUSTOM_PRESET_OPTION_VALUE) {
            setForceCustomMode(true);
            if (matchedPreset !== null) {
              onChange("");
            }
            return;
          }
          setForceCustomMode(false);
          onChange(next);
        }}
        className={selectClassName}
      >
        {emptyOptionLabel !== undefined && (
          <option value="">{emptyOptionLabel}</option>
        )}
        {presets.map((preset) => (
          <option key={preset} value={preset}>
            {preset}
          </option>
        ))}
        <option value={CUSTOM_PRESET_OPTION_VALUE}>{customOptionLabel}</option>
      </select>

      {isCustomMode && (
        <input
          type="text"
          value={value}
          required={required}
          maxLength={maxLength}
          aria-label={ariaLabel ? `${ariaLabel} (tự nhập)` : undefined}
          placeholder={customPlaceholder}
          onChange={(event) => onChange(event.target.value)}
          className={inputClassName ?? selectClassName}
        />
      )}
    </div>
  );
}
