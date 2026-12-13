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
        aria-labelledby="analysis-heading"
      >
        <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
          Công cụ tài chính thực tế · BĐS hạng sang Tây Hồ
        </p>
        <h1
          id="analysis-heading"
          className="mt-2 max-w-4xl font-heading text-3xl font-bold leading-tight text-tlc-ink sm:text-4xl"
        >
          Tính dòng tiền &amp; Stress-Test lãi suất sau ân hạn
        </h1>
        <p className="mt-3 max-w-3xl text-sm leading-relaxed text-tlc-body sm:text-[15px]">
          Mô phỏng áp lực trả nợ gốc + lãi ở 3 kịch bản lãi suất (8,5% · 11,0% ·
          12,5%) và mức bù dòng tiền thực tế sau khi trừ giá thuê Expat. Kết quả
          là mô phỏng tham khảo, không phải cam kết lợi nhuận.
        </p>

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
