"use client";

import { useState } from "react";
import { Plus, X } from "lucide-react";

import { adminCompactLabelClass } from "@/components/admin/form-styles";
import {
  MAX_PROJECT_TAG_LENGTH,
  MAX_PROJECT_TAGS,
  normalizeProjectTagKey,
  normalizeProjectTags,
  type PROJECT_LIFESTYLE_TAG_GROUPS,
} from "@/features/projects/tags";
import { cn } from "@/lib/utils";

interface LifestyleTagSelectorProps {
  tags: string[];
  tagGroups: typeof PROJECT_LIFESTYLE_TAG_GROUPS;
  onChangeTags: (tags: string[]) => void;
  onAddCustomTag: (rawTag: string) => boolean;
}

export function LifestyleTagSelector({
  tags,
  tagGroups,
  onChangeTags,
  onAddCustomTag,
}: LifestyleTagSelectorProps) {
  const [customTagInput, setCustomTagInput] = useState("");
  const selectedTags = normalizeProjectTags(tags);
  const selectedTagKeys = new Set(
    selectedTags.map((tag) => normalizeProjectTagKey(tag)),
  );

  const togglePresetTag = (tag: string) => {
    const key = normalizeProjectTagKey(tag);
    if (selectedTagKeys.has(key)) {
      onChangeTags(
        selectedTags.filter((item) => normalizeProjectTagKey(item) !== key),
      );
      return;
    }
    if (selectedTags.length >= MAX_PROJECT_TAGS) return;
    onChangeTags(normalizeProjectTags([...selectedTags, tag]));
  };

  const removeTag = (tagToRemove: string) => {
    const key = normalizeProjectTagKey(tagToRemove);
    onChangeTags(
      selectedTags.filter((item) => normalizeProjectTagKey(item) !== key),
    );
  };

  const submitCustomTag = () => {
    if (onAddCustomTag(customTagInput)) {
      setCustomTagInput("");
    }
  };

  return (
    <div className="rounded-xl border border-slate-200 bg-slate-50/70 p-4 space-y-3.5">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div>
          <p className={adminCompactLabelClass}>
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
              submitCustomTag();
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
          onClick={submitCustomTag}
          disabled={
            !customTagInput.trim() || selectedTags.length >= MAX_PROJECT_TAGS
          }
          className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-[#1F3A32] px-3 py-2 text-xs font-semibold text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 cursor-pointer"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Thêm
        </button>
      </div>

      <div className="space-y-2.5 pt-1">
        {tagGroups.map((group) => (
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
  );
}
