import { formatVND } from "@/features/investment/calculator";

interface InterestMetricItem {
  label: string;
  value: string;
  valueClassName?: string;
  spanClassName?: string;
}

function InterestMetricGrid({
  items,
  columnsClass,
}: {
  items: InterestMetricItem[];
  columnsClass: string;
}) {
  return (
    <dl className={`grid ${columnsClass} gap-4 text-sm`}>
      {items.map((item) => (
        <div key={item.label} className={item.spanClassName}>
          <dt className="text-[11px] text-slate-400 uppercase">{item.label}</dt>
          <dd className={`font-semibold mt-0.5 ${item.valueClassName ?? "text-slate-800"}`}>
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

function formatOptionalCurrency(value: unknown, suffix = ""): string {
  return typeof value === "number" ? `${formatVND(value)}${suffix}` : "—";
}

function renderScenarioBody(data: Record<string, unknown>) {
  switch (data.kind) {
    case "investment_cashflow_scenario":
      return (
        <InterestMetricGrid
          columnsClass="grid-cols-2 sm:grid-cols-3 lg:grid-cols-5"
          items={[
            { label: "Giá tài sản", value: formatOptionalCurrency(data.price) },
            { label: "Vốn tự có", value: formatOptionalCurrency(data.equity) },
            {
              label: "Vay & Lãi suất",
              value: `${String(data.loanPcnt ?? "—")}% · ${String(data.interest ?? "—")}% / ${String(data.loanTerm ?? "—")} năm`,
            },
            { label: "Dòng tiền/tháng", value: formatOptionalCurrency(data.netCashflow) },
            {
              label: "ROE kỳ vọng",
              value: `${String(data.roe ?? "—")}% / năm (${String(data.forecastYears ?? "—")} năm)`,
              valueClassName: "text-[#1F3A32]",
            },
          ]}
        />
      );

    case "project_unit_financial_scenario": {
      const unitLabel =
        [data.zoneName, data.towerName, data.unitCode || data.unitTitle]
          .filter(Boolean)
          .join(" · ") || "Giả định chung";
      const areaSuffix = data.areaNet ? ` (${String(data.areaNet)})` : "";

      return (
        <InterestMetricGrid
          columnsClass="grid-cols-2 sm:grid-cols-3 lg:grid-cols-6"
          items={[
            { label: "Khu / Tòa / Mã căn", value: `${unitLabel}${areaSuffix}` },
            {
              label: "Phương án chọn",
              value: String(data.selectedPaymentOption ?? "—"),
              valueClassName: "text-[#1F3A32]",
            },
            { label: "Giá ước tính", value: formatOptionalCurrency(data.estimatedPrice) },
            { label: "Vốn tự có (HTLS)", value: formatOptionalCurrency(data.equity) },
            {
              label: `Trả sau HTLS (${String(data.floatingInterestRate ?? "—")}%)`,
              value: formatOptionalCurrency(data.postGraceMonthlyPayment, "/tháng"),
            },
            {
              label: "Stress-test (+2%)",
              value: formatOptionalCurrency(data.stressMonthlyPaymentPlus2, "/tháng"),
              valueClassName: "text-rose-700",
            },
          ]}
        />
      );
    }

    case "project_comparison_scenario":
      return (
        <InterestMetricGrid
          columnsClass="grid-cols-1 sm:grid-cols-3"
          items={[
            {
              label: `Các dự án đặt lên bàn cân (${String(data.projectCount ?? "—")})`,
              value: String(data.comparedProjects ?? data.comparedSlugs ?? "—"),
              spanClassName: "sm:col-span-2",
            },
            {
              label: "Đơn giá tham chiếu TB nhóm",
              value:
                typeof data.averagePricePerSqm === "number"
                  ? `${formatVND(data.averagePricePerSqm)}/m²`
                  : "Chưa đủ dữ liệu",
              valueClassName: "text-[#1F3A32]",
            },
          ]}
        />
      );

    case "project_watchlist":
      return (
        <InterestMetricGrid
          columnsClass="grid-cols-1 sm:grid-cols-2"
          items={[
            {
              label: "Phạm vi theo dõi",
              value: data.towerName ? `Tòa ${String(data.towerName)}` : "Toàn bộ dự án",
            },
            {
              label: "Tùy chọn liên hệ",
              value: data.noSalesCallPreferred
                ? "Chỉ nhận thông báo cập nhật — không gọi điện sales"
                : "Nhận thông báo cập nhật",
              valueClassName: "text-teal-800",
            },
          ]}
        />
      );

    case "consultation_request": {
      const items: InterestMetricItem[] = [];
      if (typeof data.topic === "string") {
        items.push({ label: "Chủ đề quan tâm", value: data.topic });
      }
      if (typeof data.projectName === "string") {
        items.push({ label: "Dự án nhắc tới", value: data.projectName });
      }
      if (items.length === 0) return null;
      return <InterestMetricGrid columnsClass="grid-cols-1 sm:grid-cols-2" items={items} />;
    }

    case "work_feedback":
      return (
        <InterestMetricGrid
          columnsClass="grid-cols-1 sm:grid-cols-2"
          items={[
            {
              label: "Phân loại",
              value: "Góp ý & Liên hệ công việc",
            },
            {
              label: "Kênh phản hồi",
              value:
                data.preferredContactChannel === "EMAIL"
                  ? "Email"
                  : "Zalo / SĐT",
              valueClassName: "text-[#1F3A32]",
            },
          ]}
        />
      );

    default:
      return (
        <pre className="rounded-lg bg-slate-50 p-3 text-xs font-mono text-slate-700 overflow-x-auto">
          {JSON.stringify(data, null, 2)}
        </pre>
      );
  }
}

export function LeadInterestDataSection({
  data,
  title,
  contactChannelLabel,
  callWindowLabel,
}: {
  data: Record<string, unknown>;
  title: string;
  contactChannelLabel?: string | null;
  callWindowLabel?: string | null;
}) {
  return (
    <section className="bg-white rounded-2xl border border-[#C5D8CF] p-6 shadow-xs space-y-4">
      <h2 className="text-sm font-bold uppercase tracking-wider text-[#1F3A32]">
        {title}
      </h2>
      {contactChannelLabel && (
        <div className="rounded-xl border border-[#C5D8CF] bg-[#EDF3F0] px-4 py-2.5 text-xs font-semibold text-[#1F3A32] flex flex-wrap items-center justify-between gap-2">
          <span>Kênh liên hệ ưu tiên: {contactChannelLabel}</span>
          {callWindowLabel && (
            <span className="font-mono">Khung giờ: {callWindowLabel}</span>
          )}
        </div>
      )}
      {renderScenarioBody(data)}
    </section>
  );
}
