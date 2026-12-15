import { SectionHeading } from "@/components/ui/section-heading";
import { createPageMetadata } from "@/lib/seo/metadata";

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
    <main className="min-h-screen bg-tlc-canvas py-10 text-tlc-ink sm:py-14">
      <section
        className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8"
        aria-label="Giới thiệu công cụ tính dòng tiền"
      >
        <SectionHeading
          as="h1"
          subtitle="Công cụ tài chính thực tế · BĐS hạng sang Tây Hồ"
          title="Tính dòng tiền & Stress-Test lãi suất sau ân hạn"
          description="Mô phỏng áp lực trả nợ gốc + lãi ở 3 kịch bản lãi suất (8,5% · 11,0% · 12,5%) và mức bù dòng tiền thực tế sau khi trừ giá thuê Expat. Kết quả là mô phỏng tham khảo, không phải cam kết lợi nhuận."
          className="mb-6 sm:mb-8"
        />

        <div className="mt-8 grid gap-4 border-y border-tlc-border py-6 md:grid-cols-3">
          <div className="rounded-[8px] border border-tlc-border bg-tlc-surface p-4">
            <h2 className="font-heading text-base font-semibold text-tlc-ink">
              Công thức dòng tiền ròng
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-tlc-body">
              Dòng tiền thuần = tiền thuê − thuế/phí vận hành − trả gốc và lãi
              ngân hàng định kỳ.
            </p>
          </div>
          <div className="rounded-[8px] border border-tlc-border bg-tlc-surface p-4">
            <h2 className="font-heading text-base font-semibold text-tlc-ink">
              Ngưỡng dự phòng an toàn
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-tlc-body">
              Khuyến nghị vay tối đa 50% và chuẩn bị sẵn tối thiểu 12 tháng tiền
              mặt trả nợ khi hết thời gian HTLS 0%.
            </p>
          </div>
          <div className="rounded-[8px] border border-tlc-border bg-tlc-surface p-4">
            <h2 className="font-heading text-base font-semibold text-tlc-ink">
              Chi phí ẩn cần dự trù
            </h2>
            <p className="mt-1.5 text-xs leading-relaxed text-tlc-body">
              Nhớ cộng thêm 2% KPBT, chi phí hoàn thiện nội thất (1–5 tỷ) và phí
              trả nợ trước hạn (1–2% năm 1–3).
            </p>
          </div>
        </div>
      </section>
      {children}
    </main>
  );
}
