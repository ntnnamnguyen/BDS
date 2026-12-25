# EXECUTION REPORT: SPEC C — Gợi ý Chéo Phương án Thanh toán Theo Tài chính & Tối ưu Bố cục Gọn trên `/projects/compare`

> **SPEC nguồn:** `specs/2026-12-25-compare-cross-payment-advisor-and-ux-compact/spec.md`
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
| `web/src/features/projects/compare-advisor.ts` | `@compare-advisor-orchestrator` | `880L` (NEW) · `L1-L880` | Module thuần gợi ý chéo 3 phương án thanh toán, quét đủ mọi gói trong từng chế độ, chặn `unassessed` khi thiếu cả 2 cửa, tích lũy bàn giao `installment`, kiểm tra Stress `+2%` & vốn bàn giao `htls_loan`, recovery waterfall 3 nấc (`smaller_unit`, `lower_category`, `browse_budget`), và `toCompareBudgetAssessment` | `Có` |
| `web/src/features/projects/compare-cashflow.ts` | `@compare-advisor-orchestrator` | `856L` · `L83-L90`, `L122-L124`, `L334`, `L356-L362`, `L740` | Export `resolveComparisonUnitListedPrice` & `CompareCrossPaymentRecommendationSummary`; bổ sung `handoverMonths?` và `crossPaymentRecommendation?` trên `ProjectComparisonCashflowResult` | `Có` |
| `web/src/features/projects/components/compare/ComparisonBudgetBar.tsx` | `@compare-advisor-orchestrator` | `302L` · `L4-L298` | Đưa preset vốn (`1,5–5 tỷ`) ngay dưới ô vốn & preset dòng tiền (`30–80 tr`) ngay dưới ô thứ 2 trong `<ScrollRail wrapFrom="md">`; đổi nhãn `Trả / tích lũy tối đa / tháng`; thêm thanh tóm tắt 1 dòng `md:hidden` tự thu gọn khi mở từ URL hoặc bấm `Xong` (không tự thu khi đang gõ) | `Có` |
| `web/src/features/projects/components/compare/ComparisonAdvisorStrip.tsx` | `@compare-advisor-orchestrator` | `216L` (NEW) · `L1-L216` | Dải gợi ý phương án duy nhất thay thế 2 tầng hộp trùng lặp khi đã nhập ngân sách; lưới 2/3 cột, 1 action button/link `h-7 max-w-full overflow-hidden rounded-[4px]`, `<details>` đóng mặc định cho `Xem lý do gợi ý`, 0 `zalo` | `Có` |
| `web/src/features/projects/components/compare/ComparisonQuickVerdictCard.tsx` | `@compare-advisor-orchestrator` | `DELETED` (`46L -> 0L`) | Xóa component mồ côi sau khi hợp nhất vào `ComparisonAdvisorStrip` (vẫn giữ `buildQuickDecisionTakeaways` trong `compare-decision.ts`) | `Có` |
| `web/src/features/projects/components/compare/ComparisonCashflowRows.tsx` | `@compare-advisor-orchestrator` | `451L` · `L143-L149` | Hiển thị dòng `Gợi ý hợp túi tiền hơn: {recommendedModeLabel}` dưới dropdown gói khi `crossPaymentRecommendation.isDifferentFromCurrent` | `Có` |
| `web/src/features/projects/components/compare/useComparisonMatrixState.ts` | `@compare-advisor-orchestrator` | `647L` · `L17-L33`, `L240-L344`, `L376-L440`, `L625-L641` | Tính `crossPaymentAdviceBySlug`, đồng bộ badge Row 3 qua `toCompareBudgetAssessment`, gắn `crossPaymentRecommendation`, tự bật `pay` khi chọn loại căn có ngân sách, thêm `handleApplyRecommendedOption`, bỏ `quickTakeaways` không dùng | `Có` |
| `web/src/features/projects/components/ProjectComparisonMatrix.tsx` | `@compare-advisor-orchestrator` | `484L` · `L21-L35`, `L105-L120`, `L146-L186`, `L237-L293` | Thêm dải giữ ngữ cảnh ngân sách 1 dòng khi thiếu `slugs`/`unit`/`pay`; gỡ `ComparisonQuickVerdictCard`; đổi luân phiên `<ComparisonAdvisorStrip />` vs `<ComparisonHighlightsStrip />`; giữ nguyên `ExportShareBar`, `CtaPanel`, 0 `zalo` | `Có` |
| `web/src/features/investment/components/ReverseBudgetPanel.tsx` | `@compare-advisor-orchestrator` | `579L` · `L27-L28`, `L309-L337` | Đọc `useOptionalCompareTray()` + `MAX_COMPARE_PROJECTS` để gắn `slugs`, chỉ xuất `budgetEq`/`budgetPay` khi `> 0`, tự gắn `pay=htls_loan` hoặc `pay=installment` | `Có` |
| `web/scripts/test-domain-services.ts` | `@compare-advisor-orchestrator` | `5200L` · `L4666-L5200` *(chỉ append)* | Append suite `SPEC C (compare-advisor cross-payment & recovery)` phủ đủ 6 kịch bản theo Mục 2.1.7 | `Có` |
| `specs/2026-12-25-compare-cross-payment-advisor-and-ux-compact/report.md` | `@compare-advisor-orchestrator` | `NEW` | Báo cáo nghiệm thu thực thi SPEC C | `Có` |

- **File ngoài `OWNS` bị chạm:** `Không có` *(file `spec.md` đã được người dùng chỉnh sẵn trước khi chạy `/run-spec`, không bị sửa bởi executor).*

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

Chạy tại `cwd: web/` sau khi dọn 1 warning ESLint trùng lặp `budgetContextBanner` trong `ProjectComparisonMatrix.tsx`:

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `grep -rni "zalo" ProjectComparisonMatrix.tsx ComparisonBudgetBar.tsx ComparisonAdvisorStrip.tsx` | `PASS` | `ZALO_CLEAN` (`0` kết quả) |
| `pnpm typecheck` | `PASS` | Exit code `0` — `Generated Prisma Client (7.10.1)`, `.cloudflare/types/index.d.ts`, `tsc --noEmit` `0 errors` |
| `pnpm lint` | `PASS` | Exit code `0` — `eslint` `0 errors, 0 warnings` |
| `pnpm test` | `PASS` | Exit code `0` — **`133/133` tests passed, `0` failed, `0` skipped** (`22 + 51 + 16 + 8 + 5 + 6 + 8 + 5 + 7 + 5`; `test-domain-services.ts` `51/51`, `test-export-contracts.mjs` `6/6`) |
| `pnpm build` | `PASS` | Exit code `0` — `✓ built in 2.63s` → `Build complete.` |
| `pnpm seo:release-check` | `PASS` | Exit code `0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` *(10 route mặc định)* | `PASS` | Exit code `0` (`PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`, `Reusing running server at http://localhost:3001`) — `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` |
| `verify-layout-invariants.mjs` *(7 route targeted SPEC C)* | `PASS` | Exit code `0` — `Summary: 42/42 combos passed (7 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` |
| `pnpm prisma:validate` | `N/A` | Không thay đổi `web/prisma/schema.prisma` |

---

## 3. Kiểm tra UI `layout:check` (Playwright Headless)

- **Route đã kiểm tra:** 10 route mặc định (`60/60`) + 7 route targeted (`42/42`):
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=early_payment`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=installment&budgetEq=5000000000&budgetPay=80000000`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=htls_loan&budgetEq=2000000000&budgetPay=50000000`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=htls_loan&budgetEq=800000000&budgetPay=15000000`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cbiet-thu-ciputra-khu-k-t&unit=2pn&pay=htls_loan&budgetEq=3000000000&budgetPay=60000000`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&budgetEq=3000000000&budgetPay=60000000`
  - `/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=living`

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` | `PASS` | `60/60` + `42/42` `LAYOUT_INVARIANTS_OK` |
| `480px` | `PASS` | `PASS` | `60/60` + `42/42` `LAYOUT_INVARIANTS_OK` |
| `1440px` | `PASS` | `PASS` | `60/60` + `42/42` `LAYOUT_INVARIANTS_OK` |

---

## 4. Kết quả kiểm định chống gian lận test (Anti-Test-Gaming Gate)

- [x] **Không xóa hay làm yếu assertion/test case cũ:** `git diff -U0 -- web/scripts/test-domain-services.ts` chỉ có duy nhất 1 hunk append (`@@ -4665,0 +4666,535 @@`).
- [x] **Không thêm `.skip` / `.todo` / `if (false)` / `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` / `node:fs` / `eval(` / `new Function`:** `CLEAN_DIFF`.
- [x] **Không vi phạm Editorial v4 & ranh giới Client/Server:** `UI_TOKENS_CLEAN` (`0` `rounded-full`/`text-white`/`bg-white`/`from "@/server/` trên dòng thêm mới).
- [x] **0 chuỗi `zalo` (case-insensitive) trên 3 file UI Compare:** `ZALO_CLEAN`.
- [x] **Không sửa ngoài `OWNS`:** `git status -uall --short` khớp hoàn toàn danh sách `OWNS`.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`.
- **Ghi chú vận hành:** `layout:check` và `verify-layout-invariants.mjs` chạy ở chế độ `Reusing running server at http://localhost:3001` (dev server đang chạy sẵn với HMR tự nạp code mới) và trả `60/60` + `42/42` `LAYOUT_INVARIANTS_OK`.
- **Gợi ý review sau:** Kiểm tra `web/src/features/projects/compare-advisor.ts` (`873L`) — hoàn toàn thuần & sạch nhưng có thể tách phần `buildRecoveryAction` ở đợt Clean Code sau nếu muốn giữ mỗi file `< 600L`.

---

## 6. Báo cáo sửa lỗi Audit Reject — Vòng 2 (`PASS`)

### Các mục đã sửa (khớp 100% `OWNS` SPEC C)
1. **[P0-1] Xóa triệt để lặp hậu tố `"/th/th"` & `"/th/tháng"` (`web/src/features/projects/compare-advisor.ts`, `880L -> 873L`):**
   - Thay `formatShortMonthlyMillion` bằng 2 helper chuẩn: `formatMonthlyCompact(amount)` (trả `"42 tr/th"`) và `formatMonthlyFull(amount)` (trả `"15 tr/tháng"`).
   - Bỏ toàn bộ hậu tố `"/th"` / `"/tháng"` nối thừa ở cả 14 vị trí gọi (`grep -n "/th/th\|formatShortMonthlyMillion"` → `SUFFIX_CLEAN`).
2. **[P0-2] Bỏ `.metric-value` trên đoạn câu dài, thay bằng `tabular-nums` (giữ `.metric-value` cho input/preset ngắn):**
   - `web/src/features/projects/components/compare/ComparisonAdvisorStrip.tsx` (`216L`): `<p>` headline (`L186`) & `<li>` reasons (`L203-L204`, đổi key thành ``key={`${index}-${reason}`}``).
   - `web/src/features/projects/components/ProjectComparisonMatrix.tsx` (`484L`): `<p>` trong `budgetContextBanner` (`L171`).
   - `web/src/features/projects/components/compare/ComparisonBudgetBar.tsx` (`302L`): `<p>` trong thanh thu gọn 1 dòng Mobile (`L142`).
3. **[P1/P2] Logic biên & dọn code (`web/src/features/projects/compare-advisor.ts`):**
   - Nhánh `!best` (`tier: "unassessed"`): đặt `recoveryAction: null` (bỏ gọi `buildRecoveryAction`).
   - `toCompareBudgetAssessment`: đơn giản hóa nhánh `tight_fit || stretch` từ ternary lồng sang `if / else if / else`.
4. **[Regression Test] Append tại `web/scripts/test-domain-services.ts` (`5200L -> 5493L`, chỉ thêm mới):**
   - Suite `SPEC C Round 2 regressions: no duplicate /th/th or /th/tháng suffixes and unassessed recoveryAction === null`.

### Kết quả kiểm chứng Vòng 2 (`cwd: web/`)
| Lệnh | Trạng thái | Kết quả thực tế |
| :--- | :---: | :--- |
| `grep -n "/th/th\|formatShortMonthlyMillion" compare-advisor.ts` | `PASS` | `SUFFIX_CLEAN` (`0` kết quả) |
| `grep -rni "zalo" ProjectComparisonMatrix.tsx ComparisonBudgetBar.tsx ComparisonAdvisorStrip.tsx` | `PASS` | `ZALO_CLEAN` (`0` kết quả) |
| `pnpm typecheck` | `PASS` | Exit code `0` (`tsc --noEmit` `0 errors`) |
| `pnpm lint` | `PASS` | Exit code `0` (`eslint` `0 errors, 0 warnings`) |
| `pnpm test` | `PASS` | Exit code `0` — **`134/134` passed, `0` failed, `0` skipped** (`test-domain-services.ts` `52/52`, `test-export-contracts.mjs` `6/6`) |
| `pnpm build` | `PASS` | Exit code `0` (`✓ built in 2.52s`, `Build complete.`) |
| `pnpm seo:release-check` | `PASS` | Exit code `0` (`SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated`) |
| `pnpm layout:check` *(10 route mặc định)* | `PASS` | Exit code `0` — `Summary: 60/60 combos passed` → `LAYOUT_INVARIANTS_OK` |
| `verify-layout-invariants.mjs` *(7 route targeted SPEC C)* | `PASS` | Exit code `0` — `Summary: 42/42 combos passed` → `LAYOUT_INVARIANTS_OK` |

