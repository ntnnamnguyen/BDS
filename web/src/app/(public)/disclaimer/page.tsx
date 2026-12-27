import { SectionHeading } from "@/components/ui/section-heading";
import { createPageMetadata } from "@/lib/seo/metadata";

export const revalidate = 3600;

export const metadata = createPageMetadata({
  title: "Miễn trừ trách nhiệm về thông tin đầu tư",
  description:
    "Phạm vi tham khảo, giới hạn dữ liệu và trách nhiệm của người đọc khi sử dụng báo cáo, công cụ dòng tiền và dữ liệu chung cư trên Hồ Sơ Chung Cư.",
  path: "/disclaimer",
});

export default function DisclaimerPage() {
  return (
    <main className="min-h-screen bg-tlc-canvas py-12 text-tlc-ink sm:py-16">
      <div className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <SectionHeading
          as="h1"
          subtitle="Tuyên bố pháp lý"
          title="Miễn trừ trách nhiệm"
        />

        <div className="space-y-8 text-[length:var(--text-fluid-body)] leading-relaxed text-tlc-body">
          <section className="space-y-3 rounded-[4px] border border-tlc-border bg-tlc-surface p-6">
            <h2 className="font-heading text-xl font-medium text-tlc-ink">
              1. Bản chất của thông tin
            </h2>
            <p>
              Tất cả các báo cáo phân tích, thông số tài chính và công cụ tính
              Stress-Test dòng tiền trên website chỉ mang tính chất{" "}
              <strong className="text-tlc-ink">tham khảo và mô phỏng</strong>.
              Các con số được tổng hợp tại thời điểm khảo sát và không cấu thành
              cam kết lợi nhuận hay lời chào bán chính thức từ chủ đầu tư.
            </p>
          </section>

          <section className="space-y-3 rounded-[4px] border border-tlc-border bg-tlc-surface p-6">
            <h2 className="font-heading text-xl font-medium text-tlc-ink">
              2. Rủi ro đầu tư &amp; Độc lập quyết định
            </h2>
            <p>
              Thị trường chung cư luôn chịu tác động bởi lãi suất, chính
              sách tín dụng và tiến độ triển khai thực tế. Anh/chị nên trực
              tiếp đối chiếu bản gốc hợp đồng, văn bản pháp lý và tham vấn luật
              sư hoặc tổ chức tài chính trước khi ký giao dịch.
            </p>
          </section>

          <section className="space-y-3 rounded-[4px] border border-tlc-border bg-tlc-surface p-6">
            <h2 className="font-heading text-xl font-medium text-tlc-ink">
              3. Độ chính xác của dữ liệu theo thời điểm
            </h2>
            <p>
              Mỗi hồ sơ dự án đều ghi rõ ngày kiểm tra giá và ngày đối chiếu
              pháp lý gần nhất. Giá bán thực tế trên giỏ hàng chủ đầu tư hoặc thị
              trường thứ cấp có thể biến động sau mốc thời gian ghi nhận.
            </p>
          </section>

          <div className="border-t border-tlc-border pt-6 text-xs text-tlc-muted">
            Cập nhật lần cuối: Tháng 12, 2026.
          </div>
        </div>
      </div>
    </main>
  );
}
