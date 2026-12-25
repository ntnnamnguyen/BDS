# EXECUTION REPORT: Chuẩn hóa Mốc Ký HĐMB (`isContractSigningMilestone`), Vốn tự có theo bản chất gói & Khớp loại căn CSBH

> **SPEC nguồn:** `specs/2026-12-25-sales-policy-contract-milestone-and-unit-match/spec.md`
> **Ngày hoàn tất:** `2026-12-25 18:38`
> **Chế độ đã chạy:** `Orchestrator` (Neon planner + Helium executor)
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Gemini Neon High plan + execution model)`
> - Verifier (`@verifier`): `N/A — tự kiểm định trong phiên đơn luồng theo Mục 1; chờ Gemini Web (Neon) review cuối trên git diff`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`, kèm số dòng tính từ 1 xác thực bằng `git diff -U0` và đếm dòng PowerShell)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/investment/unit-type-match.ts` *(NEW)* | `@orchestrator` | `L1-L138` (138 dòng) | Module thuần không phụ thuộc React/DOM/Prisma: `UnitTypeEligibilityResult`, `normalizeUnitText`, `parseUnitTypeDescriptor`, `isUnitTypeMatchingApplicable` (luật bao hàm 1 chiều subtype-safe cho loại căn Hà Nội) | `Có` |
| `web/src/features/investment/policy-schema.ts` | `@orchestrator` | `L26-L30`, `L74`, `L239-L241` | Thêm `contractSigningMilestoneSourceSchema`, trường optional `isContractSigningMilestone` trong `paymentInstallmentSchema`, và export type `ContractSigningMilestoneSource` | `Có` |
| `web/src/features/investment/policy-engine.ts` | `@orchestrator` | `L8`, `L18`, `L21-L27`, `L140-L145`, `L635-L659`, `L840-L891`, `L1193-L1198`, `L1405`, `L1456`, `L1491` | Export `EARLY_PAYMENT_UPFRONT_MAX_MONTH_OFFSET = 2` và re-export `ContractSigningMilestoneSource`; thêm 6 trường optional lên `EvaluatedPaymentScheme`; ủy quyền `isUnitTypeEligible` sang `isUnitTypeMatchingApplicable`; thêm `resolveContractSigningInstallmentIndex` (`EXPLICIT` / `INFERRED_LABEL` / `FIRST_INSTALLMENT`); tính `equityRequiredUntilContract`, `contractSigningBuyerPercent`, `contractSigningMilestoneSource`, `earlyPaymentUpfrontEquity`, `earlyPaymentUpfrontPercent`, `earlyPaymentIncludesKpbt` (không cộng đúp tiền cọc, không sửa công thức chiết khấu/KPBT/lãi/PV/r*); gắn `isContractSigningMilestone` trên Đợt 1 của 3 scheme trong `buildLegacySalesPolicyFromFinancialLab` | `Có` |
| `web/src/features/investment/calculator.ts` | `@orchestrator` | `L56`, `L74`, `L99`, `L112-L116` | Re-export `contractSigningMilestoneSourceSchema`, `ContractSigningMilestoneSource`, `EARLY_PAYMENT_UPFRONT_MAX_MONTH_OFFSET`, `isUnitTypeMatchingApplicable`, `UnitTypeEligibilityResult` | `Có` |
| `web/src/features/quotes/schemas.ts` | `@orchestrator` | `L4`, `L208-L213` | Bổ sung 6 trường mới ở dạng `.optional()` trong `evaluatedPaymentSchemeSchema` (tương thích ngược snapshot cũ & mới) | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/policy-form-defaults.ts` | `@orchestrator` | `L99`, `L153`, `L205`, `L266` | Gắn `isContractSigningMilestone: true` cho `"Đợt 1 — Ký HĐMB"` ở `createDefaultPaymentScheme` (`EARLY_PAYMENT`, `HTLS_LOAN`, `INSTALLMENT`/`CUSTOM`) và `buildBlankSalesPolicyDraftSchemes` | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/SalesPolicyEditorDialog.tsx` | `@orchestrator` | `L292-L308`, `L1263`, `L1272`, `L1472-L1486`, `L1577`, `L1619-L1661` | Thêm `handleToggleContractSigningMilestone` (chọn duy nhất 1 mốc HĐMB hoặc bỏ chọn để test suy diễn nhãn); thêm cột checkbox **`HĐMB`** trước `KPBT` và mở rộng `min-w-[780px]` → `min-w-[840px]`; mở rộng Live Preview lên `sm:grid-cols-2 lg:grid-cols-5` hiển thị `Vốn TTS cần sẵn (≤ 60 ngày)` cho `EARLY_PAYMENT` hoặc `Vốn đến ký HĐMB` (kèm nguồn mốc) cho các gói khác | `Có` |
| `web/scripts/test-sales-policy-engine.ts` | `@orchestrator` | `L11`, `L13`, `L17`, `L756-L1322` | Chỉ thêm import và 5 test case mới (`SPEC 1`–`SPEC 5`); không sửa/xóa/làm yếu bất kỳ test cũ nào | `Có` |

- **File ngoài `OWNS` bị chạm (nếu có):** `Không có` *(trong `git status --short`, 2 thư mục untracked `specs/2026-12-25-compare-cashflow-payment-scenarios/` và `specs/2026-12-25-sales-policy-contract-milestone-and-unit-match/` đã tồn tại từ trước khi thực thi; toàn bộ file code bị sửa/tạo mới đều nằm trong `OWNS`)*
- **Tổng diff cuối cùng trên các file tracked:** `7 files changed, 864 insertions(+), 13 deletions(-)` *(kèm file mới `unit-type-match.ts`: 148 dòng)*

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tuần tự tại `cwd: web/` — exit code và số liệu lấy trực tiếp từ log `task-42.log`)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `EXIT=0` (`Generated Prisma Client (7.10.1) to .\src\generated\prisma in 182ms`, `.cloudflare\types\index.d.ts`, `tsc --noEmit` 0 errors) |
| `pnpm lint` | `PASS` | `EXIT=0` (`eslint` 0 errors) |
| `pnpm test` | `PASS` | `EXIT=0` — **125/125 tests passed, 0 failed, 0 cancelled, 0 skipped, 0 todo** qua 10 suite: `test-admin-contracts` (`22/22`), `test-domain-services` (`44/44`), **`test-sales-policy-engine` (`15/15`, gồm 5 test mới `SPEC 1`–`SPEC 5`)**, `test-quotes` (`8/8`), `test-layout-contracts` (`5/5`), `test-export-contracts` (`6/6`), `test-media-pipeline` (`8/8`), `test-d1-readiness` (`5/5`), `test-error-diagnostics` (`7/7`), `test-image-presentation` (`5/5`) |
| `pnpm build` | `PASS` | `EXIT=0` (`vite build` hoàn tất 5 bundles: `5.22s`, `5.64s`, `7.27s`, `11.39s`, `5.85s`, `Build complete.`) |
| `pnpm seo:release-check` | `PASS` | `EXIT=0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm prisma:validate` | `N/A` | Không thay đổi `web/prisma/schema.prisma` và không tạo SQL migration |

**Chi tiết 5 unit test mới trong `web/scripts/test-sales-policy-engine.ts`:**
```text
✔ SPEC 1: EXPLICIT contract signing milestone deducts deposit without double-counting and defaults set flag on Đợt 1 (1.1737ms)
✔ SPEC 2: INFERRED_LABEL and FIRST_INSTALLMENT contract signing milestone fallbacks (0.5558ms)
✔ SPEC 3: earlyPaymentUpfrontEquity separates <= 60d upfront cash from later handover/pink-book installments (0.5719ms)
✔ SPEC 4: isUnitTypeMatchingApplicable enforces one-way semantic subtype rules (0.7792ms)
✔ SPEC 5: evaluatedPaymentSchemeSchema parses both legacy snapshots and new milestone fields (2.4319ms)
```

---

## 3. Kiểm tra UI `/browser` (nếu SPEC có thay đổi UI Public)

- **Trạng thái:** `N/A` — SPEC chỉ bổ sung cột checkbox `HĐMB` và ô Live Preview trong hộp thoại Admin CSBH (`SalesPolicyEditorDialog.tsx`), **không** chỉnh sửa bất kỳ trang Public UI nào.

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú |
| :--- | :---: | :---: | :--- |
| `393px` | `N/A` | `N/A` | Không thay đổi UI Public |
| `480px` | `N/A` | `N/A` | Không thay đổi UI Public |
| `1440px` | `N/A` | `N/A` | Không thay đổi UI Public |

---

## 4. Kết quả kiểm định chống gian lận test (`Anti-Test-Gaming Gate`)

- [x] Không xóa hay làm yếu assertion/test case cũ (chỉ thay thế phần thân `isUnitTypeEligible` trong `policy-engine.ts` bằng hàm ủy quyền sang `unit-type-match.ts`; không xóa test/assertion nào).
- [x] Không thêm `.skip` / `.todo` / `if (false)` / tắt check (đã quét `git diff -U0` added lines: `CLEAN: 0 forbidden patterns in added diff lines.`).
- [x] Không mock giả logic nghiệp vụ lõi để ép xanh test (kiểm chứng trực tiếp `evaluatePaymentScheme`, `isUnitTypeMatchingApplicable`, `evaluatedPaymentSchemeSchema`, `buildLegacySalesPolicyFromFinancialLab`, `createDefaultPaymentScheme`, `buildBlankSalesPolicyDraftSchemes`).
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` trái quy chuẩn (`0` kết quả trên toàn bộ diff và `unit-type-match.ts`).
- [x] Đã kiểm tra ranh giới Workers trên `web/src/features/investment/unit-type-match.ts` (`0` import `node:fs`, `eval`, `new Function`, `next-mdx-remote`, `react`, `prisma`).
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `git diff -U0` và `git status --short`.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`. Lưu ý nhỏ về triển khai:
  - Trong `policy-engine.ts`, khi `scheme.category === "EARLY_PAYMENT"` mà không có đợt non-deposit nào nằm trong `monthOffset <= 2` (ví dụ lịch dùng toàn `FIXED_DATE` xa trong tương lai), engine fallback sang `equityRequiredUntilHandover` kèm `earlyPaymentUpfrontPercent` và `earlyPaymentIncludesKpbt` tính trên cùng nhóm `monthOffset <= resolvedHandoverOffset` để đảm bảo nhất quán giữa số tiền và nhãn phần trăm.
  - Trong `SalesPolicyEditorDialog.tsx`, `handleToggleContractSigningMilestone` hành xử như nhóm chọn duy nhất (khi tick 1 dòng mới sẽ bỏ cờ ở dòng cũ; cho phép bỏ tick toàn bộ để kiểm tra cơ chế `INFERRED_LABEL` / `FIRST_INSTALLMENT` trên Live Preview).
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  1. `web/src/features/investment/unit-type-match.ts` (`L28-L99`): thứ tự ưu tiên phân loại nhóm loại căn (`penthouse`, `sky_villa`, `duplex`, `shophouse`, `biet_thu`, `lien_ke`, `studio`, sau cùng mới đến regex số phòng ngủ) và quy tắc bao hàm 1 chiều cho modifier (`plus`, `corner`, `don_lap`, `song_lap`, `tu_lap`, `lien_lap`, `boutique`, `khoi_de`).
  2. `web/src/features/investment/policy-engine.ts` (`L840-L891`): ánh xạ `contractScheduleEndIndex = Math.min(schedule.length - 1, contractSigning.index + depositRowOffset)` và fallback `hasNonDepositUpfront` cho gói `EARLY_PAYMENT`.
  3. `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/SalesPolicyEditorDialog.tsx` (`L1619-L1661`): hiển thị nhãn và độ rộng 5 cột `sm:grid-cols-2 lg:grid-cols-5` trong Live Preview.

---

## 6. Kết quả Audit độc lập & Bổ sung hậu kiểm (Gemini Web · Neon)

- **Trạng thái ký duyệt:** `PASS` → Đã đổi `spec.md` sang `DONE`.
- **2 edge case đã vá bổ sung trong vòng audit:**
  1. `web/src/features/investment/policy-engine.ts` (`L864–L873`): Đổi ngưỡng gom `EARLY_PAYMENT` sang tương đối theo đợt đầu không phải đặt cọc (`(firstNonDepositRow?.monthOffset ?? 0) + EARLY_PAYMENT_UPFRONT_MAX_MONTH_OFFSET`, vẫn giữ dòng `row.isDeposit`), tránh gộp nhầm đợt bàn giao khi CSBH dùng lịch `FIXED_DATE` tương lai không có `defaultReferenceDate`.
  2. `web/src/features/investment/unit-type-match.ts` (`L76–L104`, `L129–L131`): Hỗ trợ kiểu viết liền nhà vệ sinh (`2PN2WC`, `2PN1WC`, `3PN2VS`), chặn `+` của `+ 2WC` không bị hiểu nhầm là `plus`, và thêm subtype `dual_key` (khớp 1 chiều cho cả `"4PN Dual-key"` lẫn quy tắc độc lập `"Dual-key"`).
- **Unit test bổ sung:** Thêm test `FIXED_DATE` tương lai cho `tts70` trong `SPEC 3` và các assertion `2PN2WC` / `2PN1WC` / `3PN2VS` / `2PN + 2WC` / `Dual-key` trong `SPEC 4` (`web/scripts/test-sales-policy-engine.ts`).
- **Tái kiểm chứng toàn bộ pipeline (`web/`):** `pnpm typecheck`, `pnpm lint`, `pnpm test` (`15/15` `test-sales-policy-engine`, toàn bộ 10/10 suite pass), `pnpm build` (`Build complete.`), và `pnpm seo:release-check` (`SEO_RELEASE_CHECK_OK`) đều `EXIT=0`.
