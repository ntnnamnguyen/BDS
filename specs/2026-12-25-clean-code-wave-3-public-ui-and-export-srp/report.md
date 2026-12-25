# EXECUTION REPORT: Clean Code Đợt 3 — Tách nhỏ Public UI & Export Renderers theo SRP

> **SPEC nguồn:** `specs/2026-12-25-clean-code-wave-3-public-ui-and-export-srp/spec.md`
> **Ngày hoàn tất:** `2026-12-25 13:51`
> **Chế độ đã chạy:** `/swarm` (4 worker code disjoint + 1 `@verifier-w3` khác model)
> **Model thực tế đã dùng:**
> - Coordinator: `Gemini Neon (High)` (`gemini-4-neon-high`)
> - Workers (`@compare-ui-srp`, `@export-renderers-srp`, `@location-block-srp`, `@financial-lab-srp`): `Gemini Helium (High)` (`gemini-helium-high`)
> - Verifier (`@verifier-w3`): `Gemini Neon (High)` (`gemini-4-neon-high`, khác model với 4 worker code)
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`; số dòng xác thực trực tiếp qua `wc -l` và `git diff -U0`)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi / Quy mô (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/projects/components/compare/ComparisonTableGroups.tsx` | `@compare-ui-srp` | `1115L -> 259L` (`L1-L259`, `< 400L`) | Tách bảng so sánh thành orchestrator; giữ `overflow-x-clip`, `sticky top-[68px]`, `ResponsiveImage`, không bọc `DataTableShell` | `Có` |
| `web/src/features/projects/components/compare/ComparisonCashflowRows.tsx` | `@compare-ui-srp` | `NEW · 358L` (`L1-L358`) | Tách 4 dòng dòng tiền + disclaimer `/q/[code]`, giữ Dòng 1 ngoài `showRow`, dropdown `rounded-[4px]` | `Có` |
| `web/src/features/projects/components/compare/ComparisonPricingRows.tsx` | `@compare-ui-srp` | `NEW · 304L` (`L1-L304`) | Tách nhóm dòng định giá, CSBH và lợi suất cho thuê, ủy quyền `ComparisonCashflowRows` | `Có` |
| `web/src/features/projects/components/compare/ComparisonSecondaryRows.tsx` | `@compare-ui-srp` | `NEW · 393L` (`L1-L393`) | Tách `ComparisonLegalRows`, `ComparisonDensityRows`, `ComparisonAdvisorRows` (giữ deep-link `?tab=financial-lab&unitId=...&flScheme=...`) | `Có` |
| `web/src/features/projects/components/ProjectComparisonMatrix.tsx` | `@compare-ui-srp` | `874L -> 398L` (`L1-L398`, `< 400L`) | Tách thành orchestrator; giữ `ExportShareBar`, `CtaPanel`, 0 chuỗi `zalo` (case-insensitive) | `Có` |
| `web/src/features/projects/components/compare/useComparisonMatrixState.ts` | `@compare-ui-srp` | `NEW · 418L` (`L1-L418`) | Tách state `unitCategory`, `paymentMode`, overrides, render-time URL prop sync và navigation handlers | `Có` |
| `web/src/features/projects/components/compare/comparison-export-builders.ts` | `@compare-ui-srp` | `NEW · 314L` (`L1-L314`) | Tách `buildActiveBenchmarkWithCashflow` (thay thế key `"policy"`, tối đa 3 thẻ), lead context, share config, PNG summary payload | `Có` |
| `web/src/features/projects/components/ComparisonReportPdf.tsx` | `@export-renderers-srp` | `929L -> 398L` (`L1-L398`, `< 400L`) | Tách thành orchestrator PDF; giữ `from "@/lib/export/brand-contract"`, `PdfDocumentShell`, `orientation="landscape"`, 0 `/cdn-cgi/image`, 0 `lineHeight` trên `<View>` | `Có` |
| `web/src/features/projects/components/comparison-pdf/ComparisonPdfCashflowRows.tsx` | `@export-renderers-srp` | `NEW · 268L` (`L1-L268`) | Tách `ComparisonPdfSafeBadge`, `ComparisonPdfUnitTotalRow`, `ComparisonPdfCashflowRows` | `Có` |
| `web/src/features/projects/components/comparison-pdf/ComparisonPdfStyles.ts` | `@export-renderers-srp` | `NEW · 239L` (`L1-L239`) | Tách `comparisonPdfStyles` (`StyleSheet.create`), các style có `lineHeight` chỉ áp dụng cho `<Text>`, 0 vi phạm trên `<View>` | `Có` |
| `web/src/lib/share/summary-card.ts` | `@export-renderers-srp` | `929L -> 91L` (`L1-L91`, `< 400L`) | Giữ `"use client"`, `from "@/lib/export/brand-contract"`, `export { isInAppBrowser } from "@/lib/export/share-client"`, re-export 7 types & `renderSummaryCardPng` | `Có` |
| `web/src/lib/share/summary-card-primitives.ts` | `@export-renderers-srp` | `NEW · 460L` (`L1-L460`) | Tách payload types, constants/fonts/`TONE_STYLES`, canvas helpers (`drawHeaderBanner`, `drawWarningAndFooter`, `drawRoundedRect`, ...) | `Có` |
| `web/src/lib/share/draw-analysis-card.ts` | `@export-renderers-srp` | `NEW · 108L` (`L1-L108`) | Tách `drawAnalysisBody` cho ảnh phân tích tài chính `1080×1350` | `Có` |
| `web/src/lib/share/draw-compare-card.ts` | `@export-renderers-srp` | `NEW · 171L` (`L1-L171`) | Tách `drawCompareBody`, giữ nguyên guard `maxCautionLines = 1` cho bản 3 dự án có `cashflowLabel` | `Có` |
| `web/src/lib/share/draw-quote-card.ts` | `@export-renderers-srp` | `NEW · 197L` (`L1-L197`) | Tách `drawQuoteBody` cho ảnh phiếu tính giá | `Có` |
| `web/src/features/projects/blocks/LocationBlock.tsx` | `@location-block-srp` | `1292L -> 242L` (`L1-L242`) | Giữ export `LocationBlock`, SSR empty fallback, copy address, ghép `LocationPoiPanel` + `LocationMapViewport` | `Có` |
| `web/src/features/projects/blocks/location/useLocationMapbox.ts` | `@location-block-srp` | `NEW · 886L` (`L1-L886`) | Tách khởi tạo Mapbox, theme sync (`dark-v11`/light/satellite), markers, POI filtering, crow-flies line, focus/cleanup | `Có` |
| `web/src/features/projects/blocks/location/LocationMapViewport.tsx` | `@location-block-srp` | `NEW · 245L` (`L1-L245`) | Tách khung bản đồ, style/recenter controls, legend (chỉ dùng `h-1.5 w-1.5 rounded-full` 6px cho 3 chấm màu tại `L146/L155/L164`), fallback `text-tlc-pine-on` | `Có` |
| `web/src/features/projects/blocks/FinancialLabBlock.tsx` | `@financial-lab-srp` | `712L -> 357L` (`L1-L357`) | Tách thành orchestrator; giữ `parseFinancialLabSearchParams`, `buildFinancialLabSharePath`, `buildFinancialLabZaloSummary`, `ScrollRail`/`SplitPane` | `Có` |
| `web/src/features/projects/blocks/financial-lab/FinancialLabControlsPanel.tsx` | `@financial-lab-srp` | `838L -> 643L` (`L1-L643`) | Giữ slider `max={100}`, badge `Vượt mức chuẩn dự án`, dual-theme `--tlc-*`; ủy quyền tab Thanh toán & Stress-test | `Có` |
| `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx` | `@financial-lab-srp` | `736L -> 820L` (`L1-L820`) | Giữ `DataTableShell`, `<ExportShareBar ... />` (0 `zalo` trong block); tách helper/subcomponent cục bộ (`buildSummaryCardPayload`, `RiskNotesCard`, `SchemeComparisonRow`, `SelectedSchemeSidebar`) | `Có` |
| `web/src/features/projects/blocks/financial-lab/useFinancialLabState.ts` | `@financial-lab-srp` | `NEW · 375L` (`L1-L375`) | Tách `useFinancialLabState`, `PAYMENT_OPTION_LABELS`, `FINANCIAL_LAB_MODE_TABS`, URL sync & render-time prop sync | `Có` |
| `web/src/features/projects/blocks/financial-lab/FinancialLabPaymentTabControls.tsx` | `@financial-lab-srp` | `NEW · 212L` (`L1-L212`) | Tách `FinancialLabPaymentAssumptionsGrid` và `FinancialLabPaymentSidebarControls` | `Có` |
| `web/src/features/projects/blocks/financial-lab/FinancialLabStressTabControls.tsx` | `@financial-lab-srp` | `NEW · 102L` (`L1-L102`) | Tách `FinancialLabStressTabControls` (rent-offset checkbox, rent input, opex slider) | `Có` |
| `specs/2026-12-25-clean-code-wave-3-public-ui-and-export-srp/report.md` | `@verifier-w3` | `NEW` | Báo cáo nghiệm thu thực thi Wave 3 | `Có` |

- **Đối chiếu `git status -uall --short`:** Tổng 38 file trước khi ghi `report.md` = đúng **14 file Wave 2 chưa commit** (`web/src/features/investment/policy-*.ts` [5], `web/src/features/projects/compare{,-format,-unit-buckets,-benchmark}.ts` [4], `web/src/server/projects/projects.*.ts` [4], `specs/2026-12-25-clean-code-wave-2-domain-and-server-srp/report.md` [1]) + **24 file thuộc `OWNS` của Wave 3**.
- **File ngoài `OWNS` bị chạm:** `Không có` (0 chỉnh sửa trong `web/scripts/**`, `ComparisonHighlightsStrip.tsx`, `PdfDocumentShell.tsx`, `brand-contract.ts`, `share-client.ts`, `LocationPoiPanel.tsx`, `FinancialLabPolicyScheduleCard.tsx`, hay các file Admin/Server/Prisma).
- **Kiểm tra circular imports (DFS trên toàn bộ 24 file Wave 3):** `CYCLES: NONE`.

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tập trung 1 lần tại `cwd: web/` bởi `@verifier-w3` sau khi cả 4 worker hoàn tất và fix xong lỗi vòng reject)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | Exit code `0` (`prisma generate` 116ms + `cf workers types` + `tsc --noEmit` 0 errors) |
| `pnpm lint` | `PASS` | Exit code `0` (`eslint`, 0 errors, 0 warnings) |
| `pnpm test` | `PASS` | Exit code `0` — **`128/128` tests passed, `0` failed, `0` skipped** (`test-admin-contracts.mjs` 22/22, `test-domain-services.ts` 47/47, `test-sales-policy-engine.ts` 15/15, `test-quotes.ts` 8/8, `test-layout-contracts.mjs` 5/5, `test-export-contracts.mjs` **6/6**, `test-media-pipeline.ts` 8/8, `test-d1-readiness.mjs` 5/5, `test-error-diagnostics.ts` 7/7, `test-image-presentation.ts` 5/5) |
| `pnpm build` | `PASS` | Exit code `0` (`Build complete.`, tất cả routes public/admin/API đóng gói thành công) |
| `pnpm seo:release-check` | `PASS` | Exit code `0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` *(mặc định)* | `PASS` | Exit code `0` (chạy với `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`) — `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` |
| `node scripts/verify-layout-invariants.mjs --routes="...4 compare cashflow routes..."` | `PASS` | Exit code `0` — `Summary: 24/24 combos passed (4 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` |
| Playwright 3-project `htls_loan` PDF & PNG export smoke test | `PASS` | Route `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake%2Ccelestine-westlake&unit=2pn&pay=htls_loan` → `HTTP_STATUS: 200`, `PAGE_ERRORS: 0`, 0 client/export console errors (chỉ có 4 log D1 dev mock-fallback mặc định); PDF tải thành công (`56,570` bytes, `%PDF-`, 3 trang A4 Landscape Light Mode); PNG tải thành công (`262,114` bytes, `1080×1350`) |

---

## 3. Kiểm tra UI & Export thực tế (Playwright Headless)

- **Trang đã kiểm tra:**
  - Bộ 10 route mặc định (`60/60` combos) qua `pnpm layout:check`.
  - 4 route `/projects/compare` dòng tiền (`24/24` combos):
    - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=early_payment`
    - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=installment`
    - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=htls_loan`
    - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cbiet-thu-ciputra-khu-k-t&unit=2pn&pay=htls_loan`
  - Xuất PDF & PNG 3 dự án `htls_loan`: `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake%2Ccelestine-westlake&unit=2pn&pay=htls_loan`.
- **Runtime page errors / client console errors:** `0` (`PAGE_ERRORS: 0 []`).

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (tràn ngang, `<h1>`, `.metric-value`, `MetaList`, `rounded-full`) |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` | `PASS` | `0` vi phạm trên cả `60/60` mặc định và `24/24` compare dòng tiền |
| `480px` | `PASS` | `PASS` | `0` vi phạm trên cả `60/60` mặc định và `24/24` compare dòng tiền |
| `1440px` | `PASS` | `PASS` | `0` vi phạm; kiểm tra trực quan PDF 3 trang (`compare-3-projects-htls.pdf`) & PNG `1080×1350` (`compare-3-projects-htls.png`) qua `read_file`: không cắt chữ, không tràn đáy card, guard `maxCautionLines = 1` giữ sạch 3 card + hộp rủi ro + chân trang |

---

## 4. Kết quả kiểm định chống gian lận test (`@verifier-w3`)

- [x] **Không xóa hay làm yếu assertion/test case cũ:** `git status --short web/scripts/` và `git diff web/scripts/` đều rỗng (0 file test bị chạm).
- [x] **Không thêm `.skip` / `.todo` / `if (false)`:** Grep toàn bộ 24 file Wave 3 trả về `NONE_FOUND`.
- [x] **Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any`:** Grep toàn bộ 24 file Wave 3 trả về `NONE_FOUND`.
- [x] **Không vi phạm Runtime `workerd` & Editorial v4:**
  - `node:fs`, `eval(`, `new Function`, `@/server/` trong Client Components: `NONE_FOUND`.
  - `text-white` cứng: `NONE_FOUND`.
  - `rounded-full`: chỉ có đúng 3 chấm trạng thái `h-1.5 w-1.5` (6px) trong `LocationMapViewport.tsx:L146,L155,L164` (hợp lệ theo chuẩn `≤ 6px`).
  - `zalo` trong `ProjectComparisonMatrix.tsx`: `NONE_FOUND`.
  - `/cdn-cgi/image` và `lineHeight` trên `<View>` trong PDF templates: `NONE`.
- [x] **Đã đối chiếu trực tiếp file path, `wc -l`, import DAG (acyclic) và `git diff -U0`** với toàn bộ báo cáo.

**Ghi chú các vòng reject/sửa lỗi (`/swarm`):**
- **Post #23 (`@verifier-w3` → `@financial-lab-srp` [reject]):** `pnpm typecheck` báo lỗi `TS2345` tại `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx:576` (`stressWarningMessage` kiểu `string | null` truyền vào `buildSummaryCardPayload` yêu cầu `string`). Đã sửa sạch tại `L42` (`string | null`, không `as any`) và pass ở Post #25.
- **Post #24 (`@verifier-w3` → `@export-renderers-srp` [reject]):** `pnpm typecheck` báo 5 lỗi (`TS2769` ở `L67` do `PdfRowStyle` dùng `readonly` tuple; `TS2322` ở `L61/L366/L374/L382` cho `labelStyle`; `TS2345` ở `L81/L386` cho `bulletStyle`) tại `web/src/features/projects/components/ComparisonReportPdf.tsx`. Đã sửa bằng union types chuẩn (`PdfRowStyle`, `PdfLabelStyle`, `PdfBulletStyle` tại `L36-L45`, giữ file ở `398L < 400L`, không `as any`) và pass ở Post #26.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có sai lệch chức năng hay vi phạm ràng buộc`. Ghi nhận 2 chi tiết vận hành để minh bạch:
  1. `FinancialLabResultsPanel.tsx` đi từ `736L` → `820L` do được tách thành các helper/subcomponent cục bộ bên trong file nhằm bảo toàn tuyệt đối các static contract hiện hữu (`DataTableShell`, `ExportShareBar`, `heading="Chia sẻ kịch bản"`, zero `zalo`) trong khi SPEC không áp giới hạn `< 400L` cho file này (chỉ áp `< 400L` cho 4 file Lane 1 & Lane 2 — cả 4 đều đạt: `259L`, `398L`, `398L`, `91L`).
  2. Trên môi trường Linux chạy kiểm thử không cài `/opt/microsoft/msedge/msedge`, đã truyền biến môi trường `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome` được hỗ trợ sẵn trong `web/scripts/verify-layout-invariants.mjs:L440` (không sửa script).
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  - `web/src/features/projects/components/compare/useComparisonMatrixState.ts` (`418L`) và `web/src/features/projects/blocks/financial-lab/useFinancialLabState.ts` (`375L`): xác nhận render-time prop/URL sync không gây vòng lặp re-render khi đổi `unit`/`pay`/`flScheme` nhanh.
  - `web/src/features/projects/blocks/location/useLocationMapbox.ts` (`886L`): xác nhận cleanup listener/marker Mapbox khi chuyển dark/light theme hoặc đổi style bản đồ (satellite/street).
  - `web/src/lib/share/draw-compare-card.ts` (`171L`): xác nhận khoảng cách đáy card và `maxCautionLines = 1` cho đủ trường hợp 2 và 3 dự án có/không có `cashflowLabel`.
