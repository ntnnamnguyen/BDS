# EXECUTION REPORT: Lõi Dữ liệu Chính sách Bán hàng (`ProjectSalesPolicy`) & Bộ Tính Dòng tiền (`policy-engine.ts`)

> **SPEC nguồn:** `specs/2026-12-20-sales-policy-engine/spec.md`
> **Ngày hoàn tất:** `2026-12-20` *(đã vá 3 lỗi sau audit SPEC 1A)*
> **Chế độ đã chạy:** `Orchestrator` *(bản vá sau audit: Single Agent — Gemini Helium High)*
> **Model thực tế đã dùng:**
> - Thực thi ban đầu: `Orchestrator (Gemini Neon High planner + Gemini Helium High executor)`
> - Thực thi bản vá sau audit: `Gemini Helium (High)`
> - Verifier (`@verifier`): `N/A (chờ Gemini Web audit lại bản vá)`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS` & số dòng `wc -l` thực tế)

| File (`repo-relative`) | Lane sở hữu | Dòng (`1-based`, từ `wc -l` / `git diff`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/prisma/schema.prisma` | Orchestrator | `L59`, `L78-L109` *(+33 dòng)* | Thêm quan hệ `salesPolicies ProjectSalesPolicy[]` trên `Project`, model `ProjectSalesPolicy`, enum `SalesPolicyStatus`. | `Có` |
| `web/prisma/migrations/0009_project_sales_policies.sql` | Orchestrator | `L1-L31` *(mới, 31 dòng)* | Migration SQL idempotent (`CREATE TABLE IF NOT EXISTS`, `CREATE UNIQUE INDEX IF NOT EXISTS`, `CREATE INDEX IF NOT EXISTS`, FK cascade). | `Có` |
| `web/src/features/investment/policy-schema.ts` | Orchestrator | `L1-L258` *(mới, 258 dòng)* | Hợp đồng Zod v4 & TS types cho `PaymentScheme`, `ProjectSalesPolicyVersion`, discounts, timing, 2-tier LTV, CRUD inputs. | `Có` |
| `web/src/features/investment/policy-engine.ts` | Orchestrator + Patch | `L1-L1370` *(mới, 1370 dòng)* | Pure engine + **bản vá sau audit**: `adjustInstallmentPercentagesForLtv` 2 lượt bảo toàn đợt cuối (`L450-L502`), kế thừa `calendarYear` cho dòng Đặt cọc (`L784-L792`), tách chuẩn 2 giai đoạn khi `principalGraceMonths < effectiveHtlsMonths` (`L851-L1005`). | `Có` |
| `web/src/features/investment/calculator.ts` | Orchestrator | `L53-L108` *(+56 dòng)* | Re-export schema/types/functions từ `policy-schema` và `policy-engine`; giữ nguyên 100% export cũ. | `Có` |
| `web/src/server/projects/sales-policy.service.ts` | Orchestrator + Patch | `L1-L561` *(mới, 561 dòng)* | D1 Prisma CRUD (chỉ dùng `getPrisma()`), `recordAudit`, `Prisma.JsonNull` khi xóa `defaultParams`, và **bản vá `activateProjectSalesPolicy`** (`L353-L482`): trả sớm khi `target.status === "ACTIVE"` và chuyển truy vấn `previouslyActive` vào trong `prisma.$transaction`. | `Có` |
| `web/src/features/projects/sales-policy.actions.ts` | Orchestrator | `L1-L246` *(mới, 246 dòng)* | `"use server"` actions với Zod v4 validation, RBAC (`projects:write` / `projects:publish` / `projects:delete_draft`), `updateTag` + `revalidatePath`. | `Có` |
| `web/scripts/test-sales-policy-engine.ts` | Orchestrator + Patch | `L1-L585` *(mới, 585 dòng)* | Đầy đủ 5 fixture gốc + **bản vá regression**: kiểm tra `htls85` giữ nguyên đợt cuối `5% / 0%` (`L388-L392`), test Đặt cọc + `FIXED_DATE` không truyền `referenceDate` (`L468-L512`), test `htlsMonths: 24, principalGraceMonths: 12, loanTermYears: 20` (`L514-L585`). | `Có` |
| `web/package.json` | Orchestrator | `L14` *(+1/-1 dòng)* | Nối thêm `&& tsx --test scripts/test-sales-policy-engine.ts` vào cuối script `"test"`. | `Có` |

- **File ngoài `OWNS` bị chạm:** `Không có` (giữ nguyên 100% các diff UI/khác sẵn có trong `git status`).

---

## 2. Chi tiết 3 lỗi đã vá sau audit SPEC 1A

1. **`adjustInstallmentPercentagesForLtv` (`web/src/features/investment/policy-engine.ts:450-502`):** Khi `delta > 0`, đổi thành 2 lượt — Lượt 1 duyệt ngược `base.length - 2` về `0` (bỏ qua đợt cuối như Sổ hồng `5%`); Lượt 2 chỉ rút từ đợt cuối (`base.length - 1`) khi `remainingToShift > 1e-6`.
2. **Bucket `yearlySummary` cho dòng Đặt cọc (`web/src/features/investment/policy-engine.ts:784-792`):** Sau khi dựng xong lịch các đợt, nếu `schedule[0]?.isDeposit` có `calendarYear === null` và `schedule[1]` có `calendarYear !== null`, gán `schedule[0].calendarYear = schedule[1].calendarYear` trước khi gọi `buildYearlySummary(schedule)`.
3. **Hai biên đã siết chặt:**
   - **(3a) Ân hạn gốc một phần trong HTLS (`web/src/features/investment/policy-engine.ts:851-1005`):** Khi `principalGraceMonths < effectiveHtlsMonths`, tách đúng giai đoạn `1..effectiveGraceInHtls` (trả lãi theo `htlsRate`) và giai đoạn `effectiveGraceInHtls + 1 .. effectiveHtlsMonths` (trả gốc + lãi với kỳ hạn `totalLoanMonths - effectiveGraceInHtls`); dư nợ gốc cuối HTLS tính qua `calculateRemainingLoanBalance(...)`; số tháng trả góp thả nổi còn lại `htlsRemainingMonths = Math.max(1, totalLoanMonths - effectiveHtlsMonths)` và đưa đúng từng tháng vào `promoPoints` cho cả `earlyPayoffCashflows` lẫn `fullTermCashflows`.
   - **(3b) Idempotency & transaction scope trong `activateProjectSalesPolicy` (`web/src/server/projects/sales-policy.service.ts:353-482`):** Nếu `target.status === "ACTIVE"` thì trả sớm ngay (không ghi đè `publishedAt`); chuyển truy vấn `previouslyActive` vào trong `prisma.$transaction(async (tx) => { ... })` và giữ biến `previouslyActive` ở scope ngoài để rollback bù trong `catch`.

---

## 3. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

Chạy tuần tự tại `cwd: web/` sau khi hoàn tất bản vá:
```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `Exit code 0` — `Generated Prisma Client (7.10.1) to ./src/generated/prisma in 117ms` + `cf workers types` + `tsc --noEmit` 0 errors |
| `pnpm lint` | `PASS` | `Exit code 0` — `eslint` 0 errors, 0 warnings |
| `pnpm test` | `PASS` | `Exit code 0` — `18/18` (`test-admin-contracts.mjs`) + `42/42` (`test-domain-services.ts`) + `7/7` (`test-sales-policy-engine.ts`), `0 fail`, `0 cancelled`, `0 skipped`, `0 todo` |
| `pnpm build` | `PASS` | `Exit code 0` — `vite build` (`✓ built in 2.54s`, `2.93s`, `2.85s`, `3.77s`, `2.70s`), `Build complete.` |
| `pnpm seo:release-check` | `PASS` | `Exit code 0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |

Chi tiết 7/7 test trong `scripts/test-sales-policy-engine.ts`:
- `✔ Fixture 1: Starlake The Prime (K8C-1105) exact deposit deduction and KPBT estimation (3.844012ms)`
- `✔ Fixture 2: CapitaLand Maison Privée 4 schemes, chained discounts, 2PN+ eligibility, yearly summary (2.971105ms)`
- `✔ Fixture 3: Fair PV_cost, r*, two-tier LTV (85%/70%) and Feasibility Gate on 10B unit (1.361726ms)`
- `✔ Fixture 4: buildLegacySalesPolicyFromFinancialLab creates 3 valid schemes (1.755083ms)`
- `✔ Fixture 5: RBAC permissions, recordAudit, and idempotent SQL migration contracts hold (0.25649ms)`
- `✔ Regression: deposit inherits first FIXED_DATE installment calendarYear without referenceDate (0.205498ms)`
- `✔ Regression: partial principal grace (12m/24m HTLS) keeps 216 floating months and reduces payoff balance (0.283506ms)`

---

## 4. Kiểm tra UI `/browser`

- `N/A` — SPEC 1A và bản vá không sửa đổi bất kỳ file UI hay route công khai nào.

---

## 5. Kết quả kiểm định chống gian lận test

- [x] Không xóa hay làm yếu assertion/test case cũ (`18/18` admin contracts + `42/42` domain services + 5 fixture gốc giữ nguyên pass).
- [x] Không thêm `.skip` / `.todo` / `if (false)` / tắt check.
- [x] Không hardcode kết quả cho các fixture hoặc regression test — mọi số liệu tính từ công thức tổng quát của `policy-engine.ts`.
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` (`grep -rnE` qua 5 file TS mới: `CLEAN: 0 anti-gaming matches`).
- [x] Chỉ sửa đúng 4 file trong `OWNS` của bản vá (`policy-engine.ts`, `sales-policy.service.ts`, `test-sales-policy-engine.ts`, `report.md`); giữ nguyên toàn bộ diff khác trong `git status`.
- [x] Đã cập nhật lại toàn bộ số dòng từ kết quả `wc -l`, `git diff -U0`, và `grep -nE` thực tế.

---

## 6. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`. *(Lưu ý: `pnpm prisma:validate` và `pnpm prisma:generate` không chạy lại riêng vì `schema.prisma` không đổi ở bản vá; `pnpm typecheck` đã tự chạy `prisma generate` và pass `Exit code 0`.)*
- **Điểm cần Architect (Gemini Web / Neon) review nhanh:**
  - `promoMonthlyPayment` trả ra trên `PolicyLoanBreakdown` khi `0 < principalGraceMonths < effectiveHtlsMonths` đang đại diện cho mức trả hàng tháng của giai đoạn đầu tiên (ân hạn gốc); chi phí `promoPoints` từng tháng của cả 2 giai đoạn (`1..effectiveGraceInHtls` và `effectiveGraceInHtls+1..effectiveHtlsMonths`) đã được tính tách biệt đầy đủ trong `earlyPayoffCashflows` và `fullTermCashflows`.
  - Xác nhận bản vá `activateProjectSalesPolicy` (`target.status === "ACTIVE"` early return + truy vấn `previouslyActive` trong `$transaction`).
