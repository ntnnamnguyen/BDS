# EXECUTION REPORT: Layout migrate tables + splits (SPEC L3)

> **SPEC nguồn:** `specs/2026-12-20-layout-migrate-tables-splits/spec.md`
> **Ngày hoàn tất:** 2026-12-20 16:00
> **Chế độ đã chạy:** `/swarm`
> **Verifier (`@verifier`):** model khác worker; chạy lệnh tự động. `/browser` do coordinator chạy (verifier không có trình duyệt).
> **Kết luận tổng thể:** `PASS` (kèm 2 follow-up ngoài phạm vi, mục 5)

## 1. File đã thay đổi (đối chiếu `OWNS`)

Line ranges theo báo cáo worker (#15, #16); verifier không đo lại bằng `git diff -U0`.

| File | Lane | Dòng (1-based) | Tóm tắt | OWNS? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx` | tables | L5, L340, L352–356, L505 | `DataTableShell` + `text-balance` | Có |
| `web/src/features/projects/blocks/financial-lab/FinancialLabPolicyScheduleCard.tsx` | tables | L6, L91/L195, L197/L260 | 2 bảng → `DataTableShell` | Có |
| `web/src/features/quotes/components/PublicQuoteView.tsx` | tables | L13, L370–375, L417 | `DataTableShell` giữ `scrollerClassName="overflow-x-auto"` | Có |
| `web/src/features/insights/components/markdown-blocks.tsx` | tables | L4, L182–186, L219 | `DataTableShell framed` | Có |
| `web/src/features/projects/components/compare/ComparisonTableGroups.tsx` | tables | L86, L108, L114 | `min-w-0`/`break-words`; không dùng `DataTableShell` | Có |
| `web/scripts/test-admin-contracts.mjs` | tables | L1087–1118 | Test 22 (append; 21 test cũ giữ nguyên) | Có |
| `web/src/features/projects/blocks/FinancialLabBlock.tsx` | splits-specs | L7, L416–503 | `SplitPane ratio="5-7"` | Có |
| `web/src/features/projects/blocks/FloorPlanBlock.tsx` | splits-specs | L283 | grid `min-w-0` | Có |
| `web/src/features/projects/blocks/floor-plan/FloorPlanViews.tsx` | splits-specs | L7, L224, L342, L354, L383–447, L552, L562 | `SpecGrid`, `min-w-0`, `text-balance` | Có |

- **File ngoài OWNS bị chạm:** Không có. `package.json`, `pnpm-lock.yaml`, `test-quotes.ts`, `data-table-shell.tsx` không đổi.

## 2. Lệnh kiểm tra (`cd web`, exit code 0)

| Lệnh | Trạng thái | Đầu ra |
| :--- | :---: | :--- |
| `pnpm typecheck` | PASS | 0 errors |
| `pnpm lint` | PASS | 0 errors |
| `pnpm test` | PASS | tests 22 / 43 / 9 / 8 = **82/82**, `fail 0`, `skipped 0` |
| `pnpm build` | PASS | thành công |
| `pnpm seo:release-check` | PASS | `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |

## 3. Kiểm tra UI `/browser` (do `@coordinator` chạy, `http://localhost:3001`)

Screenshot: `/home/namnt/.gemini/antigravity/brain/0f928613-9f34-4b58-b98d-cdbf45f3c233/browser_evidence/e206f735-c4d6-479a-8999-05d737420f21/final_step_65.png`

Lỗi D1 cục bộ có sẵn (`no such table: main.projects` / `project_sales_policies` / `articles`); 0 React/hydration errors, 0 asset 404.

| Viewport | Light | Dark |
| :--- | :---: | :---: |
| 393px | PASS* | PASS* |
| 480px | PASS | PASS |
| 1440px | PASS | PASS |

\* Ngoại lệ ngoài phạm vi ở 393px: xem mục 5.

- `/projects/starlake-the-prime-k8ct1?tab=financial-lab`: 393/480px — 2 `DataTableShell` có scroll hint + fade, cột 1 sticky, không tràn ngang (`387<=393`, `474<=480`). 1440px — `SplitPane` Controls `w=420.66px` / Results `w=615.34px` (≈5:7), không clip.
- Tab `floor-plan`: 393/480px — `SpecGrid` 0 chồng/0 clip, nút "Phóng to" không bị clip. 1440px — Sidebar 4 cột trái (`w=326px`), Stage 8 cột phải (`w=808px`).
- `/projects/compare`: 6 combo PASS — `<thead>` sticky tại `y=68`, ancestor `overflow-x-clip`, không tràn ngang.
- `/expert-insights`: 10 bài đều không có bảng markdown trong fixture (dùng MDX `DataTable`), nên `markdown-blocks.tsx` chưa được kiểm tra bằng mắt; trang không tràn ngang.

## 4. Chống gian lận test

- [x] Không xóa/làm yếu assertion: `git diff -U0 web/scripts` không có dòng `-`.
- [x] Không `.skip`/`.todo`/`if (false)`.
- [x] Không `@ts-ignore`/`@ts-expect-error`/`eslint-disable`/`as any`.
- [x] `text-white`/`bg-white`/`rounded-full` chỉ trong assertion phủ định.
- [x] `ComparisonTableGroups.tsx` giữ `overflow-x-clip` (L52) và `sticky top-[68px]` (L59), không import `DataTableShell`.
- [x] Không `git commit` / `pnpm deploy`.

## 5. Sai lệch & Rủi ro (follow-up ngoài `OWNS`)

- **Sai lệch so với SPEC:** Không có.
- **Follow-up 1 (tràn ngang 393px):** card tóm tắt tòa tháp tràn `-81px` (`wheelShifted=true`) ở `web/src/features/projects/blocks/floor-plan/FloorPlanTowerHeader.tsx:L205-L218` (`grid-cols-2` thiếu `min-w-0`, `.metric-value` `nowrap` cho text tự do). Ngoài OWNS L3.
- **Follow-up 2:** bài viết dùng MDX `DataTable` (`web/src/features/insights/mdx/components/DataTable.tsx:L53`), chưa dùng `DataTableShell`. Ngoài OWNS L3.
- **Ghi chú:** `FinancialLabControlsPanel.tsx` còn `lg:col-span-5` (L136), vô hại bên trong slot `SplitPane`.
