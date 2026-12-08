import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata({
  title: "Công cụ phân tích dòng tiền bất động sản",
  description:
    "Ước tính dòng tiền, khoản vay, chi phí vận hành và giá trị tài sản theo nhiều kịch bản để kiểm tra giả định đầu tư bất động sản tại Hà Nội.",
  path: "/analysis",
});

export default function AnalysisLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <main className="min-h-screen bg-luxury-base pt-32">
      <section
        className="container mx-auto px-6"
        aria-labelledby="analysis-heading"
      >
        <p className="text-xs font-semibold uppercase tracking-[0.3em] text-luxury-stone">
          Công cụ kiểm tra giả định
        </p>
        <h1
          id="analysis-heading"
          className="mt-4 max-w-4xl font-serif text-5xl text-luxury-ink md:text-6xl"
        >
          Phân tích dòng tiền bất động sản theo kịch bản
        </h1>
        <p className="mt-6 max-w-3xl text-base leading-relaxed text-luxury-stone">
          Công cụ tính khoản vay, chi phí vận hành, dòng tiền thuê và giá trị
          tương lai từ các giả định do người dùng nhập. Kết quả là mô phỏng,
          không phải cam kết lợi nhuận hay tư vấn tài chính cá nhân.
        </p>

        <div className="mt-10 grid gap-6 border-y border-luxury-taupe/40 py-8 md:grid-cols-3">
          <div>
            <h2 className="font-serif text-2xl text-luxury-ink">Công thức chính</h2>
            <p className="mt-2 text-sm leading-relaxed text-luxury-stone">
              Dòng tiền thuần = tiền thuê − chi phí vận hành − gốc và lãi vay.
            </p>
          </div>
          <div>
            <h2 className="font-serif text-2xl text-luxury-ink">Giả định cần kiểm tra</h2>
            <p className="mt-2 text-sm leading-relaxed text-luxury-stone">
              Giá mua, tỷ lệ vay, lãi suất, tiền thuê, chi phí, tăng giá và
              thời gian nắm giữ đều có thể thay đổi kết quả.
            </p>
          </div>
          <div>
            <h2 className="font-serif text-2xl text-luxury-ink">Ví dụ mặc định</h2>
            <p className="mt-2 text-sm leading-relaxed text-luxury-stone">
              Tài sản 10 tỷ đồng, vay 50%, lãi suất 8,5% và tiền thuê 40 triệu
              đồng/tháng. Hãy thay bằng dữ liệu đã xác minh của anh/chị.
            </p>
          </div>
        </div>
      </section>
      {children}
    </main>
  );
}
