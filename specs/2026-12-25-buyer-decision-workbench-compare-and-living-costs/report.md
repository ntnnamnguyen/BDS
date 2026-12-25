# EXECUTION REPORT: Nâng cấp Trải nghiệm Ra Quyết Định — Bộ lọc "Vừa túi tiền" & Ghép diện tích trên Compare + Tab "Chi phí khi ở" + Cầu nối `/analysis`

> **SPEC nguồn:** `specs/2026-12-25-buyer-decision-workbench-compare-and-living-costs/spec.md`
> **Ngày hoàn tất:** `2026-12-25 14:40`
> **Chế độ đã chạy:** `/swarm` *(3 worker code tách biệt `OWNS` + 1 cross-model adversarial `@verifier-spec-b`)*
> **Model thực tế đã dùng:**
> - Coordinator + 3 Coding Workers (`@compare-budget-and-area`, `@living-cost-calculator`, `@analysis-bridge-tests`): Swarm workers (Helium)
> - Verifier (`@verifier-spec-b`): Cross-model adversarial verifier (Neon/Carbon tier, read-only trên toàn bộ product code & tests)
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`; quy mô `wc -l` và dải dòng `1-based` xác thực trực tiếp qua `wc -l` và `git diff -U0`)*

| File (`repo-relative`) | Lane sở hữu | Quy mô (`wc -l`) & Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/projects/compare-decision.ts` | `@compare-budget-and-area` | `472L` (NEW) · `L1-L472` | Re-export `CompareBudgetFitStatus`, `CompareBudgetAssessment`, `CompareBudgetInput`; implement `evaluateCompareBudgetFit`, `matchComparableUnitsByArea`, `detectAreaMismatchWarning`, `summarizeCashflowByYear`, `buildQuickDecisionTakeaways` (không circular import) | `Có` |
| `web/src/features/projects/compare-cashflow.ts` | `@compare-budget-and-area` | `837L` · `L65-L82`, `L113-L114`, `L178-L191`, `L323`, `L680-L686`, `L721` | Khai báo các kiểu `CompareBudget*` (tránh circular import), bổ sung `yearlyEquitySummary` (lọc `row.buyerAmount > 0`) và `budgetAssessment?` trên `ProjectComparisonCashflowResult`, export `normalizeCompareBudgetParam` | `Có` |
| `web/src/features/projects/components/compare/ComparisonBudgetBar.tsx` | `@compare-budget-and-area` | `214L` (NEW) · `L1-L214` | Thanh nhập 2 ngân sách (`Vốn sẵn ký HĐMB`/`Vốn sẵn TTS` & `Trả góp tối đa / tháng`) kèm preset `ScrollRail` & nút `Xóa mức`, `rounded-[4px]`, `.metric-value`, 0 chuỗi `zalo` | `Có` |
| `web/src/features/projects/components/compare/ComparisonQuickVerdictCard.tsx` | `@compare-budget-and-area` | `46L` (NEW) · `L1-L46` | Card tóm tắt tối đa 3 dòng chốt nhanh dùng `MetricRow`, ẩn khi `< 2` dự án, `rounded-[4px] border-tlc-border bg-tlc-elevated` | `Có` |
| `web/src/features/projects/components/compare/ComparisonCashflowRows.tsx` | `@compare-budget-and-area` | `444L` · `L11`, `L16-L19`, `L25-L34`, `L61-L65`, `L211-L215`, `L286-L296`, `L380-L424`, `L432-L436` | Hiển thị badge `budgetAssessment` đọc trực tiếp từ `cashflowBySlug[item.slug]`, cảnh báo lệch diện tích `> 15%`, thêm hàng `Dòng tiền tự có theo năm` cho `installment`/`htls_loan` | `Có` |
| `web/src/features/projects/components/compare/useComparisonMatrixState.ts` | `@compare-budget-and-area` | `546L` · `L22`, `L26-L30`, `L56-L79`, `L88-L89`, `L101-L102`, `L138-L149`, `L168-L175`, `L235-L266`, `L284-L291`, `L307-L422`, `L525-L540` | Đồng bộ state `buyerEquityBudget`/`buyerMonthlyBudget` với `budgetEq`/`budgetPay` trên URL, ghép diện tích tự động qua `matchComparableUnitsByArea` khi chưa override thủ công, gắn `budgetAssessment` vào `cashflowBySlug[slug]` và tính `quickTakeaways` | `Có` |
| `web/src/features/projects/components/ProjectComparisonMatrix.tsx` | `@compare-budget-and-area` | `424L` · `L28`, `L31`, `L49-L50`, `L63-L64`, `L76-L77`, `L99-L100`, `L104`, `L113`, `L216-L224`, `L230-L234` | Gắn `ComparisonBudgetBar` & `ComparisonQuickVerdictCard`, giữ nguyên `ExportShareBar` & `CtaPanel`, 0 chuỗi `zalo` (case-insensitive) | `Có` |
| `web/src/app/(public)/projects/compare/page.tsx` | `@compare-budget-and-area` | `199L` · `L16`, `L43-L44`, `L149-L150`, `L190-L191` | Parse `budgetEq`/`budgetPay` qua `normalizeCompareBudgetParam` từ `await searchParams` (Next.js 16), truyền `initialBudgetEquity`/`initialBudgetMonthly`, giữ `robots: { index: false }` | `Có` |
| `web/src/features/investment/living-cost.ts` | `@living-cost-calculator` | `121L` (NEW) · `L1-L121` | Export `InteriorFinishTier`, `INTERIOR_FINISH_COST_PER_SQM` (`4/7/12 tr/m²`), `LivingCostInput`, `LivingCostBreakdown`, `calculateLivingCostBreakdown` (phí trước bạ `0.5%`, phí QL `18_000 đ/m²`, ô tô `1_500_000 đ/xe`, xe máy `120_000 đ/xe`, chống cộng trùng KPBT mặc định `equityIncludesKpbt = true`) | `Có` |
| `web/src/features/projects/blocks/financial-lab/FinancialLabLivingPanel.tsx` | `@living-cost-calculator` | `409L` (NEW) · `L1-L409` | Tab 3 `"3. Chi phí khi ở"` chuẩn Editorial v4 Dual-Theme (`SplitPane`, `MetricRow`, `.metric-value`, `ActionBar`, `MetaList`, `rounded-[4px]`, không `rounded-full`/`text-white`), chỉnh tay diện tích/nội thất/phí QL/gửi xe và nút quay lại Tab 1/Tab 2 | `Có` |
| `web/src/features/projects/blocks/financial-lab/FinancialLabLivingPlaceholder.tsx` | `@living-cost-calculator` | `104L` (unchanged) | Giữ nguyên export cũ để đảm bảo tương thích ngược | `Có` |
| `web/src/features/projects/blocks/FinancialLabBlock.tsx` | `@living-cost-calculator` | `404L` · `L17`, `L23`, `L254-L267`, `L355-L367` *(SPEC A giữ nguyên tại `L110-L116`, `L135-L136`, `L153-L177`, `L239-L240`)* | Gắn `FinancialLabLivingPanel` ở tab `living` (`parseAreaSqmValue(areaNet) ?? 75`, `equityIncludesKpbt: true`, `postGraceMonthlyPayment` khớp gói); bảo toàn nguyên vẹn sửa đổi SPEC A và 3 identifier static-contract (`parseFinancialLabSearchParams`, `buildFinancialLabSharePath`, `buildFinancialLabZaloSummary`) | `Có` |
| `web/src/features/investment/components/ReverseBudgetPanel.tsx` | `@analysis-bridge-tests` | `551L` · `L4`, `L8-L13`, `L307-L309`, `L480-L498` | Bổ sung cụm 2 liên kết cầu nối trong `ActionBar` (`rounded-[4px]`, không `text-white`) tới `/projects?budget=...` và `/projects/compare?budgetEq=...&budgetPay=...`; giữ nguyên `ExportShareBar`, không `<ZaloShareButton` / `<ScenarioShareBar` | `Có` |
| `web/scripts/test-domain-services.ts` | `@analysis-bridge-tests` | `4665L` · append SPEC B tại `L4179-L4665` *(SPEC A giữ nguyên tại `L4086-L4177`, tổng diff `@@ -4085,0 +4086,580 @@`, 0 dòng xóa)* | Append 2 bộ unit test mới cho `compare-decision`/`normalizeCompareBudgetParam` (`L4179-L4588`) và `calculateLivingCostBreakdown` (`L4590-L4665`) | `Có` |
| `specs/2026-12-25-buyer-decision-workbench-compare-and-living-costs/report.md` | `@verifier-spec-b` | `NEW` | Báo cáo nghiệm thu thực thi SPEC B | `Có` |

- **File ngoài `OWNS` bị chạm (ngoài nhóm SPEC A chưa commit được bảo toàn theo yêu cầu):** `Không có`.
- **Kiểm tra bảo toàn SPEC A:** Các file SPEC A có sẵn (`policy-loan.ts`, `policy-engine.ts`, `share-params.ts`, `useFinancialLabState.ts`, `FinancialLabResultsPanel.tsx`, `ComparisonSecondaryRows.tsx`, `test-sales-policy-engine.ts`, `specs/2026-12-25-cashflow-engine-consistency-and-deeplink-sync/{spec.md,report.md}`) còn nguyên vẹn; các chỉnh sửa SPEC A trong `FinancialLabBlock.tsx` và `test-domain-services.ts` không bị revert.

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

Chạy duy nhất một lần sau khi hoàn tất sửa lỗi vòng 1 tại `cwd: web/`:

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | Exit code `0` — `Generated Prisma Client (7.10.1) to ./src/generated/prisma in 119ms`, `.cloudflare/types/index.d.ts`, `tsc --noEmit` `0 errors` |
| `pnpm lint` | `PASS` | Exit code `0` — `eslint` `0 errors, 0 warnings` |
| `pnpm test` | `PASS` | Exit code `0` — **`132/132` tests passed, `0` failed, `0` skipped** (`22 + 50 + 16 + 8 + 5 + 6 + 8 + 5 + 7 + 5`): bao gồm 2 suite mới trong `test-domain-services.ts` (`50/50`: `SPEC B (compare-decision & budget param)` & `SPEC B (living-cost)`) và `test-export-contracts.mjs` (`6/6`, xác nhận 0 chuỗi `zalo` trong share UI & `ProjectComparisonMatrix.tsx`) |
| `pnpm build` | `PASS` | Exit code `0` — `✓ built in 2.50s` → `Build complete.` |
| `pnpm seo:release-check` | `PASS` | Exit code `0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` *(10 route mặc định)* | `PASS` | Exit code `0` (`PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`) — `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` |
| `verify-layout-invariants.mjs` *(6 route targeted SPEC B)* | `PASS` | Exit code `0` — `Summary: 36/36 combos passed (6 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` |
| `pnpm prisma:validate` | `N/A` | Không thay đổi `web/prisma/schema.prisma` |

---

## 3. Kiểm tra UI `layout:check` (Playwright Headless)

- **Route đã kiểm tra:**
  - 10 route mặc định (`60/60` `LAYOUT_INVARIANTS_OK`).
  - 6 route targeted (`36/36` `LAYOUT_INVARIANTS_OK`):
    - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=early_payment`
    - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=installment`
    - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=htls_loan`
    - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cbiet-thu-ciputra-khu-k-t&unit=2pn&pay=htls_loan`
    - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=htls_loan&budgetEq=2000000000&budgetPay=50000000`
    - `/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=living`
- **Console errors / Layout violations:** `0`

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (tràn ngang, `<h1>`, `.metric-value`, `MetaList`, `ScrollRail`) |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` | `PASS` | `60/60` mặc định + `36/36` compare/budget/living: `LAYOUT_INVARIANTS_OK` |
| `480px` | `PASS` | `PASS` | `60/60` mặc định + `36/36` compare/budget/living: `LAYOUT_INVARIANTS_OK` |
| `1440px` | `PASS` | `PASS` | `60/60` mặc định + `36/36` compare/budget/living: `LAYOUT_INVARIANTS_OK` |

---

## 4. Kết quả kiểm định chống gian lận test (`@verifier-spec-b`)

- [x] **Không xóa hay làm yếu assertion/test case cũ:** `git diff -U0 -- web/scripts/test-domain-services.ts` chỉ có duy nhất 1 hunk append (`@@ -4085,0 +4086,580 @@`), 0 dòng bị xóa hoặc chỉnh sửa ở test cũ/SPEC A.
- [x] **Không thêm `.skip` / `.todo` / `if (false)` / tắt check:** Quét `grep -nE` toàn bộ 14 file SPEC B trả về `0` kết quả.
- [x] **Không mock giả logic nghiệp vụ lõi để ép xanh test:** Unit test import và kiểm chứng trực tiếp `compare-decision.ts`, `compare-cashflow.ts`, và `living-cost.ts`.
- [x] **Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any`:** `0` kết quả trên toàn bộ 14 file SPEC B.
- [x] **Tuân thủ Editorial v4, Client/Server boundary & `zalo` guard:** `0` `rounded-full` trên nút/tem chữ, `0` `text-white` trên `bg-tlc-pine`, `0` chuỗi `zalo` trong `ProjectComparisonMatrix.tsx` / `ComparisonBudgetBar.tsx` / `ComparisonQuickVerdictCard.tsx`, `0` circular import giữa `compare-decision.ts` và `compare-cashflow.ts`, `0` import `@/server/` hay `node:fs`/`eval`/`new Function` trong Client Components.
- [x] **Đã đối chiếu trực tiếp file path, `wc -l`, `git diff -U0` và log lệnh thực tế.**

**Ghi chú các vòng reject/sửa lỗi:**
- **Vòng 1 (`#50` → `#51`):** `@verifier-spec-b` reject `@compare-budget-and-area` do `pnpm typecheck` báo 3 lỗi `TS18048` (`'first' is possibly 'undefined'`) tại `web/src/features/projects/compare-decision.ts:453-457` (`Boolean(first)` không thu hẹp kiểu trong TypeScript). `@compare-budget-and-area` đã sửa bằng nhánh `if (first)` không dùng type suppression tại `#51`; `@verifier-spec-b` chạy lại toàn bộ pipeline + Playwright layout checks và xác nhận `100% PASS`.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`.
- **Việc cần Architect / Gemini Web (Neon) lưu ý khi review `git diff`:**
  1. `FinancialLabBlock.tsx:254-267` truyền `equityIncludesKpbt={true}` theo đúng đặc tả Mục 2.1 Lane 2; lưu ý ở chế độ fallback không có `salesPolicy` chính thức, `livingEquityUntilHandover` lấy từ `state.result.htlsLoan.equityRequired` (chưa cộng KPBT sẵn), có thể cân nhắc `equityIncludesKpbt={Boolean(state.activeEvaluatedScheme)}` ở đợt tinh chỉnh sau nếu muốn tách rạch ròi fallback không CSBH.
  2. `FinancialLabLivingPanel.tsx:156` dùng `parseClampedNumber` với `min={20}` trên `onChange` (khi người dùng xóa trắng ô nhập diện tích sẽ lập tức clamp về `20` thay vì cho phép xóa tạm trước khi gõ số mới) — hoàn toàn an toàn `NaN`, chỉ là điểm UX nhỏ có thể cải thiện bằng draft string như `ComparisonBudgetBar.tsx` nếu muốn.
  3. Toàn bộ working tree hiện chứa gộp cả thay đổi chưa commit của **SPEC A** và **SPEC B** — nên review/commit theo thứ tự hoặc gộp rõ trong commit message.
