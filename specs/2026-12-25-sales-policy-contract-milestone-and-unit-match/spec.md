# SPEC: Chuẩn hóa Mốc Ký HĐMB (`isContractSigningMilestone`), Vốn tự có theo bản chất gói & Khớp loại căn CSBH

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-25`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Không (chỉ bổ sung cột checkbox & Live Preview trong Admin CSBH)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống:

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (DB → Server → UI)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | **Single Agent** | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Thay đổi có chuỗi phụ thuộc tuần tự chặt chẽ từ schema (`policy-schema.ts`, `unit-type-match.ts`) → engine (`policy-engine.ts`, `calculator.ts`) → tương thích snapshot báo giá (`quotes/schemas.ts`) → Admin CSBH (`policy-form-defaults.ts`, `SalesPolicyEditorDialog.tsx`) → unit test (`test-sales-policy-engine.ts`). Dùng **Orchestrator (Neon + Helium)** đảm bảo đồng bộ kiểu dữ liệu và không cần migration D1.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

SPEC này là **bước nền tảng bắt buộc (Bước 1/2)** trước SPEC `2026-12-25-compare-cashflow-payment-scenarios`, nhằm giải quyết 3 điểm thiếu hụt cốt lõi của engine CSBH hiện tại để tính dòng tiền so sánh căn hộ sát thực tế mua chung cư Hà Nội:

1. **Bổ sung cờ mốc Ký HĐMB (`isContractSigningMilestone`) trong lịch thanh toán (không cần migration D1):**
   - Trong `web/src/features/investment/policy-schema.ts`, thêm trường optional `isContractSigningMilestone: z.boolean().optional()` vào `paymentInstallmentSchema` (cùng cấp với `isHandoverMilestone`). Vì `ProjectSalesPolicy.schemes` lưu dạng JSON trong D1, thay đổi này tương thích ngược 100% với dữ liệu hiện có.
2. **Tính đúng 2 mốc vốn tự có theo bản chất từng phương án trong `policy-engine.ts`:**
   - **Mốc đến Ký HĐMB** (dùng cho `INSTALLMENT`, `HTLS_LOAN`, `CUSTOM`):
     - Export type `ContractSigningMilestoneSource = "EXPLICIT" | "INFERRED_LABEL" | "FIRST_INSTALLMENT"`.
     - Xác định đợt mốc Ký HĐMB trên `orderedInstallments` (trước khi chèn dòng đặt cọc):
       1. `EXPLICIT`: đợt đầu tiên có `item.isContractSigningMilestone === true`.
       2. `INFERRED_LABEL`: nếu chưa tick cờ, tìm đợt đầu tiên có `label`, `timing.milestoneEvent` hoặc `timing.label` khớp regex `/hđmb|hdmb|hợp\s*đồng\s*mua\s*bán|hop\s*dong\s*mua\s*ban/i`.
       3. `FIRST_INSTALLMENT`: fallback đợt đầu tiên (`order` nhỏ nhất).
     - Ánh xạ sang chỉ số dòng tương ứng trong `schedule` (đã gồm dòng `isDeposit` ở đầu nếu `deductDepositFromFirstInstallment = true`) và cộng dồn `row.buyerAmount + row.kpbtAmount` từ đầu đến hết dòng mốc Ký HĐMB đó → **`equityRequiredUntilContract`**. Lưu ý: vì `deductDepositFromFirstInstallment` đã trừ tiền cọc khỏi Đợt 1 nên cộng từ dòng 0 đến dòng mốc Ký HĐMB không bao giờ cộng đúp tiền cọc.
     - Tính **`contractSigningBuyerPercent`**: tổng `row.buyerPercent` (làm tròn 2 chữ số thập phân) từ đầu đến hết dòng mốc Ký HĐMB.
   - **Mốc vốn cần sẵn cho gói Thanh toán sớm** (chỉ tính khi `scheme.category === "EARLY_PAYMENT"`, ngược lại `null`):
     - Định nghĩa hằng số `EARLY_PAYMENT_UPFRONT_MAX_MONTH_OFFSET = 2` (trong vòng ≤ 60 ngày từ lúc ký, bao trọn cọc + ký HĐMB + đợt đóng sớm 15–60 ngày, tự động tách phần 5% sổ hồng hoặc phần bàn giao đóng sau 12–24 tháng của gói TTS 70%).
     - Cộng `row.buyerAmount + row.kpbtAmount` của các dòng trong `schedule` có `row.monthOffset <= EARLY_PAYMENT_UPFRONT_MAX_MONTH_OFFSET` → **`earlyPaymentUpfrontEquity`** (nếu không có dòng nào khớp, fallback `equityRequiredUntilHandover`).
     - Tính kèm **`earlyPaymentUpfrontPercent`** (tổng `buyerPercent` các dòng đó) và **`earlyPaymentIncludesKpbt`** (`boolean`, `true` nếu có dòng nào trong nhóm đóng sớm có `kpbtAmount > 0`).
   - **Đảm bảo tương thích ngược 100% với Phiếu tính giá đã đóng băng (`/q/[code]`):**
     - Trên interface `EvaluatedPaymentScheme`, khai báo các trường mới ở dạng optional (`?:`) để `quote.computedSnapshot` (được parse từ D1 qua `evaluatedPaymentSchemeSchema`) luôn gán được vào `EvaluatedPaymentScheme` trong `PublicQuoteView.tsx` và `QuoteLivePreviewCard.tsx`, dù `evaluatePaymentScheme()` luôn trả đầy đủ giá trị khi chạy mới.
     - Trên `evaluatedPaymentSchemeSchema` (`web/src/features/quotes/schemas.ts`), bổ sung các trường mới ở dạng `.optional()` tương ứng.
   - **Cập nhật `buildLegacySalesPolicyFromFinancialLab()`** trong `policy-engine.ts`: gắn `isContractSigningMilestone: true` cho đợt 1 (`Ký HĐMB`) ở cả 3 scheme legacy (`early_payment`, `installment`, `htls_loan`).
3. **Chuẩn hóa logic khớp loại căn `isUnitTypeEligible()` qua module dùng chung `unit-type-match.ts`:**
   - Tạo file thuần `web/src/features/investment/unit-type-match.ts` (không phụ thuộc React/DOM/Prisma) export:
     - `isUnitTypeMatchingApplicable(applicableUnitTypes: readonly string[], unitType?: string | null): { isEligible: boolean; reason: string | null }`
   - Quy tắc khớp theo thứ tự ưu tiên (chống khớp nhầm subtype thực tế ở Hà Nội):
     1. `applicableUnitTypes.length === 0` hoặc `!unitType?.trim()` → `{ isEligible: true, reason: null }`.
     2. Chuẩn hóa chuỗi (`trim`, `toLowerCase`, gom khoảng trắng, bỏ dấu tiếng Việt): nếu khớp tuyệt đối với 1 mục trong `applicableUnitTypes` → hợp lệ.
     3. Khớp ngữ nghĩa an toàn theo subtype:
        - Nhóm chuẩn hóa hỗ trợ: `studio`, `1pn`, `1pn_plus` (`1pn+`, `1pn+1`, `1pn + 1`, `1 phòng ngủ + 1`), `2pn`, `2pn_plus` (`2pn+`, `2pn+1`, `2pn + 1`, `2 phòng ngủ + 1`), `3pn`, `3pn_plus` / `3pn_corner` (`3pn+`, `3pn góc`), `4pn`, `penthouse`, `duplex`, `shophouse`, `biet_thu` (`biệt thự`, `villa`), `lien_ke` (`liền kề`, `nhà phố`).
        - Luật bao hàm **1 chiều** cho căn `+1` / góc / loại hình cụ thể:
          - Quy tắc rộng (VD `"2PN"` hoặc `"2 Phòng ngủ"`) **khớp** cả `"2 Phòng ngủ"`, `"Căn hộ 2 phòng ngủ"`, `"2PN + 1"`, `"2PN góc"`.
          - Quy tắc hẹp (VD `"2PN+"`, `"1PN+1"`, `"Penthouse"`, `"Biệt thự Đơn lập"`) **chỉ khớp** căn cùng subtype hẹp đó, **không** khớp căn `"2 Phòng ngủ"` thường hoặc `"4 Phòng ngủ"` thường.
          - Quy tắc `"Biệt thự"` khớp `"Biệt thự Đơn lập"` / `"Biệt thự Song lập"`, **không** khớp `"Boutique Shophouse"`.
   - Thay hàm nội bộ `isUnitTypeEligible` trong `policy-engine.ts` gọi `isUnitTypeMatchingApplicable`.
4. **Cập nhật Admin CSBH (`policy-form-defaults.ts` & `SalesPolicyEditorDialog.tsx`):**
   - Trong `policy-form-defaults.ts`: gắn `isContractSigningMilestone: true` cho đợt `"Đợt 1 — Ký HĐMB"` ở `createDefaultPaymentScheme` (`EARLY_PAYMENT`, `HTLS_LOAN`, `INSTALLMENT`, `CUSTOM`) và `buildBlankSalesPolicyDraftSchemes`.
   - Trong `SalesPolicyEditorDialog.tsx`:
     - Bổ sung cột checkbox **`HĐMB`** (tooltip `title="Mốc ký HĐMB"`, `aria-label={\`Mốc ký HĐMB đợt ${idx + 1}\`}`) ngay trước cột `KPBT` và `BG` trong bảng lịch đợt thanh toán (mở rộng `min-w-[780px]` lên `min-w-[840px]` để không chật cột).
     - Trong khối **Xem trước trực tiếp (Live Preview)**, hiển thị thêm ô/dòng tóm tắt vốn tự có tương ứng (`Vốn đến ký HĐMB` cho Tiến độ / Vay HTLS / Tùy chỉnh, hoặc `Vốn TTS cần sẵn (≤ 60 ngày)` cho Thanh toán sớm) để Admin xác minh ngay khi tick checkbox.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không chỉnh sửa giao diện Public `/projects/compare`, `/projects/[slug]`, `/q/[code]` hay file PDF/PNG (thuộc SPEC 2 `2026-12-25-compare-cashflow-payment-scenarios`).
- Không chỉnh sửa `web/prisma/schema.prisma` và không tạo SQL migration.
- Không thay đổi công thức tính chiết khấu, KPBT, lãi vay thả nổi, stress-test `+2%` / `+4%`, `pvCost` hay `breakEvenRate` hiện có trong `policy-engine.ts`.
- Không thay đổi kiến trúc tổng thể, không migrate `shadcn/ui` sang Base UI, không thêm biến BFF cũ (`API_BASE_URL`, `BACKEND_ADMIN_API_KEY`).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong runtime request/SSR; không dùng `eval`/`new Function`/`next-mdx-remote`.
- [ ] **D1 & Prisma 7:** Không thay đổi `web/prisma/schema.prisma`, không tạo SQL migration.
- [ ] **Bảo mật & RBAC:** Không thay đổi auth/RBAC/audit/Turnstile/media upload.
- [ ] **UI Editorial v4 & Layout v5:** Không thay đổi trang công khai (chỉ chỉnh bảng Admin `SalesPolicyEditorDialog.tsx` giữ nguyên phong cách Admin hiện tại).
- [ ] **SEO & Editorial Gate:** Không ảnh hưởng SEO/sitemap/metadata công khai.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Chế độ:** `Orchestrator (Neon + Helium)` — thực thi tuần tự 1 luồng.

### Execution Lane — `@orchestrator` (Neon plan + Helium execute)
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/src/features/investment/unit-type-match.ts` *(NEW)*
  - `web/src/features/investment/policy-schema.ts`
  - `web/src/features/investment/policy-engine.ts`
  - `web/src/features/investment/calculator.ts`
  - `web/src/features/quotes/schemas.ts`
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/policy-form-defaults.ts`
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/SalesPolicyEditorDialog.tsx`
  - `web/scripts/test-sales-policy-engine.ts` *(chỉ thêm test case mới, không xóa/làm yếu test cũ)*
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - `web/prisma/**`, `web/package.json`, `web/pnpm-lock.yaml`
  - Toàn bộ file Public UI trong `web/src/features/projects/**` và `web/src/app/(public)/**`
  - `web/src/features/quotes/components/**`, `web/src/server/quotes/**`
  - Các assertion test hiện có trong `web/scripts/**`
- **DONE MEANS (điều kiện hoàn thành cụ thể):**
  - `paymentInstallmentSchema` hỗ trợ `isContractSigningMilestone?: boolean`.
  - `evaluatePaymentScheme()` trả đầy đủ `equityRequiredUntilContract`, `contractSigningBuyerPercent`, `contractSigningMilestoneSource`, `earlyPaymentUpfrontEquity`, `earlyPaymentUpfrontPercent`, `earlyPaymentIncludesKpbt`.
  - `isUnitTypeMatchingApplicable` xử lý đúng khớp chuẩn & subtype-safe cho loại căn Hà Nội.
  - `evaluatedPaymentSchemeSchema` tương thích cả snapshot cũ (không có field mới) lẫn snapshot mới.
  - Admin `SalesPolicyEditorDialog.tsx` có cột checkbox `HĐMB` và hiển thị số vốn tương ứng trong Live Preview.
  - Ghi đầy đủ bằng chứng vào `specs/2026-12-25-sales-policy-contract-milestone-and-unit-match/report.md`.

### Verifier Lane — `@verifier` *(model khác với worker)*
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, ghi báo cáo vào `specs/2026-12-25-sales-policy-contract-milestone-and-unit-match/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Đối chiếu `git diff` với danh sách `OWNS` và Checklist Mục 6.
  - Xác nhận pass 100% lệnh ở Mục 5.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung bắt buộc
- **Tìm kiếm/đếm dòng trong shell:** Dùng `git grep -n` hoặc `grep -rn`, không mặc định gọi `rg`.
- [x] **Unit tests mới trong `web/scripts/test-sales-policy-engine.ts`:**
  1. **Mốc Ký HĐMB (`EXPLICIT`):** Lịch có Đợt 1 đặt cọc/VBTT 10% (`M0`) + Đợt 2 Ký HĐMB 15% (`M3`, `isContractSigningMilestone: true`) + Đợt 3–5 tiến độ → `equityRequiredUntilContract` bằng đúng 25% (có trừ cọc không cộng đúp), `contractSigningBuyerPercent === 25`, `contractSigningMilestoneSource === "EXPLICIT"`.
  2. **Mốc Ký HĐMB (`INFERRED_LABEL` & `FIRST_INSTALLMENT`):** Chính sách cũ không set cờ nhưng nhãn có `"Ký HĐMB"` → `INFERRED_LABEL`; chính sách không có nhãn HĐMB → `FIRST_INSTALLMENT` lấy đúng đợt đầu tiên.
  3. **Thanh toán sớm (`earlyPaymentUpfrontEquity`):**
     - Gói TTS 95% (Đợt 1 25% M0 + Đợt 2 70% + KPBT sau 30 ngày + Đợt 3 5% sổ hồng M24) → `earlyPaymentUpfrontEquity` bằng đúng `95% + KPBT`, `earlyPaymentUpfrontPercent === 95`, `earlyPaymentIncludesKpbt === true`.
     - Gói TTS 70% (Đợt 1 20% M0 + Đợt 2 50% sau 30 ngày + Đợt 3 25% + KPBT bàn giao M18 + Đợt 4 5% sổ hồng M24) → `earlyPaymentUpfrontEquity` bằng đúng `70%` (không gộp bàn giao M18), `earlyPaymentUpfrontPercent === 70`, `earlyPaymentIncludesKpbt === false`.
     - Scheme `INSTALLMENT` / `HTLS_LOAN` → `earlyPaymentUpfrontEquity === null`.
  4. **Khớp loại căn (`isUnitTypeMatchingApplicable`):**
     - `["2PN"]` khớp `"2 Phòng ngủ"`, `"Căn hộ 2 phòng ngủ"`, `"2PN + 1"`, không khớp `"3 Phòng ngủ"`.
     - `["2PN+"]` khớp `"2PN + 1"` / `"2PN+1"`, **không** khớp `"2 Phòng ngủ"` thường.
     - `["Penthouse"]` khớp `"Penthouse"`, **không** khớp `"4 Phòng ngủ"`.
     - `["Biệt thự"]` khớp `"Biệt thự Đơn lập"`, **không** khớp `"Boutique Shophouse"`.
  5. **Tương thích ngược `evaluatedPaymentSchemeSchema`:** Parse thành công cả payload legacy thiếu các trường mới lẫn payload mới từ `evaluatePaymentScheme()`.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` chỉ để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không thay hàm kiểm tra thật bằng stub trả về `true` cứng.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file nằm trong `git status --short` đều thuộc danh sách `OWNS` (hoặc `specs/2026-12-25-sales-policy-contract-milestone-and-unit-match/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn file và số dòng trong `report.md` đều kiểm chứng được bằng file thật và log lệnh thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/run-spec specs/2026-12-25-sales-policy-contract-milestone-and-unit-match/spec.md
Thực thi theo đúng chế độ Orchestrator (Neon + Helium) trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ và ghi đầy đủ kết quả vào specs/2026-12-25-sales-policy-contract-milestone-and-unit-match/report.md.
```
