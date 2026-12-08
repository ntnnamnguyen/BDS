import Link from "next/link";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata({
  title: "Người xây dựng Hanoi Estate",
  description:
    "Tìm hiểu người xây dựng Hanoi Estate và cách tư duy dữ liệu, tính minh bạch và phạm vi trách nhiệm được áp dụng vào phân tích bất động sản Hà Nội.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <main className="bg-luxury-base px-6 py-28 text-luxury-ink md:py-36">
      <article className="mx-auto max-w-4xl">
        <p className="mb-6 font-sans text-[10px] uppercase tracking-[0.35em] text-luxury-bronze">
          Người xây dựng Hanoi Estate
        </p>
        <h1 className="max-w-3xl font-serif text-5xl leading-tight md:text-7xl">
          Nguyễn Thế Nam
        </h1>
        <p className="mt-8 max-w-3xl font-sans text-lg leading-relaxed text-luxury-stone">
          Hanoi Estate được xây dựng từ sự kết hợp giữa tư duy phân tích dữ
          liệu của một lập trình viên và việc tìm hiểu thị trường bất động sản
          Hà Nội. Mục tiêu của website là giúp người đọc nhìn thấy dữ liệu,
          giả định và rủi ro đứng sau một quyết định đầu tư.
        </p>

        <div className="mt-20 grid gap-12 border-t border-luxury-taupe/40 pt-12 md:grid-cols-2">
          <section aria-labelledby="responsibility-heading">
            <h2 id="responsibility-heading" className="font-serif text-3xl">
              Phạm vi trách nhiệm
            </h2>
            <p className="mt-5 font-sans text-sm leading-relaxed text-luxury-stone">
              Nội dung trên website là phân tích tham khảo dựa trên dữ liệu và
              giả định được công bố tại từng thời điểm. Nội dung không thay thế
              thẩm định pháp lý, tài chính hoặc quyết định độc lập của người mua.
            </p>
          </section>
          <section aria-labelledby="principles-heading">
            <h2 id="principles-heading" className="font-serif text-3xl">
              Nguyên tắc công bố
            </h2>
            <p className="mt-5 font-sans text-sm leading-relaxed text-luxury-stone">
              Ưu tiên nguồn có thể kiểm tra, tách dữ kiện khỏi nhận định, ghi rõ
              điều chưa chắc chắn và sửa nội dung khi phát hiện dữ liệu không còn
              phù hợp.
            </p>
          </section>
        </div>

        <div className="mt-16 flex flex-col gap-4 sm:flex-row sm:gap-8">
          <Link href="/methodology" className="border-b border-luxury-bronze pb-1 font-sans text-xs uppercase tracking-widest">
            Xem phương pháp thẩm định
          </Link>
          <Link href="/contact" className="border-b border-luxury-bronze pb-1 font-sans text-xs uppercase tracking-widest">
            Gửi nhu cầu phân tích
          </Link>
        </div>
      </article>
    </main>
  );
}
