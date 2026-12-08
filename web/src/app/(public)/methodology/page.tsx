import Link from "next/link";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata({
  title: "Phương pháp thẩm định bất động sản",
  description:
    "Khung đánh giá pháp lý, dữ liệu đầu vào, dòng tiền và kịch bản rủi ro được Hanoi Estate sử dụng khi phân tích bất động sản Hà Nội.",
  path: "/methodology",
});

const steps = [
  ["01", "Xác định mục tiêu", "Làm rõ nhu cầu ở, tích sản hay dòng tiền; thời gian nắm giữ; vốn tự có và mức biến động có thể chấp nhận."],
  ["02", "Kiểm tra dữ liệu đầu vào", "Ghi nguồn, thời điểm và giới hạn của dữ liệu giá, tiến độ, vận hành, pháp lý và khả năng khai thác."],
  ["03", "Tách dữ kiện khỏi giả định", "Dữ kiện có thể kiểm tra được trình bày riêng; dự báo và giả định được gắn nhãn để tránh tạo cảm giác chắc chắn giả."],
  ["04", "Lập kịch bản dòng tiền", "So sánh kịch bản cơ sở, bất lợi và tích cực với các biến số như vốn vay, lãi suất, tiền thuê, vacancy và chi phí sở hữu."],
  ["05", "Công bố rủi ro", "Nêu các điều kiện làm luận điểm thay đổi, điểm chưa đủ dữ liệu và trường hợp tài sản không phù hợp."],
] as const;

export default function MethodologyPage() {
  return (
    <main className="bg-luxury-base px-6 py-28 text-luxury-ink md:py-36">
      <div className="mx-auto max-w-5xl">
        <header className="max-w-4xl">
          <p className="mb-6 font-sans text-[10px] uppercase tracking-[0.35em] text-luxury-bronze">
            Phương pháp làm việc
          </p>
          <h1 className="font-serif text-5xl leading-tight md:text-7xl">
            Một nhận định chỉ hữu ích khi người đọc nhìn thấy dữ liệu và giới hạn của nó
          </h1>
          <p className="mt-8 max-w-3xl font-sans text-lg leading-relaxed text-luxury-stone">
            Khung dưới đây được dùng để tổ chức nội dung phân tích. Mức độ dữ
            liệu thực tế của từng dự án phải được thể hiện ngay trên trang dự án;
            phần chưa đủ thông tin không được thay bằng dự đoán không gắn nhãn.
          </p>
        </header>

        <ol className="mt-20 border-t border-luxury-taupe/40">
          {steps.map(([index, title, description]) => (
            <li key={index} className="grid gap-6 border-b border-luxury-taupe/40 py-10 md:grid-cols-[80px_280px_1fr] md:items-start">
              <span className="font-sans text-xs tracking-[0.25em] text-luxury-bronze">{index}</span>
              <h2 className="font-serif text-3xl">{title}</h2>
              <p className="font-sans text-sm leading-relaxed text-luxury-stone">{description}</p>
            </li>
          ))}
        </ol>

        <section className="mt-20 bg-luxury-taupe/15 p-8 md:p-12" aria-labelledby="publication-heading">
          <h2 id="publication-heading" className="font-serif text-3xl md:text-4xl">
            Chính sách biên tập và sửa lỗi
          </h2>
          <div className="mt-6 space-y-4 font-sans text-sm leading-relaxed text-luxury-stone">
            <p>Nội dung quan trọng cần ghi tác giả, ngày cập nhật, nguồn và giả định phù hợp với loại phân tích.</p>
            <p>Công cụ tự động có thể hỗ trợ tổng hợp hoặc tính toán, nhưng nội dung công khai phải được kiểm tra trước khi xuất bản.</p>
            <p>Khi dữ liệu thay đổi hoặc phát hiện sai sót có ý nghĩa, nội dung cần được cập nhật, ghi ngày sửa hoặc gỡ khỏi trạng thái xuất bản.</p>
          </div>
        </section>

        <p className="mt-12 font-sans text-sm leading-relaxed text-luxury-stone">
          Xem thêm <Link href="/disclaimer" className="border-b border-luxury-bronze text-luxury-ink">miễn trừ trách nhiệm</Link> hoặc <Link href="/contact" className="border-b border-luxury-bronze text-luxury-ink">gửi bối cảnh cần phân tích</Link>.
        </p>
      </div>
    </main>
  );
}
