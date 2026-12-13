import Link from "next/link";
import { ShieldCheck } from "lucide-react";

import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata({
  title: "Chính sách bảo mật thông tin",
  description:
    "Cách Hanoi Estate thu thập, sử dụng và bảo vệ thông tin khi người dùng gửi yêu cầu thẩm định hoặc đăng ký theo dõi dự án.",
  path: "/privacy",
});

const sections = [
  [
    "Thông tin được gửi",
    "Biểu mẫu tiếp nhận họ tên, số điện thoại/Zalo hoặc email do anh/chị chủ động nhập, cùng tùy chọn chỉ gửi PDF qua Zalo hoặc hẹn giờ gọi và dự án đang quan tâm.",
  ],
  [
    "Mục đích sử dụng",
    "Thông tin chỉ được dùng để gửi bảng tính dòng tiền, cập nhật 6 mốc pháp lý hoặc phản hồi yêu cầu trao đổi 1-1 qua đúng kênh anh/chị lựa chọn.",
  ],
  [
    "Cam kết không bán data",
    "Hanoi Estate tuyệt đối không bán, chia sẻ hay chuyển nhượng thông tin liên hệ cho đội ngũ môi giới đại trà hay bên thứ ba quảng cáo.",
  ],
  [
    "Thời gian lưu & Quyền xóa dữ liệu",
    "Anh/chị có quyền yêu cầu kiểm tra, ẩn danh hóa hoặc xóa thông tin liên hệ đã gửi bất kỳ lúc nào qua trang Liên hệ.",
  ],
  [
    "Bảo vệ biểu mẫu",
    "Website tích hợp Cloudflare Turnstile để chống spam và kiểm tra tính toàn vẹn yêu cầu trước khi lưu trữ.",
  ],
] as const;

export default function PrivacyPage() {
  return (
    <main className="min-h-screen bg-tlc-canvas py-12 text-tlc-ink sm:py-16">
      <article className="mx-auto max-w-4xl px-4 sm:px-6 lg:px-8">
        <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
          Cập nhật ngày 13/12/2026
        </p>
        <h1 className="mt-2 font-heading text-3xl font-bold leading-tight text-tlc-ink sm:text-4xl lg:text-[40px]">
          Chính sách bảo mật thông tin
        </h1>
        <p className="mt-4 max-w-3xl text-base leading-relaxed text-tlc-body">
          Mô tả minh bạch phạm vi dữ liệu anh/chị chủ động gửi qua website và
          quyền kiểm soát kênh liên lạc của anh/chị.
        </p>

        <aside className="mt-8 flex items-start gap-3 rounded-[10px] border border-tlc-pine-border border-l-4 border-l-tlc-safe bg-tlc-safe-bg p-5">
          <ShieldCheck
            className="mt-0.5 h-5 w-5 shrink-0 text-tlc-safe"
            aria-hidden="true"
          />
          <div>
            <h2 className="font-heading text-base font-semibold text-tlc-ink">
              Cam kết không gọi điện làm phiền
            </h2>
            <p className="mt-1 text-sm leading-relaxed text-tlc-body">
              Khi chọn tùy chọn &quot;Chỉ gửi VAT &amp; PDF qua Zalo (Không gọi
              điện)&quot; hoặc đăng ký theo dõi dự án (Watchlist), hệ thống chỉ
              phản hồi bằng văn bản/PDF — không thực hiện cuộc gọi tiếp thị.
            </p>
          </div>
        </aside>

        <div className="mt-10 space-y-6 border-t border-tlc-border pt-10">
          {sections.map(([title, content], index) => (
            <section
              key={title}
              aria-labelledby={`privacy-section-${index + 1}`}
              className="rounded-[10px] border border-tlc-border bg-tlc-surface p-6"
            >
              <h2
                id={`privacy-section-${index + 1}`}
                className="font-heading text-lg font-semibold text-tlc-ink"
              >
                {index + 1}. {title}
              </h2>
              <p className="mt-2 text-sm leading-relaxed text-tlc-body">
                {content}
              </p>
            </section>
          ))}
        </div>

        <section
          className="mt-10 border-t border-tlc-border pt-6"
          aria-labelledby="privacy-contact"
        >
          <h2
            id="privacy-contact"
            className="font-heading text-lg font-semibold text-tlc-ink"
          >
            Yêu cầu chỉnh sửa hoặc xóa dữ liệu
          </h2>
          <p className="mt-2 text-sm leading-relaxed text-tlc-body">
            Vui lòng gửi thông báo qua{" "}
            <Link
              href="/contact"
              className="font-semibold text-tlc-pine underline underline-offset-4"
            >
              biểu mẫu Trao đổi 1-1
            </Link>{" "}
            và ghi rõ số điện thoại hoặc email cần xóa khỏi hệ thống.
          </p>
        </section>
      </article>
    </main>
  );
}
