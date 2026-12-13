import Link from "next/link";
import { CheckCircle2, FileCheck2 } from "lucide-react";

import { LEGAL_MILESTONE_DEFINITIONS } from "@/features/projects/legal-dossier";
import { createPageMetadata } from "@/lib/seo/metadata";

export const metadata = createPageMetadata({
  title: "Phương pháp thẩm định & Thang 6 mốc pháp lý",
  description:
    "Khung đánh giá 5 bước và thang 6 cột mốc pháp lý gốc được Thế Nam Advisory sử dụng khi thẩm định bất động sản Tây Hồ & Hà Nội.",
  path: "/methodology",
});

const steps = [
  [
    "01",
    "Xác định mục tiêu",
    "Làm rõ nhu cầu ở thực, tích sản lâu dài hay cho thuê dòng tiền; vốn tự có ban đầu và biên độ chịu đựng biến động lãi suất.",
  ],
  [
    "02",
    "Kiểm tra dữ liệu đầu vào",
    "Ghi nguồn văn bản gốc, ngày khảo sát giá thực tế có VAT/KPBT và ảnh công trường thực địa có tem thời gian.",
  ],
  [
    "03",
    "Tách dữ kiện khỏi giả định",
    "Dữ kiện đã kiểm chứng được trình bày tách biệt hoàn toàn với dự báo lợi suất cho thuê hoặc tăng giá tương lai.",
  ],
  [
    "04",
    "Chạy Stress-Test dòng tiền",
    "Kiểm tra áp lực trả nợ sau khi hết ân hạn 0% tại 3 mức lãi suất (8,5% · 11,0% · 12,5%) và số tiền phải bù hàng tháng sau thuê Expat.",
  ],
  [
    "05",
    "Công khai rủi ro & đối tượng không phù hợp",
    "Nêu thẳng danh sách điều kiện bất lợi (tiếng ồn, tiến độ bàn giao xa, suất vốn cao) ở ngay đầu trang hồ sơ dự án.",
  ],
] as const;

export default function MethodologyPage() {
  return (
    <main className="min-h-screen bg-tlc-canvas py-12 text-tlc-ink sm:py-16">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <header className="max-w-4xl">
          <p className="text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
            Phương pháp làm việc &amp; Chuẩn thẩm định
          </p>
          <h1 className="mt-2 font-heading text-3xl font-bold leading-tight text-tlc-ink sm:text-4xl lg:text-[40px]">
            Một nhận định chỉ hữu ích khi người mua thấy đủ dữ kiện và điểm trừ
          </h1>
          <p className="mt-4 max-w-3xl text-base leading-relaxed text-tlc-body">
            Mức độ hoàn thiện hồ sơ của từng dự án được hiển thị minh bạch trên
            trang chi tiết; phần thông tin chưa kiểm chứng tuyệt đối không được
            thay bằng cam kết miệng.
          </p>
        </header>

        {/* 5 bước thẩm định */}
        <section className="mt-12" aria-labelledby="steps-heading">
          <h2 id="steps-heading" className="font-heading text-2xl font-semibold text-tlc-ink">
            Quy trình thẩm định 5 bước
          </h2>
          <ol className="mt-6 border-t border-tlc-border">
            {steps.map(([index, title, description]) => (
              <li
                key={index}
                className="grid gap-4 border-b border-tlc-border py-6 md:grid-cols-[64px_260px_1fr] md:items-start"
              >
                <span className="font-mono text-xs font-bold text-tlc-pine">
                  {index}
                </span>
                <h3 className="font-heading text-lg font-semibold text-tlc-ink">
                  {title}
                </h3>
                <p className="text-sm leading-relaxed text-tlc-body">
                  {description}
                </p>
              </li>
            ))}
          </ol>
        </section>

        {/* Thang 6 mốc pháp lý chuẩn Thế Nam Advisory */}
        <section
          className="mt-12 rounded-[10px] border border-tlc-border bg-tlc-surface p-6 sm:p-8"
          aria-labelledby="legal-scale-heading"
        >
          <div className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-[0.06em] text-tlc-pine">
            <FileCheck2 className="h-4 w-4" aria-hidden="true" />
            <span>Bộ khung đối chiếu pháp lý gốc</span>
          </div>
          <h2
            id="legal-scale-heading"
            className="mt-1.5 font-heading text-2xl font-semibold text-tlc-ink"
          >
            Thang 6 mốc pháp lý chuẩn Thế Nam Advisory
          </h2>
          <p className="mt-2 text-sm text-tlc-body">
            Mỗi mốc đánh dấu &quot;Đã xác minh&quot; đều phải gắn kèm số hiệu
            văn bản hoặc tài liệu đối chiếu gốc trong kho R2.
          </p>

          <ol className="mt-6 grid gap-4 sm:grid-cols-2">
            {LEGAL_MILESTONE_DEFINITIONS.map((milestone) => (
              <li
                key={milestone.key}
                className="rounded-[8px] border border-tlc-border bg-tlc-elevated p-4"
              >
                <div className="flex items-center gap-2 text-xs font-bold text-tlc-pine">
                  <CheckCircle2 className="h-4 w-4 text-tlc-safe" aria-hidden="true" />
                  <span>Mốc 0{milestone.order}</span>
                </div>
                <h3 className="mt-1.5 font-heading text-base font-semibold text-tlc-ink">
                  {milestone.label}
                </h3>
                <p className="mt-1 text-xs leading-relaxed text-tlc-muted">
                  {milestone.guidance}
                </p>
              </li>
            ))}
          </ol>
        </section>

        <section
          className="mt-10 rounded-[10px] border border-tlc-border bg-tlc-elevated p-6 sm:p-8"
          aria-labelledby="publication-heading"
        >
          <h2
            id="publication-heading"
            className="font-heading text-xl font-semibold text-tlc-ink"
          >
            Chính sách biên tập và đính chính dữ liệu
          </h2>
          <div className="mt-4 space-y-3 text-sm leading-relaxed text-tlc-body">
            <p>
              Bài viết chuyên sâu về pháp lý, thuế hoặc lãi suất bắt buộc ghi rõ
              tác giả, người kiểm duyệt, ngày kiểm tra và nguồn tham chiếu.
            </p>
            <p>
              Khi dự án thay đổi bảng giá hoặc phát hiện văn bản mới, hồ sơ sẽ
              được cập nhật lại ngày kiểm chứng tương ứng.
            </p>
          </div>
        </section>

        <p className="mt-8 text-sm text-tlc-body">
          Xem thêm{" "}
          <Link
            href="/disclaimer"
            className="font-semibold text-tlc-pine underline underline-offset-4"
          >
            miễn trừ trách nhiệm
          </Link>{" "}
          hoặc{" "}
          <Link
            href="/contact"
            className="font-semibold text-tlc-pine underline underline-offset-4"
          >
            gửi bối cảnh cần thẩm định
          </Link>
          .
        </p>
      </div>
    </main>
  );
}
