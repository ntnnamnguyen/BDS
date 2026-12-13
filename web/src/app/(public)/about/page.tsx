import Link from "next/link";
import { ArrowRight } from "lucide-react";

import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata({
  title: "Người xây dựng Thế Nam Advisory",
  description:
    "Tìm hiểu người xây dựng Thế Nam Advisory và cách tư duy dữ liệu, tính minh bạch và phạm vi trách nhiệm được áp dụng vào phân tích bất động sản Hà Nội.",
  path: "/about",
});

export default function AboutPage() {
  return (
    <main className="min-h-screen bg-tlc-canvas py-12 text-tlc-ink sm:py-16">
      <article className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
          Người xây dựng Thế Nam Advisory
        </p>
        <h1 className="mt-2 font-heading text-3xl font-bold leading-tight text-tlc-ink sm:text-4xl lg:text-[40px]">
          Nguyễn Thế Nam
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-tlc-body">
          Thế Nam Advisory được xây dựng từ sự kết hợp giữa tư duy phân tích dữ
          liệu của một lập trình viên và việc khảo sát thực tế thị trường bất
          động sản Tây Hồ &amp; Hà Nội. Mục tiêu của website là giúp người đọc
          nhìn rõ văn bản pháp lý, dòng tiền sau ân hạn và các điểm trừ thực tế
          đứng sau một quyết định xuống tiền.
        </p>

        <div className="mt-10 grid gap-6 border-t border-tlc-border pt-10 md:grid-cols-2">
          <section
            aria-labelledby="responsibility-heading"
            className="rounded-[10px] border border-tlc-border bg-tlc-surface p-6"
          >
            <h2
              id="responsibility-heading"
              className="font-heading text-xl font-semibold text-tlc-ink"
            >
              Phạm vi trách nhiệm
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-tlc-body">
              Nội dung trên website là phân tích tham khảo dựa trên dữ liệu và
              giả định được công bố tại từng thời điểm. Nội dung không thay thế
              thẩm định pháp lý, tài chính hoặc quyết định độc lập của người mua.
            </p>
          </section>
          <section
            aria-labelledby="principles-heading"
            className="rounded-[10px] border border-tlc-border bg-tlc-surface p-6"
          >
            <h2
              id="principles-heading"
              className="font-heading text-xl font-semibold text-tlc-ink"
            >
              Nguyên tắc công bố
            </h2>
            <p className="mt-3 text-sm leading-relaxed text-tlc-body">
              Ưu tiên nguồn văn bản gốc có thể kiểm tra, tách dữ kiện khỏi nhận
              định, công khai danh sách đối tượng không phù hợp và sửa dữ liệu
              ngay khi thị trường thay đổi.
            </p>
          </section>
        </div>

        <div className="mt-10 flex flex-wrap gap-4">
          <Link
            href="/methodology"
            className="inline-flex h-11 items-center gap-2 rounded-[6px] bg-tlc-pine px-5 text-xs font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
          >
            <span>Xem phương pháp thẩm định 5 tiêu chí</span>
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link
            href="/contact"
            className="inline-flex h-11 items-center rounded-[6px] border border-tlc-border bg-tlc-surface px-5 text-xs font-semibold text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine"
          >
            Trao đổi 1-1
          </Link>
        </div>
      </article>
    </main>
  );
}
