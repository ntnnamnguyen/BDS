import { ChevronDown } from "lucide-react";

import { SectionHeading } from "@/components/ui/section-heading";
import { createPageMetadata } from "@/lib/seo/metadata";

const EXPLAINER_CARDS = [
  {
    title: "Công thức dòng tiền ròng",
    description:
      "Dòng tiền thuần = tiền thuê − thuế/phí vận hành − trả gốc và lãi ngân hàng định kỳ.",
  },
  {
    title: "Ngưỡng dự phòng an toàn",
    description:
      "Khuyến nghị vay tối đa 50% và chuẩn bị sẵn tối thiểu 12 tháng tiền mặt trả nợ khi hết thời gian HTLS 0%.",
  },
  {
    title: "Chi phí ẩn cần dự trù",
    description:
      "Nhớ cộng thêm 2% KPBT, chi phí hoàn thiện nội thất (1–5 tỷ) và phí trả nợ trước hạn (1–2% năm 1–3).",
  },
] as const;

export const metadata = createPageMetadata({
  title: "Tính dòng tiền & Stress-Test lãi suất bất động sản",
  description:
    "Mô phỏng áp lực trả nợ sau khi hết ân hạn 0% tại 3 mức lãi suất (8,5% · 11,0% · 12,5%) và mức bù dòng tiền sau khi trừ giá thuê Expat Tây Hồ.",
  path: "/analysis",
});

export default function AnalysisLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="min-h-screen bg-tlc-canvas py-6 text-tlc-ink sm:py-14">
      <section
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
        aria-label="Giới thiệu công cụ tính dòng tiền"
      >
        <SectionHeading
          as="h1"
          subtitle="Công cụ tài chính thực tế · BĐS hạng sang Tây Hồ"
          title="Tính dòng tiền & Stress-Test lãi suất sau ân hạn"
          description="Mô phỏng áp lực trả nợ gốc + lãi ở 3 kịch bản lãi suất (8,5% · 11,0% · 12,5%) và mức bù dòng tiền thực tế sau khi trừ giá thuê Expat. Kết quả là mô phỏng tham khảo, không phải cam kết lợi nhuận."
          className="mb-4 sm:mb-8"
        />

        <div className="border-y border-tlc-border py-3 md:mt-8 md:py-6">
          <input
            id="analysis-explainer-toggle"
            type="checkbox"
            aria-controls="analysis-explainer-cards"
            className="peer sr-only md:hidden"
          />
          <label
            htmlFor="analysis-explainer-toggle"
            className="flex cursor-pointer items-center justify-between gap-3 rounded-[8px] border border-tlc-border bg-tlc-surface px-3.5 py-2.5 text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine peer-checked:border-tlc-pine-border peer-checked:bg-tlc-pine-tint peer-checked:text-tlc-pine peer-checked:[&_.explainer-chevron]:rotate-180 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-2 peer-focus-visible:outline-tlc-pine md:hidden"
          >
            <span>Cách mô hình hoạt động (3 giả định chính)</span>
            <ChevronDown
              className="explainer-chevron h-4 w-4 shrink-0 text-tlc-pine transition-transform"
              aria-hidden="true"
            />
          </label>

          <div
            id="analysis-explainer-cards"
            className="mt-3 hidden gap-4 peer-checked:grid md:mt-0 md:grid md:grid-cols-3"
          >
            {EXPLAINER_CARDS.map((card) => (
              <div
                key={card.title}
                className="rounded-[8px] border border-tlc-border bg-tlc-surface p-4"
              >
                <h2 className="font-heading text-base font-semibold text-tlc-ink">
                  {card.title}
                </h2>
                <p className="mt-1.5 text-xs leading-relaxed text-tlc-body">
                  {card.description}
                </p>
              </div>
            ))}
          </div>
        </div>
      </section>
      {children}
    </main>
  );
}
