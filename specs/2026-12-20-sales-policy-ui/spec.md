# SPEC 1B: Nâng cấp UI Đa Chính sách (`FinancialLabBlock`) & Quản trị Phiên bản CSBH (`/admin/projects/[id]/edit`)

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-20`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `/swarm` (2 workers độc lập `Helium Medium` + 1 `@verifier` khác model `Neon Medium` hoặc `Claude Sonnet 5.5`)
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc kiểm tra /browser 393px / 480px / 1440px · Light + Dark trên /projects/[slug]?tab=financial-lab)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

| Thứ tự | Điều kiện của SPEC này | Khớp? |
| :---: | :--- | :---: |
| 1 | Các bước lặp lại giống hệt nhau trên danh sách lớn (`/run-workflow`)? | Không |
| 2 | 1 lỗi khó, race condition cần đào sâu (`/boost`)? | Không |
| 3 | **Nhiều module tách biệt hoàn toàn, không sửa chung file (`/swarm`)?** | **Có** |
| 4 | Dự án nhiều mốc kéo dài nhiều giờ/ngày (`/teamwork`)? | Không |
| 5 | Tính năng nhiều bước phụ thuộc tuần tự (`Orchestrator`)? | Không |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau (`Single Agent`)? | Không |

**Lý do chọn chế độ:** Hợp đồng lõi SPEC 1A (`policy-schema.ts`, `policy-engine.ts`, `sales-policy.service.ts`, `sales-policy.actions.ts`) đã cố định và pass 100% test. SPEC 1B tách sạch thành **2 làn hoàn toàn không giao nhau về file (`0` file dùng chung)**:
- **Lane 1 (`@public-ui`):** Trang dự án công khai + `FinancialLabBlock` đa phương án + URL `?pv=` + xuất ảnh PNG phía khách.
- **Lane 2 (`@admin-ui`):** Giao diện quản trị phiên bản CSBH + trình soạn N phương án + công cụ **"Sinh nhanh đợt lặp"** trong `/admin/projects/[id]/edit`.
- **Verifier (`@verifier`):** Chạy model **khác workers** (`Gemini Neon` hoặc `Claude Sonnet 5.5`), kiểm chéo `OWNS`, chạy duy nhất 1 lần chuỗi kiểm tra trong `web/` + `/browser` 3 khung hình × Light/Dark.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Mục tiêu (In-Scope)

#### Phần A — Public Financial Lab đa chính sách (Lane 1: `@public-ui`)
1. **Nạp phiên bản CSBH an toàn từ D1 & cơ chế chống nhảy số qua `?pv=`:**
   - Ở `web/src/app/(public)/projects/[slug]/page.tsx`, đọc thêm query param `pv` (mã phiên bản CSBH).
   - Gọi `getActiveProjectSalesPolicy(project.id)` và (nếu có `pv`) `getProjectSalesPolicyByVersionCode(project.id, pv)` **trong khối `try/catch` trả fallback `null`** (để không bao giờ crash trang khi local dev chưa chạy migration `0009` hoặc D1 rỗng).
   - Truyền `salesPolicy` (ưu tiên bản khớp `pv`, nếu không thì bản `ACTIVE`, nếu vẫn `null` thì `FinancialLabBlock` tự dựng 3 phương án tương thích ngược qua `buildLegacySalesPolicyFromFinancialLab(data)`) cùng `activePolicyVersionCode` xuống `ProjectDetailView` → `ProjectDetailTabs` → `BlockRenderer` → `FinancialLabBlock`.
   - Khi khách mở link có `?pv=<bản-cũ>` mà `salesPolicy.versionCode !== activePolicyVersionCode` (và `activePolicyVersionCode` tồn tại): hiển thị thanh thông báo gọn gàng theo chuẩn Gallery Pine & Bronze: *"Đang xem CSBH phiên bản `<versionCode>` — CĐT đã cập nhật `<activePolicyVersionCode>`"* kèm nút bấm chuyển sang CSBH mới nhất.
2. **Nâng cấp `FinancialLabBlock` sang N phương án + Chỉ số so sánh công bằng (`PV_cost`, `r*`, Feasibility Gate):**
   - Dùng `comparePolicySchemes(...)` từ `@/features/investment/calculator` thay vì khóa cứng 3 phương án.
   - Truyền `unitType: activeUnit?.unitType` để tự động kiểm tra điều kiện áp dụng (`isEligible`, VD gói *Siêu đặc quyền* chỉ dành cho `2PN+` sẽ hiện nhãn lý do không áp dụng khi chọn `3PN`).
   - Đưa các tham số nâng cao vào khối thu gọn **`<details>`** (đúng **Copy Minimalism** `AGENTS.md` §4):
     - **Chi phí cơ hội vốn (`r`, mặc định `6%/năm`)**
     - **Ngân sách vốn tự có tối đa (tùy chọn — ghi rõ gồm KPBT & 5% sổ)** & **Ngân sách trả góp/tháng tối đa (tùy chọn)** để kích hoạt Feasibility Gate
     - **Chế độ đánh giá vay HTLS:** `Tất toán cuối HTLS` (mặc định) vs. `Giữ vay hết kỳ`
   - **Bảng so sánh động N phương án** (`overflow-x-auto`): thay bảng 3 cột cứng bằng danh sách so sánh N phương án hiển thị rõ bằng ngôn ngữ đời thường (không lạm dụng thuật ngữ học thuật ở tiêu đề chính):
     - Tên phương án + huy hiệu trạng thái (`Khuyến nghị phù hợp`, `Tối ưu chi phí vốn`, hoặc lý do `Không áp dụng` / `Vượt ngân sách`)
     - Giá thực trả sau chiết khấu (+ tổng chiết khấu)
     - Vốn tự có cần chuẩn bị (đến bàn giao / tổng vốn tự có)
     - **Chi phí thực quy đổi hôm nay** (`pvCost`) + chú thích gọn mức `r%`
     - **Lãi suất quy đổi của chiết khấu** (`breakEvenRatePercent` — VD: *"Trả sớm lời ~10,0%/năm"*, ẩn/gạch ngang `—` khi `null` hoặc trùng baseline)
     - Nghĩa vụ trả ngân hàng sau ân hạn (hoặc `0 đ` với gói không vay; nếu gói có ân hạn gốc ngắn hơn thời gian HTLS thì ghi chú rõ giai đoạn)
   - **Lộ trình thanh toán tách nguồn & gom theo năm (`FinancialLabPolicyScheduleCard.tsx`):**
     - Nút chuyển đổi 2 chế độ xem: **"Theo từng đợt"** (hiển thị Đợt · Mốc thời gian · Khách tự đóng · NH giải ngân · 2% KPBT · Tổng đợt) và **"Gom theo năm"** (`yearlySummary`: `Năm 2026 / 2027 / 2028 / ...`).
     - Hiển thị rõ dòng ghi chú khi `isKpbtEstimated === true` (`2% KPBT tạm tính theo giá trước VAT ước tính`).
   - **Chia sẻ Link (`?pv=...`) + Xuất ảnh PNG ngay cho khách:**
     - Mở rộng `share-params.ts` thêm 4 trường tùy chọn tương thích ngược: `policyVersion` (`pv`), `schemeCode` (`flScheme`), `opportunityRatePercent` (`flOpp`), `loanEvaluationMode` (`flLoanMode`).
     - Tích hợp nút **`SummaryImageButton`** (tái sử dụng `@/components/ui/summary-image-button` và payload `kind: "analysis"` của `summary-card.ts` — **không sửa `summary-card.ts`**) đặt gọn cạnh **`ScenarioShareBar`** trong `FinancialLabResultsPanel.tsx` để khách tải ảnh PNG tóm tắt phương án đang chọn gửi Zalo.

#### Phần B — Admin quản trị đa phiên bản CSBH (Lane 2: `@admin-ui`)
1. **Nạp danh sách phiên bản CSBH trong `/admin/projects/[id]/edit`:**
   - Ở `web/src/app/(admin)/admin/projects/[id]/edit/page.tsx`, gọi `listProjectSalesPolicies(project.id)` trong `try/catch` (fallback `[]` khi D1 local chưa có bảng) và truyền `initialSalesPolicies` vào `ProjectPageEditorClient`.
2. **Panel quản trị phiên bản CSBH (`ProjectSalesPoliciesPanel.tsx`):**
   - Hiển thị danh sách phiên bản theo trạng thái (`ACTIVE` nổi bật đầu tiên, `DRAFT`, `ARCHIVED`), gồm `versionCode`, `title`, ngày hiệu lực, số phương án (`schemes.length`), link tài liệu gốc nếu có.
   - Đầy đủ thao tác gắn trực tiếp với Server Actions trong `@/features/projects/sales-policy.actions`:
     - **Tạo bản nháp mới** (`createProjectSalesPolicyDraftAction`) — có sẵn nút tạo nhanh từ mẫu chuẩn (3 gói cơ bản) hoặc trống.
     - **Nhân bản (Clone)** từ bất kỳ bản `ACTIVE`/`ARCHIVED`/`DRAFT` nào (`cloneProjectSalesPolicyAction`) để tạo bản `DRAFT` mới khi CĐT đổi chính sách.
     - **Chỉnh sửa** bản `DRAFT` (`updateProjectSalesPolicyDraftAction`).
     - **Kích hoạt (`ACTIVE`)** (`activateProjectSalesPolicyAction`) & **Lưu trữ (`ARCHIVED`)** (`archiveProjectSalesPolicyAction`) — **chỉ hiển thị/cho phép khi `canPublish === true` (`ADMIN`)**, ẩn hoặc disable rõ lý do với `EDITOR`.
     - **Xóa bản nháp (`DRAFT`)** (`deleteDraftProjectSalesPolicyAction`) — **chỉ hiển thị/cho phép khi `canDeleteDraft === true` (`ADMIN`)**.
3. **Trình soạn thảo CSBH (`SalesPolicyEditorDialog.tsx`) + Công cụ "Sinh nhanh đợt lặp":**
   - Cho phép chỉnh sửa thông tin phiên bản (`versionCode`, `title`, `effectiveFrom`, `effectiveTo`, `sourceDocumentUrl`, `note`, `defaultOpportunityRatePercent`) và danh sách **N phương án `PaymentScheme`** (thêm, xóa, nhân bản phương án).
   - Mỗi phương án chỉnh được: `code`, `name`, `category`, `applicableUnitTypes` (nhập dạng danh sách phân cách bằng dấu phẩy, VD `2PN+, 3PN`), `depositAmount`, `deductDepositFromFirstInstallment`, `vatRate`, `kpbtPercent`, `kpbtBase`, danh sách `discounts[]` (thêm/xóa `PERCENT` / `FIXED_VND` + `base`), cấu hình vay 2 ngưỡng (`maxLtvPercent`, `htlsLtvPercent`, `htlsMonths`, `htlsRate`, `principalGraceMonths`, `floatingInterestRate`, `loanTermYears`, `prepaymentFeePercent`), và bảng `installments[]`.
   - **Tiện ích "Sinh nhanh đợt lặp" (`generateRepeatedInstallments` trong `policy-form-defaults.ts`):** Cho phép nhập nhanh (VD: *Số đợt = 8*, *Mỗi đợt = 5%*, *Cách nhau = 60 ngày*, *Nhãn gốc = "Đợt tiến độ"*) rồi chèn/nối ngay 8 đợt liên tiếp vào danh sách mà không phải gõ tay từng dòng.
   - **Khối xem trước trực tiếp (Live Preview):** Chạy `evaluatePaymentScheme(...)` ngay trong dialog với một mức giá giả định (VD `10 tỷ`) để Admin kiểm tra tổng `%` đã đủ `100%`, giá sau chiết khấu và `PV_cost` trước khi bấm Lưu.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- **KHÔNG làm SPEC 2 (`QuoteSnapshot`, route `/q/[code]`, PDF A4 Phiếu tính giá riêng hay form nhập tên khách/mã căn nội bộ)** — phần này để riêng SPEC 2.
- **KHÔNG sửa** bất kỳ file nào của SPEC 1A (`schema.prisma`, `0009_*.sql`, `policy-schema.ts`, `policy-engine.ts`, `sales-policy.service.ts`, `sales-policy.actions.ts`, `calculator.ts`), `summary-card.ts`, `download-pdf.ts`, `package.json`, `rbac.ts`.
- **KHÔNG làm vỡ các test contract sẵn có trong `web/scripts/test-admin-contracts.mjs:750-797`** và **`web/scripts/test-domain-services.ts:2272-2365`**.
- **KHÔNG xóa/revert diff sẵn có** trong `web/src/features/projects/blocks/financial-lab/FinancialLabControlsPanel.tsx` (giữ nguyên wrapper `<div className="relative mt-1.5 min-w-0">` + `<ChevronDown>` + `appearance-none pr-9` cho `<select id="flab-unit-select">`) và không chạm các file UI modified khác ngoài `OWNS`.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** `params` và `searchParams` trong Next.js 16 pages luôn `await`; Client Components **tuyệt đối không value-import** `@/server/projects/sales-policy.service` (có `import "server-only"`) — chỉ dùng `import type` hoặc import type từ `@/features/investment/policy-schema` / Server Actions từ `@/features/projects/sales-policy.actions`.
- [x] **Bảo mật & RBAC (`AGENTS.md` §3):** Admin UI ẩn/chặn nút Kích hoạt (`ACTIVE`), Lưu trữ (`ARCHIVED`) khi `!canPublish` và nút Xóa nháp khi `!canDeleteDraft` (song song lớp chặn server trong `sales-policy.actions.ts`).
- [x] **UI Editorial v4 (Gallery Pine & Bronze · Dual-Theme — Mọi màn hình Public ở Lane 1):**
  - Token `--tlc-*` đồng bộ Light & `.dark`; **tuyệt đối không dùng `text-white` hay `bg-white` cứng** trong `FinancialLabControlsPanel.tsx` / `FinancialLabResultsPanel.tsx` / `FinancialLabPolicyScheduleCard.tsx` (dùng `bg-tlc-pine text-tlc-pine-on`, `bg-tlc-elevated`, `bg-tlc-surface`, `bg-tlc-canvas`).
  - **Cấm `rounded-full`** trên mọi nút bấm, chip chọn phương án, huy hiệu chứa chữ (chỉ dùng `rounded-[4px]` hoặc `rounded-none`).
  - **Copy Minimalism & Intrinsic Web Design:** Đưa tham số nâng cao vào `<details>`, không viết câu giải thích dài dòng hiển nhiên; dùng `<MetricRow>`, `<MetaList>`, `<ScrollRail>`, `<ActionBar>` từ `@/components/ui/layout-primitives` và `.metric-value` (`tabular-nums whitespace-nowrap shrink-0`) trên mọi cột/ô số tiền; bảng dữ liệu luôn bọc `overflow-x-auto` để không tràn ngang ở `393px`.
- [x] **Contract bảo toàn bắt buộc (kiểm tra trước khi `[done]`):**
  - `FinancialLabControlsPanel.tsx` phải giữ nguyên chuỗi `max={100}`, `Vượt mức chuẩn dự án`, `bg-tlc-pine-tint`, và **không** chứa `text-white` hay `bg-white` (`test-admin-contracts.mjs:778-785`).
  - `FinancialLabResultsPanel.tsx` phải tiếp tục dùng `ScenarioShareBar` (`test-admin-contracts.mjs:766-769`).
  - `FinancialLabBlock.tsx` phải tiếp tục dùng `parseFinancialLabSearchParams`, `buildFinancialLabSharePath`, `buildFinancialLabZaloSummary` (`test-admin-contracts.mjs:791-796`).
  - `parseFinancialLabSearchParams` trong `share-params.ts` **chỉ được thêm các key mới (`policyVersion`, `schemeCode`, `opportunityRatePercent`, `loanEvaluationMode`) vào object trả về khi chúng thực sự xuất hiện trong `searchParams` hoặc `defaults`** — tuyệt đối không tự chèn mặc định khiến `assert.deepEqual(roundTripped, scenario)` tại `test-domain-services.ts:2321` bị fail!
- [x] **Tab SSR (`AGENTS.md` §5):** `ProjectDetailTabs` giữ nguyên nội dung các tab trong SSR HTML (`hidden={!selected}`).

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc `/swarm` bắt buộc:** 2 làn hoàn toàn độc lập (`0` file dùng chung). Workers chỉ chạy check nhẹ cục bộ (`pnpm eslint <file-của-mình>`); **tuyệt đối không chạy `pnpm build` hay `pnpm typecheck` song song giữa các worker**. Dồn toàn bộ chuỗi kiểm tra + `/browser` về `@verifier` ở bước cuối.
> **Tối ưu Quota:** Giữ báo cáo `[done]` của mỗi worker ngắn gọn (≤ 250 từ), liệt kê rõ `repo-relative` paths và số dòng `1-based` đo bằng `wc -l` / `git diff -U0`.

### Lane 1 — `@public-ui` (Model: `Gemini Helium Medium`)
- **OWNS (chỉ được tạo mới / chỉnh sửa đúng 11 file này):**
  1. `web/src/features/investment/share-params.ts` *(thêm optional `policyVersion` (`pv`), `schemeCode` (`flScheme`), `opportunityRatePercent` (`flOpp`), `loanEvaluationMode` (`flLoanMode`), bảo toàn `assert.deepEqual` ở `test-domain-services.ts:2321`)*
  2. `web/src/app/(public)/projects/[slug]/page.tsx` *(đọc `pv` từ `searchParams`, fetch CSBH có `try/catch` fallback `null`, truyền `salesPolicy` & `activePolicyVersionCode`)*
  3. `web/src/app/(admin)/admin/projects/[id]/preview/page.tsx` *(fetch active CSBH có `try/catch` fallback `null`, truyền xuống `ProjectDetailView`)*
  4. `web/src/features/projects/components/ProjectDetailView.tsx` *(nhận & truyền tiếp `salesPolicy`, `activePolicyVersionCode`)*
  5. `web/src/features/projects/blocks/ProjectDetailTabs.tsx` *(nhận & truyền tiếp `salesPolicy`, `activePolicyVersionCode`; giữ nguyên `pv` khi chuyển tab nếu có)*
  6. `web/src/features/projects/blocks/BlockRenderer.tsx` *(nhận & truyền tiếp `salesPolicy`, `activePolicyVersionCode` xuống `FinancialLabBlock`)*
  7. `web/src/features/projects/blocks/FinancialLabBlock.tsx` *(tích hợp `comparePolicySchemes`, legacy adapter fallback, stale `?pv=` banner, bộ chọn N phương án, `<details>` cho `r`/Feasibility/loanMode, giữ các hàm share-params cũ)*
  8. `web/src/features/projects/blocks/financial-lab/FinancialLabControlsPanel.tsx` *(giữ diff `ChevronDown` sẵn có, nâng cấp chọn N phương án + khối `<details>` nâng cao, giữ đủ contract `test-admin-contracts.mjs`)*
  9. `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx` *(bảng so sánh N phương án kèm `PV_cost` & `r*`, tích hợp `SummaryImageButton` cạnh `ScenarioShareBar`, tích hợp `FinancialLabPolicyScheduleCard`)*
  10. `web/src/features/projects/blocks/financial-lab/FinancialLabPolicyScheduleCard.tsx` *(tạo mới: lịch thanh toán 2 chế độ "Theo từng đợt" / "Gom theo năm", tách 3 nguồn tiền + ghi chú KPBT tạm tính)*
  11. `web/scripts/test-domain-services.ts` *(chỉ nối thêm 1 test ở cuối file cho round-trip 4 query params mới của `share-params.ts`; TUYỆT ĐỐI không sửa/xóa 42 test cũ)*
- **MUST NOT TOUCH:**
  - Mọi file của Lane 2 (`/admin/projects/[id]/edit/*`, `web/scripts/test-sales-policy-engine.ts`).
  - Mọi file ngoài danh sách `OWNS`, bao gồm `summary-card.ts`, `policy-engine.ts`, `policy-schema.ts`, `package.json`, `test-admin-contracts.mjs`.
- **DONE MEANS:**
  - Chạy `cd web && pnpm eslint <các-file-OWNS-của-Lane-1>` đạt `0` lỗi và `cd web && npx tsx --test scripts/test-domain-services.ts` pass toàn bộ (`43/43`).
  - Gửi `@verifier [done]` ngắn gọn kèm đường dẫn `repo-relative` và số dòng `1-based` đo bằng `wc -l` / `git diff -U0`.

### Lane 2 — `@admin-ui` (Model: `Gemini Helium Medium`)
- **OWNS (chỉ được tạo mới / chỉnh sửa đúng 6 file này):**
  1. `web/src/app/(admin)/admin/projects/[id]/edit/page.tsx` *(gọi `listProjectSalesPolicies(project.id)` trong `try/catch` fallback `[]`, truyền `initialSalesPolicies` xuống `ProjectPageEditorClient`)*
  2. `web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectPageEditorClient.tsx` *(nhận `initialSalesPolicies`, gắn `<ProjectSalesPoliciesPanel />` vào bố cục trang chỉnh sửa mà không làm ảnh hưởng state lưu block/metadata hiện có)*
  3. `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/policy-form-defaults.ts` *(tạo mới: preset tạo bản nháp CSBH, `createDefaultPaymentScheme`, và `generateRepeatedInstallments` sinh nhanh N đợt lặp cách nhau X ngày)*
  4. `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/ProjectSalesPoliciesPanel.tsx` *(tạo mới: danh sách phiên bản `DRAFT`/`ACTIVE`/`ARCHIVED`, tạo mới, clone, sửa draft, activate/archive theo `canPublish`, delete draft theo `canDeleteDraft`)*
  5. `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/SalesPolicyEditorDialog.tsx` *(tạo mới: dialog chỉnh sửa bản `DRAFT` đầy đủ metadata + N phương án + chiết khấu + vay 2 ngưỡng + bảng đợt + khối "Sinh nhanh đợt lặp" + live preview qua `evaluatePaymentScheme`)*
  6. `web/scripts/test-sales-policy-engine.ts` *(chỉ nối thêm 2 test ở cuối file: (a) test `generateRepeatedInstallments` sinh chuẩn 8 đợt × 5% cách 60 ngày và (b) static contract check `ProjectSalesPoliciesPanel.tsx` gate nút theo `canPublish` & `canDeleteDraft`; TUYỆT ĐỐI không sửa/xóa 7 test cũ)*
- **MUST NOT TOUCH:**
  - Mọi file của Lane 1 (`(public)/*`, `preview/page.tsx`, `ProjectDetailView.tsx`, `blocks/*`, `share-params.ts`, `test-domain-services.ts`).
  - Mọi file ngoài danh sách `OWNS`, bao gồm `sales-policy.service.ts`, `sales-policy.actions.ts`, `package.json`, `test-admin-contracts.mjs`.
- **DONE MEANS:**
  - Chạy `cd web && pnpm eslint <các-file-OWNS-của-Lane-2>` đạt `0` lỗi và `cd web && npx tsx --test scripts/test-sales-policy-engine.ts` pass toàn bộ (`9/9`).
  - Gửi `@verifier [done]` ngắn gọn kèm đường dẫn `repo-relative` và số dòng `1-based` đo bằng `wc -l` / `git diff -U0`.

### Verifier Lane — `@verifier` (Bắt buộc pin model KHÁC workers: `Gemini Neon Medium` hoặc `Claude Sonnet 5.5`)
- **OWNS:** Chỉ ghi duy nhất `specs/2026-12-20-sales-policy-ui/report.md`. **Tuyệt đối không tự sửa bất kỳ file code nào trong `web/`.**
- **DONE MEANS:**
  - Kiểm chéo 100% `git status --short` và `git diff --stat`: xác nhận 2 làn không chạm file ngoài `OWNS`, không revert các diff cũ đang có sẵn.
  - Chạy `wc -l` trên các file mới và `git diff -U0` trên các file sửa để xác minh số dòng 1-based trong báo cáo `[done]`.
  - Chạy trọn bộ chuỗi kiểm tra ở Mục 5 trong `cwd: web/` (chỉ 1 lần ở bước cuối) và kiểm tra `/browser` trên 1 trang chi tiết dự án công khai (`/projects/<slug>?tab=financial-lab`) ở cả 6 tổ hợp `393px` / `480px` / `1440px` × Light & Dark.
  - Đối chiếu Checklist chống gian lận test (Mục 6); nếu lỗi → gửi `reject` trực tiếp cho đúng worker phụ trách sửa, chỉ ký `PASS` khi xanh hoàn toàn và đã ghi đầy đủ vào `specs/2026-12-20-sales-policy-ui/report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Chạy duy nhất 1 lần bởi `@verifier` trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung
- **Tìm kiếm/đếm dòng trong shell:** Dùng `grep -rn` / `git diff -U0` / `wc -l`, **không dùng `rg`**.
- **Số lượng test kỳ vọng:** `18/18` (`test-admin-contracts.mjs`) + `43/43` (`test-domain-services.ts`) + `9/9` (`test-sales-policy-engine.ts`), `0 fail`, `0 skipped`.
- **Kiểm tra UI `/browser` (bắt buộc cho Lane 1):**
  - Mở một trang chi tiết dự án có block `FINANCIAL_LAB` (VD `/projects/<slug>?tab=financial-lab` từ trang `/projects` trên dev server `:3001`), thử chuyển qua lại giữa các phương án thanh toán, mở khối `<details>` nâng cao, và chuyển tab lịch `"Theo từng đợt"` / `"Gom theo năm"`.
  - Xác nhận không tràn ngang (`scrollWidth <= clientWidth`), không treo dấu `·`, không bẻ đôi `.metric-value`, không dùng `rounded-full` trên nút/nhãn chữ, không phát sinh console error mới do UI trên cả 6 tổ hợp:
    - `393px` (Light & Dark)
    - `480px` (Light & Dark)
    - `1440px` (Light & Dark)
  - *(Ghi chú môi trường: nếu D1 local chưa chạy `d1:init:local` làm xuất hiện lỗi nền `D1_ERROR: no such table`, ghi rõ như sai lệch môi trường chứ không tính là lỗi UI, nhưng tuyệt đối không được có lỗi React hydration/runtime hay 404 asset.)*

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc `REJECT` nếu phát hiện bất kỳ hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Toàn bộ 18 test `test-admin-contracts.mjs`, 42 test cũ `test-domain-services.ts`, và 7 test cũ `test-sales-policy-engine.ts` giữ nguyên pass không bị sửa yếu.
- [ ] **Không skip/tắt test:** Không có `.skip`, `.todo`, `if (false)`.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any` trong mọi file mới/sửa.
- [ ] **Không lọt `server-only` vào Client Component** và không dùng `text-white` / `bg-white` / `rounded-full` trái chuẩn Editorial v4 ở Lane 1.
- [ ] **Không sửa ngoài `OWNS`** và giữ nguyên 100% các diff sẵn có trong `git status` (kể cả wrapper `<ChevronDown>` ở `FinancialLabControlsPanel.tsx`).
- [ ] **Số dòng trong `report.md` được đo thực tế bằng `wc -l` / `git diff -U0`** (không ước lượng bằng trí nhớ).

---

## 7. Prompt bàn giao sang Antigravity App

Chọn chế độ **`Orchestrator` (`Gemini Neon High` planner + `Gemini Helium High` executor)** trong khung chat của Antigravity App rồi dán nguyên khối sau:

```text
/swarm Đọc và thực thi SPEC 1B tại specs/2026-12-20-sales-policy-ui/spec.md (áp dụng skill run-spec).
Tạo đúng 2 worker độc lập trên Gemini Helium Medium (@public-ui cho Lane 1 và @admin-ui cho Lane 2) với danh sách OWNS và MUST NOT TOUCH tuyệt đối không giao nhau ở Mục 4.
Giữ nguyên 100% các diff đang có sẵn trong git status (đặc biệt wrapper ChevronDown + appearance-none trong FinancialLabControlsPanel.tsx) và bảo toàn toàn bộ contract trong test-admin-contracts.mjs & test-domain-services.ts (không thêm default keys vào kết quả parseFinancialLabSearchParams khi param không tồn tại).
Workers chỉ chạy eslint cục bộ và file test riêng của làn mình, KHÔNG chạy pnpm build hay pnpm typecheck song song; giữ báo cáo [done] ngắn gọn (<= 250 từ) kèm số dòng đo bằng wc -l / git diff -U0.
Pin @verifier chạy trên model KHÁC với workers (Gemini Neon Medium hoặc Claude Sonnet 5.5), chỉ đọc diff, chạy duy nhất 1 lần chuỗi kiểm tra trong web/ (pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check), kiểm tra /browser 393px/480px/1440px Light + Dark trên trang dự án (?tab=financial-lab), kiểm tra chống gian lận test theo Mục 6, rồi ghi báo cáo đầy đủ vào specs/2026-12-20-sales-policy-ui/report.md. Không commit, không deploy.
```
