"use client";

import { ArrowDown, ArrowUp, Plus, Trash2 } from "lucide-react";

import {
  adminCompactLabelClass,
  adminSubtleInputClass,
} from "@/components/admin/form-styles";
import {
  MAX_PROJECT_FAQ_ITEMS,
  PROJECT_FAQ_ANSWER_MAX_CHARS,
  PROJECT_FAQ_ANSWER_MIN_CHARS,
  PROJECT_FAQ_QUESTION_MAX_CHARS,
  PROJECT_FAQ_QUESTION_MIN_CHARS,
  normalizeProjectFaqKey,
  type ProjectFaqItem,
} from "@/features/projects/faq";

import { ProjectQualitySection } from "./ProjectQualitySection";

interface ProjectFaqEditorSectionProps {
  value: ProjectFaqItem[];
  open: boolean;
  onToggle: () => void;
  onChange: (faq: ProjectFaqItem[]) => void;
}

const inputClass = `mt-1.5 ${adminSubtleInputClass}`;
const labelClass = adminCompactLabelClass;

export function ProjectFaqEditorSection({
  value,
  open,
  onToggle,
  onChange,
}: ProjectFaqEditorSectionProps) {
  const questionKeyCounts = new Map<string, number>();
  for (const row of value) {
    const key = normalizeProjectFaqKey(row.question);
    if (!key) continue;
    questionKeyCounts.set(key, (questionKeyCounts.get(key) ?? 0) + 1);
  }

  const updateRow = (index: number, patch: Partial<ProjectFaqItem>) => {
    const next = value.map((item, itemIndex) =>
      itemIndex === index ? { ...item, ...patch } : item,
    );
    onChange(next);
  };

  const moveRow = (index: number, direction: -1 | 1) => {
    const targetIndex = index + direction;
    if (targetIndex < 0 || targetIndex >= value.length) return;
    const next = [...value];
    const [moved] = next.splice(index, 1);
    if (!moved) return;
    next.splice(targetIndex, 0, moved);
    onChange(next);
  };

  const removeRow = (index: number) => {
    onChange(value.filter((_, itemIndex) => itemIndex !== index));
  };

  const addRow = () => {
    if (value.length >= MAX_PROJECT_FAQ_ITEMS) return;
    onChange([...value, { question: "", answer: "" }]);
  };

  return (
    <ProjectQualitySection
      title="4. Hỏi – Đáp thực chiến (Q&A)"
      description="Không bắt buộc để xuất bản; ưu tiên câu hỏi pháp lý, phí vận hành ẩn, dòng tiền sau ân hạn và rủi ro thanh khoản."
      open={open}
      onToggle={onToggle}
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-xs font-medium text-slate-600">
          {value.length}/{MAX_PROJECT_FAQ_ITEMS} câu hỏi
        </p>
        <button
          type="button"
          onClick={addRow}
          disabled={value.length >= MAX_PROJECT_FAQ_ITEMS}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 transition-colors hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50"
        >
          <Plus className="h-3.5 w-3.5" aria-hidden="true" />
          Thêm câu hỏi
        </button>
      </div>

      {value.length === 0 ? (
        <p className="rounded-xl border border-dashed border-slate-200 bg-slate-50/70 p-4 text-xs text-slate-500">
          Chưa có câu hỏi nào. Khối Hỏi–Đáp trên trang công khai sẽ tự ẩn khi để
          trống.
        </p>
      ) : (
        <div className="space-y-4">
          {value.map((row, index) => {
            const trimmedQuestion = row.question.trim().replace(/\s+/g, " ");
            const trimmedAnswer = row.answer.trim();
            const isPartial =
              (trimmedQuestion.length > 0 && trimmedAnswer.length === 0) ||
              (trimmedQuestion.length === 0 && trimmedAnswer.length > 0);
            const isQuestionTooShort =
              trimmedQuestion.length > 0 &&
              trimmedQuestion.length < PROJECT_FAQ_QUESTION_MIN_CHARS;
            const isAnswerTooShort =
              trimmedAnswer.length > 0 &&
              trimmedAnswer.length < PROJECT_FAQ_ANSWER_MIN_CHARS;
            const duplicateKey = normalizeProjectFaqKey(row.question);
            const isDuplicate =
              Boolean(duplicateKey) &&
              (questionKeyCounts.get(duplicateKey) ?? 0) > 1;

            return (
              <div
                key={`faq-row-${index}`}
                className="rounded-xl border border-slate-200 bg-slate-50/60 p-4 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-700">
                    Câu hỏi #{index + 1}
                  </span>
                  <div className="flex items-center gap-1">
                    <button
                      type="button"
                      onClick={() => moveRow(index, -1)}
                      disabled={index === 0}
                      aria-label={`Di chuyển câu hỏi ${index + 1} lên`}
                      className="rounded border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowUp className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => moveRow(index, 1)}
                      disabled={index === value.length - 1}
                      aria-label={`Di chuyển câu hỏi ${index + 1} xuống`}
                      className="rounded border border-slate-200 bg-white p-1.5 text-slate-600 hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-40"
                    >
                      <ArrowDown className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                    <button
                      type="button"
                      onClick={() => removeRow(index)}
                      aria-label={`Xóa câu hỏi ${index + 1}`}
                      className="rounded border border-rose-200 bg-white p-1.5 text-rose-600 hover:bg-rose-50"
                    >
                      <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                    </button>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor={`project-faq-question-${index}`}
                    className={labelClass}
                  >
                    Câu hỏi ({PROJECT_FAQ_QUESTION_MIN_CHARS}–
                    {PROJECT_FAQ_QUESTION_MAX_CHARS} ký tự)
                  </label>
                  <input
                    id={`project-faq-question-${index}`}
                    value={row.question}
                    maxLength={PROJECT_FAQ_QUESTION_MAX_CHARS}
                    onChange={(event) =>
                      updateRow(index, { question: event.target.value })
                    }
                    placeholder="Ví dụ: Pháp lý hiện tại của dự án đã đủ điều kiện ký HĐMB chưa?"
                    className={inputClass}
                  />
                </div>

                <div>
                  <label
                    htmlFor={`project-faq-answer-${index}`}
                    className={labelClass}
                  >
                    Câu trả lời ({PROJECT_FAQ_ANSWER_MIN_CHARS}–
                    {PROJECT_FAQ_ANSWER_MAX_CHARS} ký tự)
                  </label>
                  <textarea
                    id={`project-faq-answer-${index}`}
                    value={row.answer}
                    maxLength={PROJECT_FAQ_ANSWER_MAX_CHARS}
                    rows={3}
                    onChange={(event) =>
                      updateRow(index, { answer: event.target.value })
                    }
                    placeholder="Trả lời trực diện bằng số hiệu văn bản, chi phí thực tế hoặc ngưỡng rủi ro rõ ràng."
                    className={inputClass}
                  />
                </div>

                {(isPartial ||
                  isQuestionTooShort ||
                  isAnswerTooShort ||
                  isDuplicate) && (
                  <ul className="space-y-1 rounded-lg border border-amber-200 bg-amber-50 px-3 py-2 text-[11px] text-amber-900">
                    {isPartial && (
                      <li>
                        Dòng đang nhập dở: cần điền đủ cả câu hỏi lẫn câu trả
                        lời (hoặc xóa dòng trước khi lưu).
                      </li>
                    )}
                    {isQuestionTooShort && (
                      <li>
                        Câu hỏi cần tối thiểu {PROJECT_FAQ_QUESTION_MIN_CHARS}{" "}
                        ký tự.
                      </li>
                    )}
                    {isAnswerTooShort && (
                      <li>
                        Câu trả lời cần tối thiểu{" "}
                        {PROJECT_FAQ_ANSWER_MIN_CHARS} ký tự.
                      </li>
                    )}
                    {isDuplicate && (
                      <li>
                        Câu hỏi đang bị trùng (không phân biệt hoa/thường); tầng
                        lưu sẽ tự giữ bản đầu tiên.
                      </li>
                    )}
                  </ul>
                )}
              </div>
            );
          })}
        </div>
      )}
    </ProjectQualitySection>
  );
}
