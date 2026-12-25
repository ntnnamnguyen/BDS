# EXECUTION REPORT: Hợp nhất Nguồn chân lý Dòng tiền (Policy Engine 3 giai đoạn), Đồng bộ Stress-Test & Deep-link Compare → Financial Lab

> **SPEC nguồn:** `specs/2026-12-25-cashflow-engine-consistency-and-deeplink-sync/spec.md`
> **Ngày hoàn tất:** `2026-12-25`
> **Chế độ đã chạy:** `Orchestrator (Neon + Helium)`
> **Model thực tế đã dùng:**
> - Planner: `Gemini Neon (High)` (`gemini-4-neon-high`)
> - Executor: `Gemini Helium (High)` (`gemini-helium-high`)
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`; số dòng xác thực trực tiếp qua `wc -l` và `git diff -U0`)*

| File (`repo-relative`) | Lane sở hữu | Quy mô (`wc -l`) & Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/investment/policy-loan.ts` | `@cashflow-sync-orchestrator` | `479L` · `L23-L26`, `L65-L191`, `L304-L470` | Mở rộng `PolicyLoanBreakdown` thêm 4 trường optional (`principalGraceMonths?`, `postHtlsGraceMonths?`, `postHtlsGraceMonthlyPayment?`, `amortizingStartMonthOffset?`); hỗ trợ đủ 3 giai đoạn vay khi `principalGraceMonths > effectiveHtlsMonths`; giữ `EARLY_PAYOFF` tất toán tại `htlsEndMonthOffset` và đưa Giai đoạn 2 vào `fullTermCashflows` | `Có` |
| `web/src/features/investment/policy-engine.ts` | `@cashflow-sync-orchestrator` | `482L` · `L205-L247`, `L378-L383` | Tinh chỉnh `collectInfeasibleReasons` (loại bỏ `totalBuyerEquity` để không đánh rớt oan vì 5% sổ hồng; `EARLY_PAYMENT` so với `earlyPaymentUpfrontEquity`; phân tách thông điệp vượt vốn ký HĐMB vs vượt vốn đến bàn giao) | `Có` |
| `web/src/features/investment/share-params.ts` | `@cashflow-sync-orchestrator` | `866L` · `L246-L247`, `L289-L334`, `L472-L537`, `L655-L693`, `L765-L782` | Bổ sung `maxEquityBudget` (`flMaxEq`) & `maxMonthlyPaymentBudget` (`flMaxPay`) vào `FinancialLabShareScenario`, `FINANCIAL_LAB_QUERY_KEYS`, `FINANCIAL_LAB_PARAM_BOUNDS`, `parseFinancialLabSearchParams`, `buildFinancialLabSharePath` (chỉ xuất khi `> 0`) | `Có` |
| `web/src/features/projects/blocks/financial-lab/useFinancialLabState.ts` | `@cashflow-sync-orchestrator` | `397L` · `L118-L131`, `L167-L172`, `L292-L336`, `L390` | Khởi tạo `maxEquityBudget`/`maxMonthlyPaymentBudget` từ `initialScenario`; chặn ghi đè `flPrice`/`flRent` khi `initialUnitId` sync trùng `selectedUnitId` lúc mount; tính & expose `stressLoan` (ưu tiên `activeEvaluatedScheme?.loan`, fallback gói vay đầu tiên); đồng bộ `interestData` & `activePostGracePayment` theo `stressLoan` | `Có` |
| `web/src/features/projects/blocks/FinancialLabBlock.tsx` | `@cashflow-sync-orchestrator` | `382L` · `L109-L135`, `L152-L176`, `L238-L239` | Gắn `maxEquityBudget`/`maxMonthlyPaymentBudget` vào `buildFinancialLabSharePath`; đồng bộ `buildZaloText` theo `state.stressLoan`; truyền `hasOfficialSalesPolicy` & `requestedLtvPercent` sang `FinancialLabResultsPanel`; giữ nguyên 3 identifier static-contract (`parseFinancialLabSearchParams`, `buildFinancialLabSharePath`, `buildFinancialLabZaloSummary`) | `Có` |
| `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx` | `@cashflow-sync-orchestrator` | `949L` · `L16`, `L41-L99`, `L174-L263`, `L512-L520`, `L572-L820` | Hợp nhất Tab 2 `Stress-test`, `maxBarPayment`, `stressWarningMessage`, và PNG `buildSummaryCardPayload` (chế độ `stress`) theo `stressLoan`; thêm thanh Giai đoạn 2 khi `postHtlsGraceMonths > 0`; thêm chú thích 1 dòng khi `requestedLtvPercent > stressLoan.maxLtvPercent`; hiển thị nhãn `KPBT 2% (ước tính)` khi `isKpbtEstimated === true` | `Có` |
| `web/src/features/projects/components/compare/ComparisonSecondaryRows.tsx` | `@cashflow-sync-orchestrator` | `422L` · `L352-L387` | Bổ sung `flPrice`, `flLtv`, `flRent` (mặc định `0` nếu không có giá thuê) vào deep-link `Mở lịch đóng tiền chi tiết →` sang `FinancialLab`; mở link cả khi căn mẫu lấy từ `PRICING_TABLE` | `Có` |
| `web/scripts/test-sales-policy-engine.ts` | `@cashflow-sync-orchestrator` | `1641L` · `L1409-L1641` *(chỉ append)* | Append test kiểm chứng gói vay 3 giai đoạn (`htlsMonths=24`, `principalGraceMonths=36`), tương thích ngược (`<= 24`), và `Feasibility Gate` (`EARLY_PAYMENT`, 5% sổ hồng, ký HĐMB vs bàn giao) | `Có` |
| `web/scripts/test-domain-services.ts` | `@cashflow-sync-orchestrator` | `4177L` · `L4086-L4177` *(chỉ append)* | Append test round-trip `flMaxEq`/`flMaxPay` (bỏ qua khi `<= 0`, xóa giá trị bẩn) và deep-link parity (`flPrice`, `flLtv`, `flRent=0`, `flScheme`) | `Có` |
| `specs/2026-12-25-cashflow-engine-consistency-and-deeplink-sync/report.md` | `@cashflow-sync-orchestrator` | `NEW` | Báo cáo nghiệm thu thực thi SPEC A | `Có` |

- **`git diff --stat` (9 file sản phẩm/test):** `9 files changed, 810 insertions(+), 96 deletions(-)`
- **File ngoài `OWNS` bị chạm:** `Không có` (chỉ có 2 thư mục `specs/` mới tạo từ bước lập SPEC).

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

Chạy tại `cwd: web/`:

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | Exit code `0` — `Generated Prisma Client (7.10.1)`, `.cloudflare/types/index.d.ts`, `tsc --noEmit` `0 errors` |
| `pnpm lint` | `PASS` | Exit code `0` — `eslint` `0 errors, 0 warnings` |
| `pnpm test` | `PASS` | Exit code `0` — **`130/130` tests passed, `0` failed, `0` skipped** (`22 + 48 + 16 + 8 + 5 + 6 + 8 + 5 + 7 + 5`; thêm 1 suite mới trong `test-domain-services.ts` → `48/48` và 1 suite mới trong `test-sales-policy-engine.ts` → `16/16`) |
| `pnpm build` | `PASS` | Exit code `0` — `Build complete.` |
| `pnpm seo:release-check` | `PASS` | Exit code `0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` *(10 route mặc định)* | `PASS` | Exit code `0` (chạy với `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`) — `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` |
| `verify-layout-invariants.mjs` *(4 route compare dòng tiền)* | `PASS` | Exit code `0` — `Summary: 24/24 combos passed (4 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` |
| `pnpm prisma:validate` | `N/A` | Không thay đổi `web/prisma/schema.prisma` |

---

## 3. Kiểm tra UI `layout:check` (Playwright Headless)

- **Route đã kiểm tra:** 10 route mặc định (`60/60`) + 4 route `/projects/compare` dòng tiền (`24/24`: `early_payment`, `installment`, `htls_loan`, trộn chung cư + biệt thự).
- **Console / Runtime errors:** `0` vi phạm.

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` | `PASS` | `60/60` mặc định + `24/24` compare dòng tiền: `LAYOUT_INVARIANTS_OK` |
| `480px` | `PASS` | `PASS` | `60/60` mặc định + `24/24` compare dòng tiền: `LAYOUT_INVARIANTS_OK` |
| `1440px` | `PASS` | `PASS` | `60/60` mặc định + `24/24` compare dòng tiền: `LAYOUT_INVARIANTS_OK` |

---

## 4. Kết quả kiểm định chống gian lận test (Anti-Test-Gaming Gate)

- [x] **Không xóa hay làm yếu assertion/test case cũ:** `git diff -U0` trên `test-sales-policy-engine.ts` và `test-domain-services.ts` chỉ có hunk append mới (`@@ -1408,0 +1409,233 @@` và `@@ -4085,0 +4086,92 @@`).
- [x] **Không thêm `.skip` / `.todo` / `if (false)` / `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` / `node:fs` / `eval(` / `new Function`:** `CLEAN_DIFF` (0 kết quả).
- [x] **Không vi phạm Editorial v4 & ranh giới Client/Server:** Check `rounded-full|text-white|bg-white|from "@/server/` trên toàn bộ dòng thêm mới trong `web/src/` → `UI_TOKENS_CLEAN`.
- [x] **Không sửa ngoài `OWNS`:** `git status --short` chỉ chứa đúng 9 file `OWNS` + thư mục `specs/`.
- [x] **Mọi path, `wc -l`, line ranges và kết quả lệnh đều trích từ log thật.**

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Quyết định tương thích ngược (Option A — giữ nguyên trong `OWNS`):**
  - Ở lần chạy `pnpm typecheck` đầu tiên, `QuoteLivePreviewCard.tsx:258` và `PublicQuoteView.tsx:85` báo `TS2322` vì schema lưu snapshot báo giá `web/src/features/quotes/schemas.ts:176-186` (ngoài `OWNS`) chưa chứa 4 trường mới của `PolicyLoanBreakdown`.
  - Theo đúng tiền lệ của `EvaluatedPaymentScheme` (cho phép snapshot D1 cũ không có các trường mới), đã đánh dấu 4 trường mới là optional (`?: number`) trên `PolicyLoanBreakdown` tại `web/src/features/investment/policy-loan.ts:23-26` (vẫn luôn được gán giá trị số khi tính mới trong `computeLoanBreakdownAndCashflows`) và đọc an toàn bằng `??` tại `FinancialLabBlock.tsx` / `FinancialLabResultsPanel.tsx`. Nhờ đó **không phá snapshot báo giá cũ trong D1** và **không cần sửa file ngoài `OWNS`**.
- **Gợi ý cho SPEC sau / Architect review:**
  - Nếu muốn persist 4 trường vay 3 giai đoạn vào snapshot báo giá `/q/[code]`, bổ sung chúng dạng `.optional()` vào `web/src/features/quotes/schemas.ts` ở đợt sau.
  - Sẵn sàng chạy tiếp **SPEC B** (`specs/2026-12-25-buyer-decision-workbench-compare-and-living-costs/spec.md`) sau khi review & commit SPEC A.
