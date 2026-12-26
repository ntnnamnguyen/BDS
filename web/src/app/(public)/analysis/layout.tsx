import { ChevronDown } from "lucide-react";

import { SectionHeading } from "@/components/ui/section-heading";

const EXPLAINER_CARDS = [
  {
    title: "Công thức dòng tiền ròng",
    description:
      "Dòng tiền thuần = tiền thuê − thuế/phí vận hành − trả gốc và lãi ngân hàng định kỳ.",
  },
  {
    title: "Ngưỡng dự phòng an toàn",
    description:
      "Thận trọng vay ≤ 50% hoặc tối đa 70%–80% chuẩn ngân hàng; dự phòng 12 tháng trả nợ thực tế và 2% KPBT.",
  },
  {
    title: "Chi phí ẩn cần dự trù",
    description:
      "Nhớ cộng thêm 2% KPBT, chi phí hoàn thiện nội thất (1–5 tỷ) và phí trả nợ trước hạn (1–2% năm 1–3).",
  },
] as const;

const BENCHMARK_STANDARDS = [
  {
    label: "3 mốc Stress-Test",
    value: "8,5% · 11% · 12,5%",
  },
  {
    label: "Biên an toàn",
    value: "LTV 50% – 70%",
  },
  {
    label: "Quỹ dự phòng",
    value: "≥ 12 tháng trả nợ",
  },
] as const;

export default function AnalysisLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="min-h-screen bg-tlc-canvas py-6 text-tlc-ink sm:py-10 lg:py-12">
      <section
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
        aria-label="Giới thiệu công cụ tính dòng tiền"
      >
        <SectionHeading
          as="h1"
          subtitle="Công cụ hỗ trợ ra quyết định · Mua ở thực & Đầu tư"
          title="Tính dòng tiền & Stress-Test"
          description="Mô phỏng áp lực trả nợ gốc + lãi ở 3 kịch bản lãi suất hoặc tính ngược tầm giá mua an toàn từ vốn tự có. Kết quả mang tính tham khảo."
          descriptionClassName="hidden sm:block"
          className="mb-3 sm:mb-4"
        />

        <dl
          aria-label="Ngưỡng chuẩn mô hình"
          className="mb-3 flex flex-wrap items-center gap-2 sm:mb-4"
        >
          {BENCHMARK_STANDARDS.map((item) => (
            <div
              key={item.label}
              className="inline-flex items-baseline gap-1.5 rounded-[4px] border border-tlc-border bg-tlc-surface px-3 py-1 text-xs"
            >
              <dt className="text-tlc-muted">{item.label}:</dt>
              <dd className="metric-value font-mono font-semibold text-tlc-ink">
                {item.value}
              </dd>
            </div>
          ))}
        </dl>

        <details className="group border-y border-tlc-border py-2.5 sm:py-3">
          <summary className="flex cursor-pointer list-none items-center justify-between gap-3 text-xs font-semibold text-tlc-body transition-colors hover:text-tlc-pine focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine [&::-webkit-details-marker]:hidden">
            <span>
              Cách mô hình hoạt động (công thức, ngưỡng an toàn &amp; chi phí ẩn)
            </span>
            <ChevronDown
              className="h-4 w-4 shrink-0 text-tlc-pine transition-transform duration-200 group-open:rotate-180"
              aria-hidden="true"
            />
          </summary>

          <div className="grid gap-3 pt-3 md:grid-cols-3">
            {EXPLAINER_CARDS.map((card) => (
              <div
                key={card.title}
                className="rounded-[4px] border border-tlc-border bg-tlc-surface p-4"
              >
                <h2 className="font-heading text-base font-medium text-tlc-ink">
                  {card.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-tlc-body">
                  {card.description}
                </p>
              </div>
            ))}
          </div>
        </details>
      </section>
      {children}
    </main>
  );
}
