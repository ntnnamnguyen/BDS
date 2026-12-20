# EXECUTION REPORT: Layout migrate CTA + Share strips (SPEC L2)

> **SPEC nguồn:** `specs/2026-12-20-layout-migrate-cta-share/spec.md`
> **Ngày hoàn tất:** 2026-12-20 15:40
> **Chế độ đã chạy:** `/swarm`
> **Model:** Verifier (`@verifier`) là model khác với worker.
> **Kết luận tổng thể:** `PASS` (lệnh tự động do verifier chạy; `/browser` 24 ô do coordinator chạy và báo cáo ở board #9, verifier không tự kiểm lại bằng mắt)

## 1. File đã thay đổi (đối chiếu `OWNS`)

| File | Lane | Dòng (1-based) | Tóm tắt | OWNS? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/components/ui/layout-compositions.tsx` | cta-nav | L8, L15, L38, L44, L63–65, L97–99, L130–132 | `headingAs` h2/h3 cho `CtaPanel` | Có |
| `web/src/features/projects/components/detail/ConsultationSidebar.tsx` | cta-nav | L1, L30–49 | CTA → `CtaPanel` trong wrapper sticky | Có |
| `web/src/components/layout/FooterCtaBanner.tsx` | cta-nav | L7–8, L20–36 | → `CtaPanel` | Có |
| `web/src/features/projects/components/ProjectComparisonMatrix.tsx` | cta-nav | L8, L381–404 | CTA → `CtaPanel`, trigger label ngắn | Có |
| `web/src/features/insights/mdx/components/ContactCta.tsx` | cta-nav | L2, L5–18 | → `CtaPanel` | Có |
| `web/src/app/(public)/about/page.tsx` | cta-nav | L4, L63–81 | ActionBar + SocialLinks tách tầng | Có |
| `web/src/features/projects/components/ProjectDetailView.tsx` | cta-nav | L4, L203–212 | `RelatedLinksGrid` | Có |
| `web/src/features/leads/components/PrivateContactFormClient.tsx` | share-strips | L13–17, 41–42, 55–56, 110–115 | `triggerSize`/`triggerFit` | Có |
| `web/src/features/investment/components/LazyReportDownloadButton.tsx` | share-strips | L6–10…57–83 | `LuxuryButton` | Có |
| `web/src/features/investment/components/ForwardCalculatorPanel.tsx` | share-strips | L642–674 | ActionBar md + ScenarioShareBar | Có |
| `web/src/features/investment/components/ReverseBudgetPanel.tsx` | share-strips | L471–501 | 2 tầng | Có |
| `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx` | share-strips | L309–328 | ScenarioShareBar | Có |
| `web/src/features/quotes/components/QuoteExportActions.tsx` | share-strips | L7, 63–70, 86, 93 | LuxuryButton, "Copy lời nhắn" | Có |
| `web/scripts/test-admin-contracts.mjs` | share-strips | L977–1085 (Test 21, append) | contract test mới | Có |

- Các file uncommitted khác (`DESIGN_SYSTEM.md`, `globals.css`, `button.tsx`, `luxury-button.tsx`, `layout-primitives.tsx`, `scenario-share-bar.tsx`, `data-table-shell.tsx`) thuộc SPEC L1 đã có từ trước. `package.json`, `pnpm-lock.yaml`, `test-quotes.ts` không đổi.
- **File ngoài OWNS bị chạm:** Không có (ngoài L1). Line ranges lấy theo báo cáo worker (#5, #6); `git diff --stat` khớp 19 file đã sửa.

## 2. Lệnh kiểm tra (`cd web`, một lần, exit code 0)

| Lệnh | Trạng thái | Đầu ra |
| :--- | :---: | :--- |
| `pnpm typecheck` | PASS | 0 errors |
| `pnpm lint` | PASS | 0 errors |
| `pnpm test` | PASS | `ℹ tests 21/43/9/8` = **81/81**, `ℹ fail 0`, `ℹ skipped 0` |
| `pnpm build` | PASS | `✓ built in 2.60s` (final), chỉ cảnh báo `INEFFECTIVE_DYNAMIC_IMPORT` của vinext |
| `pnpm seo:release-check` | PASS | `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated`; `EXIT 0` |

## 3. Kiểm tra UI `/browser`

> [!NOTE]
> Verifier không có công cụ trình duyệt. Số đo dưới đây do `@coordinator` chạy `/browser` trên `http://localhost:3001` và báo cáo ở board #9 (screenshot: `/home/namnt/.gemini/antigravity/brain/0f928613-9f34-4b58-b98d-cdbf45f3c233/browser_evidence/c0dffc62-4cc6-4ff6-a506-b53c578351ac/final_step_30.png`). Verifier chỉ chạy SSR smoke `curl` (4 route 200, 1 `<h1>` mỗi route; trang chi tiết dự án chứa `no such table` — lỗi D1 cục bộ `main.projects`/`main.project_sales_policies`, fallback dự kiến).

| Viewport | Light | Dark (`.dark`) |
| :--- | :---: | :---: |
| 393px | PASS | PASS |
| 480px | PASS | PASS |
| 1440px | PASS | PASS |

Áp dụng cho cả 4 bề mặt (24 ô PASS):
- `/analysis`: Forward ActionBar 3 nút 40/40/40px, 0 overflow; Forward ScenarioShareBar 36/36px; Reverse ScenarioShareBar 36/36/36px, "Copy lời nhắn" không xuống dòng ở 1440px; "Nhờ cố vấn lọc dự án" 40px ở tầng dưới `border-t`. `<h1>` 1 dòng (26/28/48px); `htmlW<=innerWidth`.
- `/projects/starlake-the-prime-k8ct1`: ConsultationSidebar heading căn trái, nút `w-full` 44px; FinLab ScenarioShareBar 36/36/36px, không L-shape; RelatedLinksGrid 46px, FooterCtaBanner 44px; `<h1>` 1 dòng.
- `/projects/compare`: CtaPanel `w-full` 44px xếp chồng ở 393/480, 1 hàng ở 1440; `<h1>` 1 dòng.
- `/about`: 2 CTA 44px và SocialLinks 40px (393/480) / 44px (1440) ở 2 tầng; `<h1>` 1 dòng.
- Console/hydration errors: 0; 404 assets: 0; `rounded-full` trên nút/badge: 0.

---

## 4. Chống gian lận test

- [x] Không xóa/làm yếu assertion: `git diff -U0` không có dòng `-` chứa `assert`/`test(`.
- [x] Không `.skip(` / `.todo(` / `if (false)` ở dòng thêm.
- [x] Không `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` ở dòng thêm.
- [x] `text-white`/`bg-white`/`rounded-full` chỉ xuất hiện trong assertion phủ định (`!src.includes(...)`) của `test-admin-contracts.mjs`; 0 hit trong code UI thêm mới.
- [x] `layout-compositions.tsx` không có `"use client"`; `ConsultationSidebar.tsx` không có `@container`.
- [x] Không `git commit` / `pnpm deploy`.

## 5. Sai lệch & Rủi ro

- **Sai lệch:** Không có. (`/browser` do coordinator thực hiện, verifier không tái kiểm bằng mắt.)
- **Cần review:** (1) lỗi D1 cục bộ `no such table` (fallback dự kiến); (2) `ConsultationSidebar` với `className="dark:bg-tlc-surface"` trong wrapper sticky.
