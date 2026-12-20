# SPEC 2B: Giao diện Phiếu Tính Giá Công khai (`/q/[code]`) & Trang Quản trị Phiếu (`/admin/quotes`)

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-20`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `/swarm` (2 workers độc lập `Helium Medium` + 1 `@verifier` khác model `Claude Sonnet 5.5` hoặc `Neon Medium`)
> **Mức độ ảnh hưởng UI Public:** `Có (route công khai /q/[code] noindex — bắt buộc kiểm tra /browser 393px / 480px / 1440px · Light + Dark)`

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

**Lý do chọn chế độ:** Toàn bộ lõi dữ liệu, RBAC, PII redaction và bộ xuất PNG/PDF của SPEC 2A (`ProjectQuoteSnapshot`, `quotes.service.ts`, `quotes/actions.ts`, `QuoteExportActions.tsx`) đã hoàn tất và đóng `DONE`. SPEC 2B tách sạch thành **2 làn hoàn toàn độc lập (`0` file dùng chung)**:
- **Lane 1 (`@public-quote`):** Route `/q/[code]` (`noindex`, `force-dynamic`, chống rò PII qua metadata, thanh báo CSBH mới + xem thử client-side) + khóa gate vào `verify-seo-release.mjs` + test trong `test-quotes.ts`.
- **Lane 2 (`@admin-quotes`):** Trang `/admin/quotes` (lập phiếu theo dự án/CSBH/mã căn/tên khách + live preview + quản lý thu hồi/khôi phục/xóa) + gắn menu vào `AdminShell.tsx` + test trong `test-admin-contracts.mjs`.
- **Verifier (`@verifier`):** Chạy trên model **khác workers** (`Claude Sonnet 5.5` hoặc `Gemini Neon Medium`), chỉ đọc diff, chạy duy nhất 1 lần chuỗi kiểm tra trong `web/` + `/browser` 3 khung hình × Light/Dark.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Mục tiêu (In-Scope)

#### Phần A — Route Phiếu tính giá công khai `/q/[code]` (Lane 1: `@public-quote`)
1. **Route `web/src/app/(public)/q/[code]/page.tsx`:**
   - Bắt buộc đặt `export const dynamic = "force-dynamic";` và `export const revalidate = 0;`.
   - `await params` (Next.js 16), gọi `getPublicQuoteSnapshotByShortCode(code)` từ `@/server/quotes/quotes.service` **trong khối `try/catch`** (fallback `{ state: "NOT_FOUND" }` nếu D1 local chưa có bảng).
   - **`generateMetadata({ params })` chống lập chỉ mục & chống rò PII:**
     - Mọi trường hợp luôn trả `robots: { index: false, follow: false, noarchive: true, nocache: true }`.
     - Khi `state === "ACTIVE"`: `title` và `openGraph.title` chỉ dùng thông tin trung tính như `"Phiếu tính giá tạm tính · <projectName> · Mã căn <unitCode>"`, `description` chỉ ghi CSBH và phương án — **TUYỆT ĐỐI KHÔNG đưa `customerName` vào `title`, `description`, `openGraph`, hay `twitter` metadata** (tránh crawler Zalo/Facebook/Google lưu tên khách vào cache preview).
     - Khi `REVOKED` / `EXPIRED` / `NOT_FOUND`: trả title trung tính `"Phiếu tính giá không khả dụng"` cùng `robots: { index: false, follow: false, noarchive: true, nocache: true }`.
   - **Xử lý 4 trạng thái trong page:**
     - `NOT_FOUND` → gọi `notFound()`.
     - `REVOKED` hoặc `EXPIRED` → hiển thị giao diện trạng thái lịch sự (chuẩn Gallery Pine & Bronze) thông báo *"Phiếu tính giá đã được thu hồi hoặc hết hiệu lực — vui lòng liên hệ tư vấn viên để nhận bảng tính mới nhất"* kèm nút chuyển sang `/contact` và `/projects` (**tuyệt đối không render bất kỳ số liệu tài chính, mã căn hay tên khách nào**).
     - `ACTIVE` → render `<PublicQuoteView quote={result.quote} latestActivePolicy={result.latestActivePolicy} hasNewerActivePolicy={result.hasNewerActivePolicy} />`.
2. **Component `web/src/features/quotes/components/PublicQuoteView.tsx` (`"use client"`):**
   - Tuân thủ tuyệt đối **UI Editorial v4 (Gallery Pine & Bronze · Dual-Theme)**: chỉ dùng token `--tlc-*`, `rounded-[4px]` / `rounded-none`, `.metric-value` (`tabular-nums whitespace-nowrap shrink-0`), `overflow-x-auto` cho bảng, **cấm `text-white`, `bg-white`, `rounded-full`**.
   - **Phần đầu phiếu:** Nhãn `"Phiếu tính giá tạm tính"`, `<h1>` ngắn gọn giữ 1 dòng không tràn trên `393px` (VD `Căn ${quote.unitCode}` + tên dự án ngay dưới), metadata gọn gồm mã phiếu (`shortCode.toUpperCase()`), ngày lập (`formatViDate(quote.createdAt)`), mã CSBH (`policyVersionCode`), loại căn & diện tích (`unitType`, `areaNetSqm`), và dòng `"Kính gửi: <customerName>"` (nếu có).
   - **Thanh cảnh báo & Chế độ xem thử khi CĐT có CSBH mới (`hasNewerActivePolicy && latestActivePolicy`):**
     - Hiện thanh thông báo chuẩn Editorial v4 (`border-tlc-bronze-border bg-tlc-bronze-tint text-tlc-bronze`): *"Phiếu gốc lập theo CSBH `<quote.policyVersionCode>`. Chủ đầu tư đã cập nhật CSBH `<latestActivePolicy.versionCode>`."*
     - Cho phép khách bật/tắt 2 chế độ ngay trên trình duyệt (không ghi đè D1):
       - **`Phiếu gốc đã lập`** *(mặc định — giữ nguyên `quote.computedSnapshot` đóng băng 100%)*
       - **`Xem thử theo CSBH mới nhất`** *(tìm scheme khớp `quote.selectedSchemeCode` trong `latestActivePolicy.schemes` hoặc fallback scheme đầu tiên, chạy `evaluatePaymentScheme(...)` từ `@/features/investment/policy-engine` với cùng `listedPriceWithVat`, `priceBeforeVatOverride`, `unitType`, `selectedLtvPercent`, `opportunityRatePercent`, `loanEvaluationMode`, `referenceDate`; hiển thị ngắn gọn mức chênh lệch giá thực trả và vốn tự có so với phiếu gốc)*.
   - **4 khối nội dung rõ ràng:**
     1. **Bóc tách giá & KPI cốt lõi:** Giá niêm yết gồm VAT, Giá trước VAT *(chính xác / tạm tính)*, từng dòng chiết khấu, Giá thực trả HĐMB, `${kpbtPercent}% KPBT`, Tổng thanh toán, Tổng vốn tự có, và **Chi phí thực quy đổi hôm nay** (`PV_cost` kèm `r%`).
     2. **Lộ trình thanh toán tách nguồn:** Tái sử dụng trực tiếp **`FinancialLabPolicyScheduleCard`** từ `@/features/projects/blocks/financial-lab/FinancialLabPolicyScheduleCard` (có sẵn 2 tab "Theo từng đợt" / "Gom theo năm" và ghi chú KPBT tạm tính).
     3. **Phương án vay & Stress-test sau ân hạn** *(chỉ hiển thị khi `activeComputed.loan !== null`)*: Khoản vay, tỷ lệ vay, mức trả trong HTLS, bước nhảy sau ân hạn và 3 kịch bản `base` / `+2%` / `+4%`.
     4. **Ghi chú tư vấn, Thanh xuất file & Miễn trừ:** Hiển thị `advisorNote` (nếu có), gắn `<QuoteExportActions quote={quote} />` (PNG + PDF A4 + Copy link/Zalo — ghi chú rõ khi đang bật xem thử CSBH mới rằng file tải về là bản phiếu gốc đã cố định), link xem chi tiết dự án `/projects/${quote.projectSlug}`, và câu miễn trừ tạm tính.
3. **Khóa SEO release check (`web/scripts/verify-seo-release.mjs`):**
   - Thêm 1 kiểm tra `requireFile("src/app/(public)/q/[code]/page.tsx", [["quote route noindex", /index:\s*false/]])` ngay sau check `/projects/compare/page.tsx`.

#### Phần B — Trang quản trị Phiếu tính giá `/admin/quotes` & Menu Admin (Lane 2: `@admin-quotes`)
1. **Gắn mục menu vào `web/src/components/admin/AdminShell.tsx`:**
   - Thêm `{ href: "/admin/quotes", label: "Phiếu tính giá", icon: Calculator, permission: "projects:read" }` (import `Calculator` hoặc `FileSpreadsheet` từ `lucide-react`) vào `NAV_ITEMS` ngay sau mục `/admin/projects`, giữ nguyên mọi mục menu và `logoutAction` hiện có.
2. **Helper tải tùy chọn Dự án & CSBH (`web/src/app/(admin)/admin/quotes/_lib/quote-project-options.server.ts`):**
   - `import "server-only";` — dùng `getPrisma()` lấy danh sách dự án kèm `salesPolicies` (ưu tiên `ACTIVE` → `DRAFT` → `ARCHIVED`) và `page.blocks`.
   - Với mỗi dự án, serialize `schemes` qua `paymentSchemeSchema.array().safeParse(...)` và luôn cung cấp fallback legacy qua `buildLegacySalesPolicyFromFinancialLab` từ block `FINANCIAL_LAB` (khớp 100% logic của `createProjectQuoteSnapshot` ở SPEC 2A) để dự án chưa cấu hình CSBH v2 vẫn lập được phiếu ngay.
3. **Trang server `web/src/app/(admin)/admin/quotes/page.tsx`:**
   - `export const dynamic = "force-dynamic";`
   - Bắt buộc gọi `const actor = await requireAdminPermission("projects:read");`, tính `canWrite = hasAdminPermission(actor.role, "projects:write")` và `canDelete = hasAdminPermission(actor.role, "projects:delete_draft")`.
   - Đọc `await searchParams` (`search`, `projectId`, `status`, `page`), gọi `listAdminQuoteSnapshots(...)` và `loadAdminQuoteProjectOptions()` trong `try/catch` (hiển thị `<AdminErrorAlert />` nếu DB lỗi, giống mẫu `/admin/pois/page.tsx`).
   - Dùng `<AdminPageHeader />` + mount `<QuotesManagerClient />`.
4. **Tách gọn 3 Client Component trong `_components/` (tránh file khổng lồ > 600 dòng):**
   - **`CreateQuoteForm.tsx`** *(~250–400 dòng)*: chọn Dự án → chọn phiên bản CSBH (mặc định `ACTIVE` hoặc `LEGACY_DEFAULT`) → chọn Phương án thanh toán → nhập `unitCode`, `unitType`, `areaNetSqm`, `customerName`, `listedPriceWithVat`, `priceBeforeVatOverride` (tùy chọn), tham số vay (`selectedLtvPercent`, `floatingInterestRateOverride`, `loanTermYearsOverride`, `opportunityRatePercent`, `loanEvaluationMode`, `referenceDate`, `expiresAt`), `advisorNote` (gửi khách) và `internalNote` (chỉ nội bộ). Validate cơ bản trước khi gọi `createProjectQuoteSnapshotAction(...)`.
   - **`QuoteLivePreviewCard.tsx`** *(~200–300 dòng)*:
     - Chế độ **Live Preview** (khi đang gõ form): chạy `evaluatePaymentScheme(...)` ngay trên client hiển thị giá thực trả, chiết khấu, `2% KPBT` (tạm tính/chính xác), vốn tự có, `PV_cost`, cảnh báo `ineligibleReason` nếu chọn sai loại căn (VD chọn gói `2PN+` cho `3PN`), và bảng tiến độ rút gọn.
     - Chế độ **Phiếu đã lưu** (`savedQuote: AdminQuoteSnapshot`): hiển thị đầy đủ mã ngắn `/q/${savedQuote.shortCode}`, gắn nhãn rõ khối `internalNote` (*"Ghi chú nội bộ — không gửi khách"*), link mở `/q/${savedQuote.shortCode}` ở tab mới, và gắn **`<QuoteExportActions quote={toPublicQuoteSnapshot(savedQuote)} />`** để sales xuất ngay PNG / PDF / Zalo.
   - **`QuotesManagerClient.tsx`** *(~300–450 dòng)*:
     - Bộ lọc (`search`, `projectId`, `status`), nút **"Tạo phiếu mới"** (ẩn/disable nếu `!canWrite`), bảng danh sách phiếu đã lập (có phân trang qua `PaginationBar` nếu cần hoặc hiển thị tổng số phiếu).
     - Thao tác trên từng dòng: **Xem & Xuất** (mở dialog preview có `QuoteExportActions`), **Mở link `/q/[code]`** (khi `ACTIVE`), **Thu hồi** (`revokeProjectQuoteSnapshotAction`) / **Mở lại** (`restoreProjectQuoteSnapshotAction`) **chỉ hiển thị khi `canWrite === true`**, và **Xóa vĩnh viễn** (`deleteRevokedQuoteSnapshotAction`) **chỉ hiển thị khi `canDelete === true` và `quote.status === "REVOKED"`**.
     - Dialog tạo phiếu chia 2 cột (`CreateQuoteForm` trái · `QuoteLivePreviewCard` phải); ngay sau khi tạo thành công, chuyển sang chế độ hiển thị phiếu vừa tạo để bấm **Lưu PNG / Tải PDF / Copy link** ngay lập tức.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- **KHÔNG sửa bất kỳ file nào của SPEC 1A, SPEC 1B hay SPEC 2A** (`schema.prisma`, `0009_*.sql`, `0010_*.sql`, `policy-engine.ts`, `quotes/schemas.ts`, `quotes.service.ts`, `quotes/actions.ts`, `quote-export.ts`, `QuoteSheetPdf.tsx`, `QuoteExportActions.tsx`, `FinancialLabPolicyScheduleCard.tsx`, `summary-card.ts`, `robots.ts`, `audit-redaction.ts`, `package.json`, `rbac.ts`).
- **KHÔNG làm Pha 3 (bảng hàng `ProjectUnit` / import Excel)** trong SPEC 2B.
- **KHÔNG sửa/xóa test cũ** trong `test-quotes.ts` (6 test cũ) hay `test-admin-contracts.mjs` (18 test cũ).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** `params` và `searchParams` luôn `await`; truy cập DB chỉ qua `getPrisma()` trong Server Component / `*.server.ts`; Client Components **tuyệt đối không value-import `@/server/`** (chỉ import Server Actions từ `@/features/quotes/actions` và DTO/types từ `@/features/quotes/schemas`).
- [x] **Bảo mật, RBAC & PII (`AGENTS.md` §3):**
  - `/q/[code]/page.tsx` tuyệt đối không đưa `customerName` vào `generateMetadata` (`title`, `description`, `openGraph`, `twitter`), luôn đặt `robots: { index: false, follow: false, noarchive: true, nocache: true }`.
  - `/q/[code]` khi `REVOKED` / `EXPIRED` không render bất kỳ giá/mã căn/tên khách nào.
  - `/admin/quotes` yêu cầu `projects:read`; nút tạo/thu hồi/mở lại khóa theo `canWrite` (`projects:write`); nút xóa vĩnh viễn phiếu `REVOKED` khóa theo `canDelete` (`projects:delete_draft`).
- [x] **UI Editorial v4 (Gallery Pine & Bronze · Dual-Theme — Mọi UI Public ở Lane 1):**
  - Chỉ dùng token `--tlc-*`, `rounded-[4px]` / `rounded-none`, `.metric-value`, `overflow-x-auto` cho bảng; **cấm `text-white`, `bg-white`, `rounded-full`** trong `PublicQuoteView.tsx` và `(public)/q/[code]/page.tsx`.
- [x] **Giữ file gọn & dễ bảo trì:** Mỗi file component mới trong Lane 2 (`CreateQuoteForm.tsx`, `QuoteLivePreviewCard.tsx`, `QuotesManagerClient.tsx`) giữ dưới ~500 dòng, không gom tất cả vào 1 file khổng lồ.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc `/swarm` bắt buộc:** 2 làn hoàn toàn độc lập (`0` file dùng chung). Workers chỉ chạy check nhẹ cục bộ (`pnpm eslint <file-của-mình>` và file test riêng của làn mình); **TUYỆT ĐỐI KHÔNG chạy `pnpm build` hay `pnpm typecheck` song song giữa các worker**. Dồn toàn bộ chuỗi kiểm tra + `/browser` về `@verifier` ở bước cuối.
> **Tối ưu Quota:** Giữ báo cáo `[done]` của mỗi worker ngắn gọn (`<= 250` từ), kèm đường dẫn `repo-relative` và số dòng `1-based` đo bằng `wc -l` / `git diff -U0`.

### Lane 1 — `@public-quote` (Model: `Gemini Helium Medium`)
- **OWNS (chỉ được tạo mới / chỉnh sửa đúng 4 file này):**
  1. `web/src/app/(public)/q/[code]/page.tsx` *(tạo mới: `force-dynamic`, `revalidate = 0`, PII-free `generateMetadata` `noindex`, xử lý `ACTIVE`/`REVOKED`/`EXPIRED`/`NOT_FOUND`)*
  2. `web/src/features/quotes/components/PublicQuoteView.tsx` *(tạo mới: `"use client"`, UI Editorial v4, thanh báo CSBH mới + toggle xem thử client-side qua `evaluatePaymentScheme`, tái dùng `FinancialLabPolicyScheduleCard` & `QuoteExportActions`)*
  3. `web/scripts/verify-seo-release.mjs` *(chỉnh sửa tối thiểu: thêm 1 `requireFile` kiểm tra `index:\s*false` trên `src/app/(public)/q/[code]/page.tsx`)*
  4. `web/scripts/test-quotes.ts` *(chỉ nối thêm 2 test mới ở cuối file: Test 7 kiểm tra contract `/q/[code]/page.tsx` & PII-free metadata, Test 8 kiểm tra `PublicQuoteView.tsx` Editorial v4 & không dùng `internalNote` / `@/server/`; TUYỆT ĐỐI giữ nguyên 6 test cũ)*
- **MUST NOT TOUCH:**
  - Mọi file của Lane 2 (`AdminShell.tsx`, `src/app/(admin)/admin/quotes/**`, `web/scripts/test-admin-contracts.mjs`).
  - Mọi file SPEC 1A/1B/2A khác (`quotes.service.ts`, `QuoteExportActions.tsx`, `FinancialLabPolicyScheduleCard.tsx`, `summary-card.ts`, `package.json`, ...).
- **DONE MEANS:**
  - Chạy `cd web && pnpm eslint src/app/\(public\)/q/\[code\]/page.tsx src/features/quotes/components/PublicQuoteView.tsx` đạt `0` lỗi, `cd web && npx tsx --test scripts/test-quotes.ts` pass **`8/8`**, và `cd web && pnpm seo:release-check` pass `Exit code 0`.
  - Gửi `@verifier [done]` ngắn gọn kèm số dòng thực tế từ `wc -l` / `git diff -U0`.

### Lane 2 — `@admin-quotes` (Model: `Gemini Helium Medium`)
- **OWNS (chỉ được tạo mới / chỉnh sửa đúng 7 file này):**
  1. `web/src/components/admin/AdminShell.tsx` *(chỉnh sửa tối thiểu: thêm mục `/admin/quotes` `"Phiếu tính giá"` gắn `permission: "projects:read"` vào `NAV_ITEMS`)*
  2. `web/src/app/(admin)/admin/quotes/_lib/quote-project-options.server.ts` *(tạo mới: `server-only`, tải dự án + phiên bản CSBH + fallback legacy `FINANCIAL_LAB`)*
  3. `web/src/app/(admin)/admin/quotes/page.tsx` *(tạo mới: `force-dynamic`, `requireAdminPermission("projects:read")`, `canWrite`/`canDelete`, `try/catch` với `AdminErrorAlert`)*
  4. `web/src/app/(admin)/admin/quotes/_components/CreateQuoteForm.tsx` *(tạo mới: `"use client"`, form tạo phiếu gọn sạch, gọi `createProjectQuoteSnapshotAction`)*
  5. `web/src/app/(admin)/admin/quotes/_components/QuoteLivePreviewCard.tsx` *(tạo mới: `"use client"`, xem trước trực tiếp qua `evaluatePaymentScheme` hoặc hiển thị phiếu đã lưu + `internalNote` + `QuoteExportActions`)*
  6. `web/src/app/(admin)/admin/quotes/_components/QuotesManagerClient.tsx` *(tạo mới: `"use client"`, lọc/tìm kiếm, bảng quản lý phiếu, tạo/thu hồi/khôi phục theo `canWrite`, xóa vĩnh viễn theo `canDelete`)*
  7. `web/scripts/test-admin-contracts.mjs` *(chỉ nối thêm 1 test ở cuối file: Test 19 kiểm tra `AdminShell.tsx` `/admin/quotes` nav entry, `/admin/quotes/page.tsx` RBAC, `QuotesManagerClient.tsx` gate `canWrite`/`canDelete` và 3 file `_components/` không value-import `@/server/`; TUYỆT ĐỐI giữ nguyên 18 test cũ)*
- **MUST NOT TOUCH:**
  - Mọi file của Lane 1 (`src/app/(public)/q/**`, `PublicQuoteView.tsx`, `verify-seo-release.mjs`, `test-quotes.ts`).
  - Mọi file SPEC 1A/1B/2A khác (`quotes.service.ts`, `quotes/actions.ts`, `QuoteExportActions.tsx`, `package.json`, ...).
- **DONE MEANS:**
  - Chạy `cd web && pnpm eslint src/components/admin/AdminShell.tsx src/app/\(admin\)/admin/quotes/page.tsx src/app/\(admin\)/admin/quotes/_lib/quote-project-options.server.ts src/app/\(admin\)/admin/quotes/_components/CreateQuoteForm.tsx src/app/\(admin\)/admin/quotes/_components/QuoteLivePreviewCard.tsx src/app/\(admin\)/admin/quotes/_components/QuotesManagerClient.tsx` đạt `0` lỗi và `cd web && node --test scripts/test-admin-contracts.mjs` pass **`19/19`**.
  - Gửi `@verifier [done]` ngắn gọn kèm số dòng thực tế từ `wc -l` / `git diff -U0`.

### Verifier Lane — `@verifier` (Bắt buộc pin model KHÁC workers: `Claude Sonnet 5.5` hoặc `Gemini Neon Medium`)
- **OWNS:** Chỉ ghi duy nhất `specs/2026-12-20-quote-snapshots-ui/report.md`. **Tuyệt đối không tự sửa bất kỳ file code nào trong `web/`.**
- **DONE MEANS:**
  - Kiểm chéo 100% `git status --short` và `git diff --stat`: xác nhận 2 làn chỉ chạm đúng `4 + 7 = 11` file trong `OWNS`, không đụng file nào khác.
  - Chạy `wc -l` cho tất cả file mới và `git diff -U0` cho file sửa để xác minh số dòng 1-based trong báo cáo `[done]`.
  - Chạy duy nhất 1 lần chuỗi kiểm tra ở Mục 5.1 tại `cwd: web/` và chạy kiểm tra `/browser` theo Mục 5.2.
  - Đối chiếu Checklist chống gian lận test (Mục 6); nếu sai lệch → gửi `reject` trực tiếp cho đúng worker phụ trách sửa, chỉ ký `PASS` khi mọi gate xanh hoàn toàn và đã ghi đầy đủ báo cáo vào `specs/2026-12-20-quote-snapshots-ui/report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

### 5.1. Chuỗi lệnh kiểm tra bắt buộc (chạy 1 lần bởi `@verifier` tại `cwd: web/`)
```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

- **Tìm kiếm/đếm dòng trong shell:** Dùng `grep -rn`, `wc -l`, `git diff -U0` — **không dùng `rg`**.
- **Số lượng test kỳ vọng:** **`79/79` pass** (`19/19` `test-admin-contracts.mjs` + `43/43` `test-domain-services.ts` + `9/9` `test-sales-policy-engine.ts` + `8/8` `test-quotes.ts`), `0 fail`, `0 skipped`.
- **`pnpm seo:release-check`:** `Exit code 0` (`SEO_RELEASE_CHECK_OK`).

### 5.2. Kiểm tra UI `/browser` (6 tổ hợp: `393px` / `480px` / `1440px` × Light & Dark)
- **Kiểm tra route công khai `/q/[code]`:**
  - Nếu dev server `:3001` có D1 local đã khởi tạo (có thể tạo 1 phiếu mẫu tại `/admin/quotes` khi dev bypass bật, hoặc kiểm tra một mã `/q/<shortCode>` vừa tạo): kiểm tra đủ 6 tổ hợp `393px` / `480px` / `1440px` × Light & Dark trên `/q/<shortCode>` (xác nhận 0 tràn ngang, 0 lỗi React/hydration, 0 lỗi 404 asset, `<h1>` 1 dòng, `.metric-value` không bị bẻ đôi, 0 `rounded-full` trên nút/nhãn chữ, nút PNG & PDF hoạt động không crash, và kiểm tra `<meta name="robots">` có `noindex`).
  - Nếu D1 local chưa khởi tạo bảng `project_quote_snapshots` (không thể tạo phiếu thật vì ngoài phạm vi `OWNS` không chạy `d1:init:local`): kiểm tra `/admin/quotes` hiển thị `<AdminErrorAlert>` lịch sự không crash 500 + `/q/ab23cd45ef67` trả trạng thái không tìm thấy sạch không lỗi React/hydration ở cả 6 tổ hợp viewport × theme, và ghi rõ giới hạn môi trường D1 local vào Mục 5 của `report.md`.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc `REJECT` nếu phát hiện bất kỳ hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Toàn bộ `18` test cũ `test-admin-contracts.mjs`, `43` test `test-domain-services.ts`, `9` test `test-sales-policy-engine.ts` và `6` test cũ `test-quotes.ts` giữ nguyên pass, cộng thêm `3` test mới (`79/79`).
- [ ] **Không skip/tắt test:** Không có `.skip(`, `.todo(`, `if (false)`.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any`.
- [ ] **Không rò PII & không vi phạm UI v4 ở Lane 1:** `generateMetadata` của `/q/[code]` không dùng `customerName`; `PublicQuoteView.tsx` không có `text-white`, `bg-white`, `rounded-full`, `internalNote`, `@/server/`.
- [ ] **Không lọt `server-only` vào Client Components ở Lane 2:** `CreateQuoteForm.tsx`, `QuoteLivePreviewCard.tsx`, `QuotesManagerClient.tsx` không value-import `@/server/`.
- [ ] **Không sửa ngoài 11 file `OWNS`** (và `report.md`); giữ nguyên 100% các diff sẵn có trong `git status`.
- [ ] **Số dòng trong `report.md` được đo thực tế bằng `wc -l` và `git diff -U0`.**

---

## 7. Prompt bàn giao sang Antigravity App

Chọn chế độ **`Orchestrator` (`Gemini Neon High` planner + `Gemini Helium High` executor)** rồi dán nguyên khối sau:

```text
/swarm Đọc và thực thi SPEC 2B tại specs/2026-12-20-quote-snapshots-ui/spec.md (áp dụng skill run-spec).
Tạo đúng 2 worker độc lập trên Gemini Helium Medium (@public-quote cho Lane 1 với 4 file OWNS và @admin-quotes cho Lane 2 với 7 file OWNS — 0 file dùng chung).
Giữ nguyên 100% mọi diff sẵn có trong git status và KHÔNG sửa bất kỳ file nào của SPEC 1A/1B/2A ngoài danh sách OWNS ở Mục 4.
Workers chỉ chạy eslint cục bộ và file test riêng của làn mình (Lane 1: test-quotes.ts 8/8 + seo:release-check; Lane 2: test-admin-contracts.mjs 19/19), KHÔNG chạy pnpm build hay pnpm typecheck song song; giữ báo cáo [done] ngắn gọn (<= 250 từ) kèm số dòng đo bằng wc -l / git diff -U0.
Pin @verifier chạy trên model KHÁC với workers (Claude Sonnet 5.5 hoặc Gemini Neon Medium), chỉ đọc diff, chạy duy nhất 1 lần chuỗi kiểm tra trong web/ (pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check — kỳ vọng 79/79 tests), kiểm tra /browser 393px/480px/1440px Light + Dark theo Mục 5.2, kiểm tra chống gian lận test theo Mục 6, rồi ghi báo cáo đầy đủ vào specs/2026-12-20-quote-snapshots-ui/report.md. Không commit, không deploy.
```
