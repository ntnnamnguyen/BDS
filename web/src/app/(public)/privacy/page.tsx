import Link from "next/link";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata({
  title: "Chính sách bảo mật thông tin",
  description:
    "Cách Hanoi Estate thu thập, sử dụng và bảo vệ thông tin khi người dùng gửi yêu cầu tư vấn bất động sản qua website.",
  path: "/privacy",
});

const sections = [
  ["Thông tin được gửi", "Biểu mẫu có thể nhận họ tên, số điện thoại, email nếu người dùng tự cung cấp, nội dung quan tâm, dự án liên quan và trang nguồn của yêu cầu."],
  ["Mục đích sử dụng", "Thông tin được dùng để tiếp nhận, xác minh và phản hồi yêu cầu; theo dõi trạng thái tư vấn; bảo vệ biểu mẫu trước gửi lặp hoặc lạm dụng."],
  ["Chia sẻ và xử lý", "Hanoi Estate không bán dữ liệu liên hệ. Dữ liệu có thể được xử lý bởi hạ tầng lưu trữ, vận hành hoặc bảo mật cần thiết để cung cấp website và phản hồi yêu cầu."],
  ["Thời gian lưu", "Thông tin chỉ nên được lưu trong thời gian cần thiết cho mục đích tư vấn, vận hành và nghĩa vụ áp dụng. Thời hạn cụ thể cần được chủ sở hữu rà soát theo quy trình thực tế."],
  ["Quyền của người dùng", "Người dùng có thể yêu cầu kiểm tra, sửa hoặc xóa thông tin đã gửi bằng cách gửi yêu cầu mới qua trang liên hệ và nêu rõ nội dung cần xử lý."],
  ["An toàn dữ liệu", "Website áp dụng biện pháp kỹ thuật và giới hạn truy cập phù hợp, nhưng không hệ thống truyền hoặc lưu trữ nào có thể được cam kết an toàn tuyệt đối."],
] as const;

export default function PrivacyPage() {
  return (
    <main className="bg-luxury-base px-6 py-28 text-luxury-ink md:py-36">
      <article className="mx-auto max-w-4xl">
        <p className="mb-6 font-sans text-[10px] uppercase tracking-[0.35em] text-luxury-bronze">
          Cập nhật ngày 29/11/2026
        </p>
        <h1 className="font-serif text-5xl leading-tight md:text-7xl">
          Chính sách bảo mật thông tin
        </h1>
        <p className="mt-8 max-w-3xl font-sans text-lg leading-relaxed text-luxury-stone">
          Chính sách này mô tả phạm vi dữ liệu người dùng chủ động gửi qua
          website và cách dữ liệu được dùng để phản hồi yêu cầu tư vấn.
        </p>

        <div className="mt-16 space-y-12 border-t border-luxury-taupe/40 pt-12">
          {sections.map(([title, content], index) => (
            <section key={title} aria-labelledby={`privacy-section-${index + 1}`}>
              <h2 id={`privacy-section-${index + 1}`} className="font-serif text-3xl">{title}</h2>
              <p className="mt-4 font-sans text-sm leading-relaxed text-luxury-stone">{content}</p>
            </section>
          ))}
        </div>

        <section className="mt-16 border-t border-luxury-taupe/40 pt-10" aria-labelledby="privacy-contact">
          <h2 id="privacy-contact" className="font-serif text-3xl">Liên hệ về dữ liệu</h2>
          <p className="mt-4 font-sans text-sm leading-relaxed text-luxury-stone">
            Khi chưa có địa chỉ email bảo mật chính thức được xác minh, vui lòng dùng <Link href="/contact" className="border-b border-luxury-bronze text-luxury-ink">biểu mẫu liên hệ</Link> và ghi rõ yêu cầu liên quan đến dữ liệu cá nhân.
          </p>
        </section>
      </article>
    </main>
  );
}
