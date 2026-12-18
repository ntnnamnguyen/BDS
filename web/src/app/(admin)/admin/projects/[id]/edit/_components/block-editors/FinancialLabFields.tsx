"use client";

import type { FinancialLabBlockData } from "@/features/projects/schemas";
import { splitNonEmptyLines } from "@/lib/format";

import { FinancialPaymentOptionsFields } from "./financial-lab/FinancialPaymentOptionsFields";
import { InstallmentMilestonesFields } from "./financial-lab/InstallmentMilestonesFields";
import {
  blockEditorInputClass as inputClass,
  blockEditorLabelClass as labelClass,
} from "./styles";

export function FinancialLabFields({
  data,
  onChange,
}: {
  data: FinancialLabBlockData;
  onChange: (next: FinancialLabBlockData) => void;
}) {
  const milestones = data.paymentOptions.installmentMilestones ?? [];

  const updatePaymentOptions = (
    patch: Partial<FinancialLabBlockData["paymentOptions"]>,
  ) =>
    onChange({
      ...data,
      paymentOptions: {
        ...data.paymentOptions,
        ...patch,
      } as FinancialLabBlockData["paymentOptions"],
    });

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Tagline</label>
          <input
            type="text"
            value={data.tagline ?? ""}
            onChange={(event) =>
              onChange({ ...data, tagline: event.target.value })
            }
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Tiêu đề chính</label>
          <input
            type="text"
            required
            value={data.heading}
            onChange={(event) =>
              onChange({ ...data, heading: event.target.value })
            }
            className={inputClass}
          />
        </div>
      </div>

      <div>
        <label className={labelClass}>Mô tả</label>
        <textarea
          rows={2}
          required
          value={data.description}
          onChange={(event) =>
            onChange({ ...data, description: event.target.value })
          }
          className={inputClass}
        />
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div>
          <label className={labelClass}>Giá căn mặc định (VNĐ)</label>
          <input
            type="number"
            min={0}
            step={100_000_000}
            value={data.defaultPropertyPrice}
            onChange={(event) =>
              onChange({
                ...data,
                defaultPropertyPrice: Math.max(0, Number(event.target.value) || 0),
              })
            }
            className={inputClass}
          />
        </div>
        <div>
          <label className={labelClass}>Giá thuê mặc định / tháng (VNĐ)</label>
          <input
            type="number"
            min={0}
            step={1_000_000}
            value={data.defaultMonthlyRent}
            onChange={(event) =>
              onChange({
                ...data,
                defaultMonthlyRent: Math.max(0, Number(event.target.value) || 0),
              })
            }
            className={inputClass}
          />
        </div>
      </div>

      <FinancialPaymentOptionsFields
        paymentOptions={data.paymentOptions}
        onUpdate={updatePaymentOptions}
      />

      <InstallmentMilestonesFields
        milestones={milestones}
        onChange={(nextMilestones) =>
          updatePaymentOptions({ installmentMilestones: nextMilestones })
        }
      />

      <div>
        <label className={labelClass}>
          Lưu ý rủi ro &amp; giả định (mỗi dòng 1 ý)
        </label>
        <textarea
          rows={3}
          value={(data.riskNotes ?? []).join("\n")}
          onChange={(event) =>
            onChange({
              ...data,
              riskNotes: splitNonEmptyLines(event.target.value),
            })
          }
          className={inputClass}
        />
      </div>
    </div>
  );
}
