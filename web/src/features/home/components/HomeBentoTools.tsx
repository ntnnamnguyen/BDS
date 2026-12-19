import Link from "next/link";
import {
  ArrowRight,
  BookOpen,
  Calculator,
  Scale,
  ShieldCheck,
} from "lucide-react";

export function HomeBentoTools() {
  return (
    <section
      className="border-b border-tlc-border bg-tlc-surface py-10 sm:py-14 lg:py-16"
      aria-labelledby="home-bento-heading"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <div className="mb-6 max-w-2xl space-y-2 sm:mb-8">
          <div
            className="h-[1.5px] w-9 rounded-none bg-tlc-brand-gold"
            aria-hidden="true"
          />
          <h2
            id="home-bento-heading"
            className="pt-0.5 font-heading text-[length:var(--text-fluid-h2)] font-medium leading-[1.25] tracking-[-0.01em] text-tlc-ink"
          >
            4 công cụ kiểm chứng trước khi quyết định
          </h2>
        </div>

        <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:gap-6">
          {/* Tool 1: Projects & 6 Legal Milestones */}
          <Link
            href="/projects"
            className="group flex flex-col justify-between gap-5 rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 transition-colors hover:border-tlc-pine focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine sm:p-6 dark:bg-tlc-surface"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-tlc-pine">
                  <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                  Hồ sơ thực địa &amp; 6 mốc pháp lý
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-tlc-muted transition-transform group-hover:translate-x-0.5 group-hover:text-tlc-bronze"
                  aria-hidden="true"
                />
              </div>
              <h3 className="font-heading text-[length:var(--text-fluid-h3)] font-medium leading-snug text-tlc-ink">
                Dự án có vướng pháp lý hay điểm bất lợi nào bị giấu?
              </h3>
            </div>

            {/* Micro-UI: 6-step legal bar + warning line */}
            <div className="space-y-2.5 rounded-[4px] border border-tlc-border bg-tlc-canvas/60 p-3.5 dark:bg-tlc-elevated/50">
              <div className="flex items-center justify-between text-xs">
                <span className="font-normal text-tlc-body">
                  Thang 6 mốc pháp lý gốc
                </span>
                <span className="metric-value font-sans font-semibold text-tlc-safe">
                  5/6 mốc đã xác minh
                </span>
              </div>
              <div className="grid grid-cols-6 gap-1" aria-hidden="true">
                {[0, 1, 2, 3, 4].map((idx) => (
                  <span
                    key={idx}
                    className="h-[2px] rounded-none bg-tlc-safe"
                  />
                ))}
                <span className="h-[2px] rounded-none bg-tlc-border-strong" />
              </div>
              <p className="border-l-2 border-tlc-warn pl-2.5 text-xs text-tlc-body">
                <span className="font-medium text-tlc-warn">
                  Cân nhắc nếu:{" "}
                </span>
                Ưu tiên bàn giao ngay hoặc ngại mật độ giờ cao điểm.
              </p>
            </div>
          </Link>

          {/* Tool 2: Side-by-side Compare & PDF */}
          <Link
            href="/projects/compare"
            className="group flex flex-col justify-between gap-5 rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 transition-colors hover:border-tlc-pine focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine sm:p-6 dark:bg-tlc-surface"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-tlc-pine">
                  <Scale className="h-4 w-4" aria-hidden="true" />
                  So sánh song song &amp; Xuất PDF
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-tlc-muted transition-transform group-hover:translate-x-0.5 group-hover:text-tlc-bronze"
                  aria-hidden="true"
                />
              </div>
              <h3 className="font-heading text-[length:var(--text-fluid-h3)] font-medium leading-snug text-tlc-ink">
                Giữa 2–3 dự án cùng tầm tiền, phương án nào hợp lý hơn?
              </h3>
            </div>

            {/* Micro-UI: 2-column compact diff */}
            <div className="space-y-2.5 rounded-[4px] border border-tlc-border bg-tlc-canvas/60 p-3.5 dark:bg-tlc-elevated/50">
              <div className="flex items-center justify-between gap-2">
                <span className="shrink-0 whitespace-nowrap rounded-[4px] border border-tlc-pine-border bg-tlc-pine-tint px-2 py-0.5 text-[11px] font-medium text-tlc-pine">
                  Chỉ hiện điểm khác biệt
                </span>
                <span className="metric-value font-sans text-[11px] text-tlc-muted">
                  Tối đa 3 dự án
                  <span className="hidden sm:inline"> · PDF / Ảnh</span>
                </span>
              </div>
              <div className="grid grid-cols-2 gap-2.5 text-xs">
                <div className="min-w-0 rounded-[4px] border border-tlc-border bg-tlc-elevated px-3 py-2">
                  <p className="font-normal text-tlc-muted">Dự án A</p>
                  <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-sans font-semibold text-tlc-ink">
                    <span className="metric-value text-tlc-pine">118 tr/m²</span>
                    <span className="metric-value text-[11px] font-normal text-tlc-body">
                      6/6 mốc
                    </span>
                  </p>
                </div>
                <div className="min-w-0 rounded-[4px] border border-tlc-border bg-tlc-elevated px-3 py-2">
                  <p className="font-normal text-tlc-muted">Dự án B</p>
                  <p className="mt-0.5 flex flex-wrap items-baseline gap-x-2 gap-y-0.5 font-sans font-semibold text-tlc-ink">
                    <span className="metric-value text-tlc-pine">94 tr/m²</span>
                    <span className="metric-value text-[11px] font-normal text-tlc-body">
                      4/6 mốc
                    </span>
                  </p>
                </div>
              </div>
            </div>
          </Link>

          {/* Tool 3: Financial Stress-Test */}
          <Link
            href="/analysis"
            className="group flex flex-col justify-between gap-5 rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 transition-colors hover:border-tlc-pine focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine sm:p-6 dark:bg-tlc-surface"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-tlc-pine">
                  <Calculator className="h-4 w-4" aria-hidden="true" />
                  Stress-Test dòng tiền sau ân hạn 0%
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-tlc-muted transition-transform group-hover:translate-x-0.5 group-hover:text-tlc-bronze"
                  aria-hidden="true"
                />
              </div>
              <h3 className="font-heading text-[length:var(--text-fluid-h3)] font-medium leading-snug text-tlc-ink">
                Hết ưu đãi lãi suất, mỗi tháng phải gánh gốc + lãi bao nhiêu?
              </h3>
            </div>

            {/* Micro-UI: 3 interest rate stress columns (financial table data keeps Mono) */}
            <div className="grid grid-cols-3 gap-2 rounded-[4px] border border-tlc-border bg-tlc-canvas/60 p-3 text-center sm:p-3.5 dark:bg-tlc-elevated/50">
              <div className="min-w-0 rounded-[4px] border border-tlc-border bg-tlc-elevated px-1.5 py-2 sm:px-2">
                <p className="metric-value font-mono text-[10.5px] font-medium text-tlc-safe sm:text-[11px]">
                  8,5% / năm
                </p>
                <p className="mt-0.5 text-[11px] text-tlc-muted">Cơ sở</p>
              </div>
              <div className="min-w-0 rounded-[4px] border border-tlc-border bg-tlc-elevated px-1.5 py-2 sm:px-2">
                <p className="metric-value font-mono text-[10.5px] font-medium text-tlc-warn sm:text-[11px]">
                  11,0% / năm
                </p>
                <p className="mt-0.5 text-[11px] text-tlc-muted">Thận trọng</p>
              </div>
              <div className="min-w-0 rounded-[4px] border border-tlc-border bg-tlc-elevated px-1.5 py-2 sm:px-2">
                <p className="metric-value font-mono text-[10.5px] font-medium text-tlc-risk sm:text-[11px]">
                  12,5% / năm
                </p>
                <p className="mt-0.5 text-[11px] text-tlc-muted">Căng thẳng</p>
              </div>
            </div>
          </Link>

          {/* Tool 4: Field Reports & Expert Insights */}
          <Link
            href="/expert-insights"
            className="group flex flex-col justify-between gap-5 rounded-[4px] border border-tlc-border bg-tlc-elevated p-5 transition-colors hover:border-tlc-pine focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine sm:p-6 dark:bg-tlc-surface"
          >
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-3">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-tlc-pine">
                  <BookOpen className="h-4 w-4" aria-hidden="true" />
                  Báo cáo thực địa &amp; Nhật ký công trường
                </span>
                <ArrowRight
                  className="h-4 w-4 shrink-0 text-tlc-muted transition-transform group-hover:translate-x-0.5 group-hover:text-tlc-bronze"
                  aria-hidden="true"
                />
              </div>
              <h3 className="font-heading text-[length:var(--text-fluid-h3)] font-medium leading-snug text-tlc-ink">
                Tiến độ thật ngoài công trường &amp; mặt bằng giá đang đổi ra
                sao?
              </h3>
            </div>

            {/* Micro-UI: 30s TL;DR card */}
            <div className="space-y-1.5 rounded-[4px] border border-tlc-border bg-tlc-canvas/60 p-3.5 dark:bg-tlc-elevated/50">
              <p className="font-sans text-xs font-medium text-tlc-bronze">
                Tóm tắt 30 giây · Có biểu đồ &amp; ảnh thật
              </p>
              <p className="font-heading text-xs italic leading-relaxed text-tlc-body">
                Kết luận nhanh đầu bài kèm biểu đồ &amp; nguồn đối chiếu.
              </p>
            </div>
          </Link>
        </div>
      </div>
    </section>
  );
}
