# EXECUTION REPORT: Vá lỗi toán học P0 & Chuẩn hóa Financial Lab trước Go-Live

> **SPEC nguồn:** `specs/2026-12-29-financial-p0-golive-fixes/spec.md`
> **Ngày hoàn tất:** `2026-12-29 09:45 UTC`
> **Chế độ đã chạy:** `Orchestrator (Neon + Helium)`
> **Model thực tế đã dùng:**
> - Planner / Coordinator: `Gemini Neon`
> - Executor: `Gemini Helium`
> - Verifier (`@verifier`): `Gemini Web (Neon) — Audit độc lập git diff + vá 2 điểm biên P2`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`; số dòng xác thực trực tiếp qua `wc -l` và `git diff -U0`)*

| File (`repo-relative`) | Lane sở hữu | Quy mô (`wc -l`) & Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/investment/living-cost.ts` | `Orchestrator` | `130L` · `L10`, `L36`, `L88`, `L91-L96`, `L117` | Export `MAX_REGISTRATION_FEE_VND = 500_000_000`, thêm `isRegistrationFeeCapped` và áp trần Điều 8 Nghị định 10/2022/NĐ-CP | `Có` |
| `web/src/features/investment/amortization.ts` | `Orchestrator` | `338L` · `L25-L26`, `L43-L44`, `L60`, `L220-L225`, `L240-L241`, `L263-L266`, `L297-L299`, `L302-L324`, `L335` | Thêm `totalCashOutOfPocket`, `effectiveRoeOnTotalCash`, `assessmentMode` (`RENTAL` / `OWNER_OCCUPIER`), phân bậc lãi suất mua ở thực & guard `monthlyPayment <= 0` (`KHÔNG VAY`) | `Có` |
| `web/src/features/investment/policy-loan.ts` | `Orchestrator` | `552L` · `L8-L79`, `L113`, `L289`, `L464`, `L472`, `L480` | Chuyển `StressTestScenarioResult`, `BuildStressScenarioInput`, `buildStressScenario` về SSOT; hỗ trợ `maxMonthlyPaymentBudget` và phân bậc ở thực 3 nhánh | `Có` |
| `web/src/features/investment/payment-comparison.ts` | `Orchestrator` | `270L` · `L6-L16`, `L120` *(xóa định nghĩa trùng tại `L43`, `L98` cũ)* | Re-export `buildStressScenario` / types từ `policy-loan.ts`, gắn `@deprecated` cho `calculateProjectPaymentComparison` | `Có` |
| `web/src/features/investment/policy-engine.ts` | `Orchestrator` | `483L` · `L358`, `L364`, `L414` | Truyền `maxMonthlyPaymentBudget` vào `computeLoanBreakdownAndCashflows`; đổi mặc định `loanEvaluationMode` sang `"FULL_TERM"` ở cả `evaluatePaymentScheme` và `comparePolicySchemes` | `Có` |
| `web/src/features/investment/share-payloads.ts` | `Orchestrator` | `285L` · `L50-L54`, `L145`, `L147`, `L160-L166`, `L200-L206`, `L212` | Cập nhật `buildStressRow`, `buildSummaryCardPayload`, `buildShareMessage` theo chế độ ở thực và ghi rõ ROE vốn ban đầu trước thuế TNCN 2% & phí bán (+ ROE tổng tiền túi khi âm) | `Có` |
| `web/src/features/investment/components/StressBarChart.tsx` | `Orchestrator` | `97L` · `L60`, `L63`, `L70-L72`, `L75-L83` | Ẩn hàng `Thuê ròng / th` và đổi tiêu đề sang nghĩa vụ trả nợ khi `netRentMonthly <= 0` | `Có` |
| `web/src/features/investment/components/ForwardCalculatorPanel.tsx` | `Orchestrator` | `780L` · `L462-L468`, `L499-L510`, `L531-L534`, `L542`, `L547-L552`, `L554`, `L650-L656`, `L717-L721`, `L723-L731` | Chế độ mua ở thực (meta/chân thẻ/alert), ghi chú niên kim cố định vs gốc đều giảm dần, minh bạch hóa ROE trên vốn ban đầu + tổng tiền túi khi bù lỗ | `Có` |
| `web/src/features/investment/components/InvestmentReport.tsx` | `Orchestrator` | `249L` · `L97-L102`, `L132-L138`, `L210-L212`, `L214-L218` | Ghi rõ giả định ROE trước thuế TNCN 2% & phí bán và hiện dòng phụ trên tổng tiền túi khi chênh lệch `>= 0.1` | `Có` |
| `web/src/features/projects/blocks/financial-lab/useFinancialLabState.ts` | `Orchestrator` | `364L` · `L7`, `L134`, `L264-L266`, `L289`, `L293`, `L296`, `L304`, `L306`, `L358` | Gỡ bỏ `calculateProjectPaymentComparison` và `result`; tính trực tiếp `netMonthlyRent`, mặc định `FULL_TERM`, đọc duy nhất từ `activeEvaluatedScheme` / `stressLoan` | `Có` |
| `web/src/features/projects/blocks/FinancialLabBlock.tsx` | `Orchestrator` | `402L` · `L169-L171`, `L204-L207`, `L232-L235`, `L259`, `L263-L264` | Gỡ `state.result`, truyền `loanAmount`/`netMonthlyRent`/`propertyPrice`/`loanEvaluationMode`/`maxMonthlyPaymentBudget`, giữ nguyên 3 identifier static-contract | `Có` |
| `web/src/features/projects/blocks/financial-lab/FinancialLabControlsPanel.tsx` | `Orchestrator` | `642L` · `L12-L13`, `L110-L111`, `L160-L162`, `L311`, `L586` | Thay prop `result` bằng `loanAmount` + `netMonthlyRent`, mặc định `loanEvaluationMode = "FULL_TERM"` | `Có` |
| `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx` | `Orchestrator` | `950L` · `L9`, `L15`, `L36-L37`, `L47-L66`, `L144-L145`, `L165-L170`, `L177-L205`, `L536-L539`, `L563-L566`, `L593-L654`, `L676-L677`, `L705`, `L738-L820`, `L878-L880`, `L912-L915` | Gỡ `result` fallback, thêm trạng thái rỗng an toàn khi `stressLoan === null`, sửa điều kiện `stressHasHighWarning` ở chế độ ở thực, trung lập hóa cảnh báo PNG `cardLoanWarning` khi `netMonthlyRent <= 0`, nhãn `PV · vay hết kỳ` / `PV · tất toán HTLS`, ghi chú `LS quy đổi chiết khấu` và ghi chú niên kim vs gốc đều | `Có` |
| `web/src/features/projects/blocks/financial-lab/FinancialLabLivingPanel.tsx` | `Orchestrator` | `469L` · `L361-L365` | Thêm `hint` hiển thị trạng thái áp trần 500 tr (NĐ 10/2022) trên dòng `Lệ phí cấp sổ (~0,5%)` | `Có` |
| `web/src/features/quotes/schemas.ts` | `Orchestrator` | `325L` · `L81` | Đổi `.default("EARLY_PAYOFF")` → `.default("FULL_TERM")` trên `createQuoteSnapshotInputSchema` (giữ nguyên schema đọc snapshot cũ) | `Có` |
| `web/src/app/(admin)/admin/quotes/_components/CreateQuoteForm.tsx` | `Orchestrator` | `464L` · `L151` | Đổi state mặc định `loanEvaluationMode` sang `"FULL_TERM"` | `Có` |
| `web/src/features/quotes/components/PublicQuoteView.tsx` | `Orchestrator` | `502L` · `L45-L52`, `L127-L133`, `L409-L445`, `L449-L452` | Hiển thị nhãn đánh giá ở thực (`Cơ sở / Thận trọng +2% / Sốc lãi +4%`) tương thích snapshot cũ all-high, thêm ghi chú niên kim vs gốc đều | `Có` |
| `web/src/lib/mcp/public-tool-schemas.ts` | `Orchestrator` | `205L` · `L74` | Đổi `.default("EARLY_PAYOFF")` → `.default("FULL_TERM")` trên `simulateProjectPaymentOptionsInputSchema` | `Có` |
| `web/scripts/test-domain-services.ts` | `Orchestrator` | `7607L` · `L7408-L7607` *(append-only)* | Thêm test trần lệ phí 500 tr, `OWNER_OCCUPIER` (gồm cả case `loanAmount = 0` → `SAFE`/`KHÔNG VAY`), `totalCashOutOfPocket`/`effectiveRoeOnTotalCash`, và `buildStressScenario` SSOT (3 nhánh) | `Có` |
| `web/scripts/test-sales-policy-engine.ts` | `Orchestrator` | `1732L` · `L1642-L1732` *(append-only)* | Thêm test mặc định `FULL_TERM` và `pressureLevel` ở thực theo `maxMonthlyPaymentBudget` | `Có` |
| `web/scripts/test-quotes.ts` | `Orchestrator` | `488L` · `L416-L488` *(append-only)* | Thêm Test 10 kiểm default `FULL_TERM` và tương thích snapshot cũ `EARLY_PAYOFF` + `pressureLevel: "high"` | `Có` |
| `web/scripts/test-public-mcp-contracts.ts` | `Orchestrator` | `841L` · `L797-L841` *(append-only)* | Thêm Test 12 kiểm `runLivingCostsTool` (trần 500 tr), `runMortgageStressTestTool` (`OWNER_OCCUPIER`), `simulateProjectPaymentOptionsInputSchema` (`FULL_TERM`) | `Có` |
| `specs/2026-12-29-financial-p0-golive-fixes/report.md` | `Orchestrator` | `NEW` | Báo cáo nghiệm thu SPEC | `Có` |

- **`git diff --stat` (22 file OWNS):** `22 files changed, 918 insertions(+), 350 deletions(-)`
- **File ngoài `OWNS` bị chạm:** `Không có`

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

Chạy tại `cwd: web/`:

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `git grep -n "calculateProjectPaymentComparison" web/src/features/projects/blocks/` | `PASS` | `GREP_CLEAN_0_MATCHES` (`0` matches) |
| `pnpm typecheck` | `PASS` | Exit code `0` — `Generated Prisma Client (7.10.1)`, `.cloudflare/types/index.d.ts`, `tsc --noEmit` `0 errors` |
| `pnpm lint` | `PASS` | Exit code `0` — `eslint` `0 errors, 0 warnings` |
| `pnpm test` | `PASS` | Exit code `0` — **`245/245` tests passed, `0` failed, `0` cancelled, `0` skipped, `0` todo** (`18` suites: `26 + 68 + 17 + 10 + 12 + 6 + 8 + 11 + 6 + 6 + 7 + 5 + 9 + 6 + 18 + 12 + 6 + 12`) |
| `pnpm build` | `PASS` | Exit code `0` — `✓ built in 1.99s` → `Build complete.` |
| `pnpm seo:release-check` | `PASS` | Exit code `0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome pnpm layout:check` | `PASS` | Exit code `0` (`Reusing running server at http://localhost:3001`) — `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` |
| `pnpm prisma:validate` | `N/A` | Không sửa `web/prisma/schema.prisma` |

---

## 3. Kiểm tra UI `layout:check` (Playwright Headless)

- **Trang đã kiểm tra:** 10 route mặc định trong `scripts/verify-layout-invariants.mjs` (60 tổ hợp).
- **Console errors / Runtime / Hydration errors:** `0` vi phạm.

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (tràn ngang, `<h1>`, `.metric-value`, `MetaList`) |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` | `PASS` | `LAYOUT_INVARIANTS_OK` (0 lỗi trên 10 route) |
| `480px` | `PASS` | `PASS` | `LAYOUT_INVARIANTS_OK` (0 lỗi trên 10 route) |
| `1440px` | `PASS` | `PASS` | `LAYOUT_INVARIANTS_OK` (0 lỗi trên 10 route) |

---

## 4. Kết quả kiểm định chống gian lận test (Anti-Test-Gaming Gate)

- [x] **Không xóa hay làm yếu assertion/test case cũ:** 4 file test (`test-domain-services.ts`, `test-sales-policy-engine.ts`, `test-quotes.ts`, `test-public-mcp-contracts.ts`) đều chỉ có duy nhất 1 hunk append mới (`0` dòng xóa).
- [x] **Không thêm `.skip` / `.todo` / `if (false)` / `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` / `node:fs` / `eval(` / `new Function`:** `CLEAN_DIFF`.
- [x] **Không vi phạm Editorial v4 & ranh giới Client/Server (`rounded-full|text-white|bg-white|from "@/server/`):** `UI_TOKENS_CLEAN`.
- [x] **Không sửa ngoài `OWNS`:** `git status --short` chỉ gồm đúng 22 file trong `OWNS` và thư mục `specs/2026-12-29-financial-p0-golive-fixes/`.
- [x] **Đã đối chiếu trực tiếp file path, `wc -l`, line ranges và output thật trong Mục 1–3.**

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`.
- **Việc cần Architect / Gemini Web review kỹ trong `git diff`:**
  1. **Điều kiện `stressHasHighWarning` ở chế độ ở thực (`FinancialLabResultsPanel.tsx`):** Khi `!includeRentOffset` và người dùng không nhập `maxMonthlyPaymentBudget`, thanh Stress `+4%` vẫn giữ màu `bg-tlc-risk` nhưng hộp cảnh báo bên dưới dùng tông `tlc-warn` để tránh gắn đỏ oan. Khi người dùng có nhập `maxMonthlyPaymentBudget` và bị vượt ở `+2%`/`+4%`, hộp chuyển sang `tlc-risk`.
  2. **Nhận diện snapshot báo giá cũ all-high (`PublicQuoteView.tsx`):** Khi cả 3 kịch bản cũ đều có `netMonthlyCashflow + monthlyPayment ≈ 0` và `pressureLevel === "high"`, UI tự ánh xạ về hiển thị `Cơ sở / Thận trọng +2% / Sốc lãi +4%` mà không làm đổi dữ liệu snapshot gốc trong D1.
  3. **`FinancialLabResultsPanel.tsx` (`950L`):** Đã gỡ sạch `result.htlsLoan` fallback và thêm empty-state khi `stressLoan === null`; có thể cân nhắc tách thêm ở đợt Clean Code sau nếu muốn giảm kích thước file.
- **Vòng Audit độc lập & Vá bổ sung P2 (Gemini Web · Neon — 2026-12-29):**
  1. `web/src/features/investment/amortization.ts`: bổ sung nhánh `else if (monthlyPayment <= 0)` trong chế độ `OWNER_OCCUPIER` để trả `safetyLevel = "SAFE"`, `badgeLabel = "KHÔNG VAY"` khi khách mua tiền mặt (`loanAmount = 0`, `netMonthlyRent = 0`).
  2. `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx`: đổi `cardRentalWarning` → `cardLoanWarning` để thẻ ảnh PNG Tab 1 không nhắc `"sau tiền thuê"` khi `netMonthlyRent <= 0`.
  3. `web/scripts/test-domain-services.ts`: bổ sung assertion kiểm `loanAmount = 0, netMonthlyRent = 0` → `SAFE` / `KHÔNG VAY`.
  4. **Tái xác minh sau vá P2:** `pnpm test` (`245/245` tests · 18/18 suites PASS, `0` failed, `0` skipped), `tsc --noEmit` (`0` errors), `eslint` trên 3 file chỉnh sửa (`0` errors, `0` warnings). Đã chuyển trạng thái `spec.md` sang `DONE`.
