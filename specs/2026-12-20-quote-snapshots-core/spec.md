# SPEC 2A: Lõi Phiếu Tính Giá Cố Định (`ProjectQuoteSnapshot`), RBAC/PII Guard & Bộ Xuất PNG/PDF A4

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-20`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Gemini Neon High planner + Gemini Helium High executor)`
> **Mức độ ảnh hưởng UI Public:** `Không (SPEC 2A chỉ xây DB schema, migration 0010, service/actions, PII/robots guard, bộ xuất PNG/PDF tái dùng và unit tests — route /q/[code] và trang /admin/quotes sẽ làm ở SPEC 2B)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

| Thứ tự | Điều kiện của SPEC này | Khớp? |
| :---: | :--- | :---: |
| 1 | Các bước lặp lại giống hệt nhau trên danh sách lớn (`/run-workflow`)? | Không |
| 2 | 1 lỗi khó, race condition cần đào sâu (`/boost`)? | Không |
| 3 | Nhiều module tách biệt hoàn toàn, không phụ thuộc lẫn nhau (`/swarm`)? | Không |
| 4 | Dự án nhiều mốc kéo dài nhiều giờ/ngày (`/teamwork`)? | Không |
| 5 | **Tính năng nhiều bước phụ thuộc tuần tự (Prisma Schema → Migration 0010 → Zod DTO → D1 Service/Actions → Export PNG/PDF → Unit Tests)?** | **Có** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau (`Single Agent`)? | Không |

**Lý do chọn chế độ:** Toàn bộ 13 file của SPEC 2A phụ thuộc tuần tự vào Prisma model `ProjectQuoteSnapshot` (`pnpm prisma:generate`) và hợp đồng `PublicQuoteSnapshot` / `AdminQuoteSnapshot` trong `web/src/features/quotes/schemas.ts`. Chạy **`Orchestrator` (`Gemini Neon High` planner + `Gemini Helium High` executor)** đảm bảo đồng bộ kiểu dữ liệu và tiết kiệm quota tối đa. *(Sau khi SPEC 2A cố định xong, SPEC 2B sẽ tách 2 làn chạy `/swarm`: `@public-quote` cho `/q/[code]` và `@admin-quotes` cho `/admin/quotes`.)*

---

## 2. Mục tiêu & Phạm vi

### 2.1. Mục tiêu (In-Scope)

1. **Lưu trữ Phiếu tính giá đóng băng trên Cloudflare D1 (`ProjectQuoteSnapshot` — Migration `0010`):**
   - Thêm enum `QuoteSnapshotStatus` (`ACTIVE | REVOKED`), model `ProjectQuoteSnapshot`, và quan hệ `quoteSnapshots ProjectQuoteSnapshot[]` trên cả `Project` (`onDelete: Cascade`) và `ProjectSalesPolicy` (`onDelete: SetNull`) trong `web/prisma/schema.prisma`.
   - Tạo migration SQL idempotent `web/prisma/migrations/0010_project_quote_snapshots.sql` dùng `CREATE TABLE IF NOT EXISTS`, `CREATE UNIQUE INDEX IF NOT EXISTS` (`short_code`), `CREATE INDEX IF NOT EXISTS` (`(project_id, created_at)`, `(status, created_at)`, `(unit_code)`), cột JSON dùng `JSONB` nhất quán với `0001_init.sql` và `0009_project_sales_policies.sql` (tương thích `web/scripts/init-local-d1.mjs`).
2. **Bảo vệ PII & Chặn lập chỉ mục ngay từ tầng lõi:**
   - Cập nhật `SENSITIVE_KEY_PATTERN` trong `web/src/server/audit/audit-redaction.ts` (dòng 2) bổ sung `customerName` và `internalNote` để `audit_logs` không bao giờ lưu tên khách hàng hay ghi chú nội bộ dạng văn bản rõ.
   - Cập nhật `web/src/app/robots.ts` bổ sung `"/q"` và `"/q/"` vào `disallow`.
3. **Hợp đồng Zod v4 & Tách tuyệt đối DTO Public vs. Admin (`web/src/features/quotes/schemas.ts`):**
   - Định nghĩa rõ `publicQuoteSnapshotSchema` (`PublicQuoteSnapshot`) và `adminQuoteSnapshotSchema` (`AdminQuoteSnapshot`), kèm hàm thuần `toPublicQuoteSnapshot(adminQuote)` **chỉ pick các trường công khai** — tuyệt đối không bao giờ chứa `internalNote`, `createdById`, `createdByName`.
   - Định nghĩa các input schema: `createQuoteSnapshotInputSchema`, `quoteSnapshotIdInputSchema`, `quoteShortCodeSchema` (`/^[a-z0-9]{8,24}$/`), `listAdminQuoteSnapshotsQuerySchema`.
4. **D1 Service & Server Actions (`web/src/server/quotes/quotes.service.ts` + `web/src/features/quotes/actions.ts`):**
   - **`generateQuoteShortCode()`:** Sinh mã ngắn **12 ký tự** từ bảng chữ số không gây nhầm lẫn (`abcdefghjkmnpqrstuvwxyz23456789`, không gian $31^{12}$) dùng **Web Crypto `crypto.getRandomValues`** (thuần `workerd`, tuyệt đối không import `node:crypto`), có retry tối đa 3 lần nếu trùng `P2002`.
   - **Tính toán lại hoàn toàn phía server trong `createProjectQuoteSnapshot`:**
     - Tự nạp `ProjectSalesPolicy` theo `policyVersionId` (nếu có) hoặc bản `ACTIVE` của dự án; nếu dự án chưa có bản `ACTIVE`, tự fallback sang `buildLegacySalesPolicyFromFinancialLab(...)` từ block `FINANCIAL_LAB` của `project.page.blocks`.
     - Kiểm tra `selectedSchemeCode` tồn tại trong `schemes[]` (nếu không trả `400 QUOTE_SCHEME_NOT_FOUND`).
     - Đồng bộ `floatingInterestRateOverride` / `loanTermYearsOverride` (nếu có) vào `loanConfig`, chạy `evaluatePaymentScheme(...)` từ `@/features/investment/policy-engine`, rồi **đóng băng** `frozenSchemeJson` + `computedSnapshotJson` vào D1.
   - **`getPublicQuoteSnapshotByShortCode(shortCode)`:**
     - Trả về discriminated union rõ ràng:
       - `{ state: "NOT_FOUND" }`
       - `{ state: "REVOKED" }` *(tuyệt đối không trả dữ liệu giá hay tên khách)*
       - `{ state: "EXPIRED" }` *(khi `expiresAt < now`, tuyệt đối không trả dữ liệu giá hay tên khách)*
       - `{ state: "ACTIVE", quote: PublicQuoteSnapshot, latestActivePolicy: ProjectSalesPolicyVersion | null, hasNewerActivePolicy: boolean }` *(trong đó `hasNewerActivePolicy` phát hiện khi bản `ACTIVE` hiện tại của dự án khác `policyVersionId` hoặc `policyVersionCode` lúc lập phiếu)*.
   - **CRUD & Phân quyền RBAC (dùng đúng quyền sẵn có trong `web/src/lib/rbac.ts`):**
     - `listAdminQuoteSnapshots`, `getAdminQuoteSnapshotById`: dùng cho trang `/admin/quotes` (`projects:read`).
     - `createProjectQuoteSnapshotAction`: `requireAdminPermission("projects:write")` (`ADMIN` & `EDITOR`).
     - `revokeProjectQuoteSnapshotAction` (`ACTIVE` → `REVOKED`) và `restoreProjectQuoteSnapshotAction` (`REVOKED` → `ACTIVE`): **`requireAdminPermission("projects:write")`** (cho phép cả `ADMIN` và `EDITOR` thu hồi/mở lại ngay khi gõ nhầm).
     - `deleteRevokedQuoteSnapshotAction`: **`requireAdminPermission("projects:delete_draft")`** (**chỉ `ADMIN`** và chỉ được xóa phiếu đang ở trạng thái `REVOKED`; nếu đang `ACTIVE` trả `409 QUOTE_DELETE_FORBIDDEN`).
     - Mọi thao tác ghi trong `quotes.service.ts` bắt buộc gọi `recordAudit(...)` và chỉ dùng `getPrisma()`.
5. **Bộ xuất Ảnh PNG (`1080×1350`) & PDF A4 Light Mode Phiếu tính giá:**
   - Mở rộng `web/src/lib/share/summary-card.ts` thêm `QuoteSummaryCardPayload` (`kind: "quote"`) và hàm `drawQuoteBody(...)` dùng đúng bảng màu *Gallery Pine & Bronze* (`PALETTE`), font `Newsreader / Hanken Grotesk / IBM Plex Mono`, giữ nguyên 100% tương thích cho `"analysis"` và `"compare"`.
   - Tạo `web/src/features/quotes/quote-export.ts` (thuần TS, không `"use client"`, chỉ `import type` từ `summary-card.ts` để test chạy trực tiếp trên Node):
     - `buildQuoteSummaryCardPayload(quote: PublicQuoteSnapshot): QuoteSummaryCardPayload` — **tự động chuyển bảng tóm tắt sang chế độ gom theo năm (`yearlySummary`) khi `schedule.length > 6`** (VD gói 13 đợt), và in từng đợt khi `schedule.length <= 6` (VD Starlake/TTS), luôn kèm ghi chú tạm tính nếu `isKpbtEstimated === true`.
     - `buildQuoteZaloMessage(quote: PublicQuoteSnapshot, absoluteUrl: string): string` — mẫu lời nhắn Zalo gọn (Dự án · Mã căn · Phương án · Giá thực trả · Vốn tự có · Link `/q/[code]`, tuyệt đối không chứa `internalNote`).
     - `buildQuoteFileName(quote: PublicQuoteSnapshot, ext: "png" | "pdf"): string`.
   - Tạo `web/src/features/quotes/components/QuoteSheetPdf.tsx` (`@react-pdf/renderer`, A4, nền `#FFFFFF`, token `#183930` Pine / `#6B4723` Bronze / `PDF_FONT_FAMILY` giống `InvestmentReport.tsx`):
     - Bảng 1: Thông tin khách hàng (nếu có), dự án, mã căn, loại căn/diện tích, giá niêm yết gồm VAT, giá trước VAT *(ghi rõ chính xác / tạm tính)*, từng dòng chiết khấu, giá thực trả HĐMB, `2% KPBT`, tổng thanh toán.
     - Bảng 2: Lịch thanh toán chi tiết từng đợt (Đợt · Mốc · Khách tự đóng · NH giải ngân · KPBT · Tổng đợt + dòng Tổng cộng cộng trực tiếp từ các dòng `schedule`), đặt `wrap={false}` trên từng dòng bảng để lịch 13+ đợt tự sang trang gọn không cắt đôi chữ.
     - Bảng 3: Gom vốn theo năm + Bài toán vay & Stress-test sau ân hạn (nếu là gói vay) + `Chi phí thực quy đổi hôm nay` (`PV_cost`).
     - Footer cố định (`fixed`): `advisorNote` (nếu có) + miễn trừ trách nhiệm tạm tính + số trang.
   - Tạo `web/src/features/quotes/components/QuoteExportActions.tsx` (`"use client"`): thanh nút tái dùng chung cho cả `/q/[code]` lẫn preview trong `/admin/quotes` gồm `SummaryImageButton` (PNG), nút tải PDF (lazy `import("./QuoteSheetPdf")` qua `downloadReactPdfDocument`), và `ScenarioShareBar` (copy link + tin nhắn Zalo). Tuân thủ 100% UI Editorial v4 (token `--tlc-*`, cấm `text-white`, `bg-white`, `rounded-full`).
6. **Bộ Unit Test kiểm chứng (`web/scripts/test-quotes.ts`):** Đầy đủ 6 bộ kiểm thử theo Mục 5.2, nối vào `web/package.json` dòng 14 `"test"`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- **KHÔNG tạo route `/q/[code]/page.tsx`, trang `/admin/quotes/page.tsx`, hay sửa `AdminShell.tsx` / `verify-seo-release.mjs`** — toàn bộ giao diện trang đích sẽ làm trong **SPEC 2B** (`/swarm`).
- **KHÔNG sửa** các file lõi SPEC 1A/1B (`policy-schema.ts`, `policy-engine.ts`, `sales-policy.service.ts`, `sales-policy.actions.ts`, `FinancialLabBlock.tsx`, `FinancialLabResultsPanel.tsx`, `ProjectSalesPoliciesPanel.tsx`, `rbac.ts`, `download-pdf.ts`, `summary-image-button.tsx`, `scenario-share-bar.tsx`).
- **KHÔNG cài thêm package npm mới** (`web/pnpm-lock.yaml` giữ nguyên).
- **KHÔNG sửa/xóa test cũ** trong `test-admin-contracts.mjs`, `test-domain-services.ts`, `test-sales-policy-engine.ts`.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Tuyệt đối không dùng `node:fs` hoặc `node:crypto` trong `web/src/`; sinh mã ngắn bằng Web Crypto `crypto.getRandomValues`; truy cập DB chỉ qua `getPrisma()` tại `web/src/server/db/prisma.ts`.
- [x] **D1 & Prisma 7:** Migration `0010_project_quote_snapshots.sql` idempotent (`IF NOT EXISTS`), cột JSON là `JSONB`, chạy `pnpm prisma:validate && pnpm prisma:generate`.
- [x] **Bảo mật, RBAC & PII (`AGENTS.md` §3):**
  - `create` / `revoke` / `restore` kiểm `requireAdminPermission("projects:write")`; `delete` kiểm `requireAdminPermission("projects:delete_draft")`.
  - Mọi mutation ghi `recordAudit(...)`; `audit-redaction.ts` che đệ quy `customerName` và `internalNote`.
  - `PublicQuoteSnapshot` tách riêng khỏi `AdminQuoteSnapshot` — không bao giờ lộ `internalNote`, `createdById`, `createdByName`; phiếu `REVOKED` hoặc `EXPIRED` không trả bất kỳ số liệu tài chính nào.
  - `robots.ts` chặn `/q` và `/q/`.
- [x] **PDF & UI Editorial v4:**
  - `QuoteSheetPdf.tsx` chỉ được load qua dynamic `import()` trong `QuoteExportActions.tsx` + `downloadReactPdfDocument` (dùng font tĩnh `PlusJakartaSans`, nền `#FFFFFF`).
  - `QuoteExportActions.tsx` chỉ dùng token `--tlc-*`, `rounded-[4px]`, tuyệt đối không dùng `text-white`, `bg-white`, `rounded-full` và không value-import `@/server/`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Lưu ý Preflight (`git status`):** Working tree đang có sẵn nhiều file chưa commit từ SPEC 1A, SPEC 1B và các bản vá UI trước đó. **Tuyệt đối giữ nguyên toàn bộ các diff đó, không revert hay sửa ngoài `OWNS`.**

### Single Sequential Flow — `Orchestrator` (`Neon High` planner + `Helium High` executor)
- **OWNS (chỉ được tạo mới / chỉnh sửa đúng 13 file này):**
  1. `web/prisma/schema.prisma` *(chỉnh sửa: thêm enum `QuoteSnapshotStatus`, model `ProjectQuoteSnapshot`, quan hệ `quoteSnapshots` trên `Project` và `ProjectSalesPolicy`)*
  2. `web/prisma/migrations/0010_project_quote_snapshots.sql` *(tạo mới: DDL idempotent khớp `init-local-d1.mjs`)*
  3. `web/src/server/audit/audit-redaction.ts` *(chỉnh sửa: bổ sung `customerName|internalNote` vào `SENSITIVE_KEY_PATTERN` tại `L2`)*
  4. `web/src/app/robots.ts` *(chỉnh sửa: thêm `"/q", "/q/"` vào `disallow`)*
  5. `web/src/features/quotes/schemas.ts` *(tạo mới: Zod v4 schemas, types & pure serializer `toPublicQuoteSnapshot`)*
  6. `web/src/server/quotes/quotes.service.ts` *(tạo mới: `server-only`, `generateQuoteShortCode` Web Crypto, server-side recompute via `evaluatePaymentScheme`, CRUD + `recordAudit`)*
  7. `web/src/features/quotes/actions.ts` *(tạo mới: `"use server"` actions với Zod validation + RBAC `projects:write` / `projects:delete_draft` + `revalidatePath`)*
  8. `web/src/lib/share/summary-card.ts` *(chỉnh sửa: thêm `QuoteSummaryCardPayload` (`kind: "quote"`) và `drawQuoteBody`, giữ nguyên 100% `"analysis"` & `"compare"`)*
  9. `web/src/features/quotes/quote-export.ts` *(tạo mới: pure builders `buildQuoteSummaryCardPayload`, `buildQuoteZaloMessage`, `buildQuoteFileName`)*
  10. `web/src/features/quotes/components/QuoteSheetPdf.tsx` *(tạo mới: PDF A4 Light Mode `@react-pdf/renderer` Phiếu tính giá)*
  11. `web/src/features/quotes/components/QuoteExportActions.tsx` *(tạo mới: `"use client"` thanh nút PNG + PDF + Copy link/Zalo)*
  12. `web/scripts/test-quotes.ts` *(tạo mới: đầy đủ 6 bộ test theo Mục 5.2)*
  13. `web/package.json` *(chỉnh sửa tối thiểu chỉ dòng 14 `"test"`: nối thêm `&& tsx --test scripts/test-quotes.ts` vào cuối lệnh test hiện có)*
- **MUST NOT TOUCH:**
  - Mọi file ngoài danh sách 13 file `OWNS` (trừ ghi `specs/2026-12-20-quote-snapshots-core/report.md`).
  - Toàn bộ file của SPEC 1A/1B, `AdminShell.tsx`, `verify-seo-release.mjs`, `rbac.ts`, `download-pdf.ts`, `summary-image-button.tsx`, `scenario-share-bar.tsx`, `pnpm-lock.yaml`, và 3 file test cũ (`test-admin-contracts.mjs`, `test-domain-services.ts`, `test-sales-policy-engine.ts`).
- **DONE MEANS:**
  - Mọi lệnh kiểm tra ở Mục 5.1 xanh `Exit code 0`.
  - Toàn bộ 6 bộ test trong `web/scripts/test-quotes.ts` pass cùng 70 test sẵn có.
  - Đo chính xác số dòng thực tế bằng `wc -l` (file mới) và `git diff -U0` (file sửa) trước khi ghi `specs/2026-12-20-quote-snapshots-core/report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

### 5.1. Chuỗi lệnh kiểm tra bắt buộc (chạy tại `cwd: web/`)
```bash
cd web && pnpm prisma:validate && pnpm prisma:generate && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

Kiểm tra phạm vi & chống gian lận (dùng `grep -rn`, `wc -l`, `git diff -U0` — **không dùng `rg`**):
```bash
git status --short
git diff --stat web/package.json web/prisma/schema.prisma web/src/server/audit/audit-redaction.ts web/src/app/robots.ts web/src/lib/share/summary-card.ts
```

### 5.2. 6 bộ test case bắt buộc trong `web/scripts/test-quotes.ts`
1. **Fixture 1 — Short-code & Web Crypto (`workerd` safe):**
   - Kiểm tra `generateQuoteShortCode()` trả về chuỗi dài đúng `12` ký tự, chỉ thuộc bảng ký tự an toàn (`^[a-hjkmnp-z2-9]{12}$`), sinh 50 mã không trùng nhau; kiểm tra tĩnh `quotes.service.ts` dùng `crypto.getRandomValues` và **không** chứa `node:crypto` hay `node:fs`.
2. **Fixture 2 — Tách biệt DTO Public vs. Admin (`toPublicQuoteSnapshot`):**
   - Tạo 1 `AdminQuoteSnapshot` đầy đủ có `customerName: "Nguyễn Văn A"`, `internalNote: "Giá nét nội bộ - khách VIP"`, `createdById: "admin-1"`, `createdByName: "Thế Nam"`.
   - Assert kết quả `toPublicQuoteSnapshot(...)` (và parse qua `publicQuoteSnapshotSchema`) giữ `customerName`, `advisorNote`, `unitCode`, `computedSnapshot`, nhưng **tuyệt đối không có key** `internalNote`, `createdById`, `createdByName`.
3. **Fixture 3 — Redaction PII trong `audit-redaction.ts`:**
   - Gọi `redactAuditPayload({ customerName: "Nguyễn Văn A", internalNote: "Ghi chú mật", nested: { customerName: "Trần B", unitCode: "K8C-1105" } })`.
   - Assert `customerName` và `internalNote` ở cả cấp gốc lẫn lồng nhau đều bị che thành `"[REDACTED]"`, còn `unitCode` giữ nguyên `"K8C-1105"`.
4. **Fixture 4 — `buildQuoteSummaryCardPayload` & `buildQuoteZaloMessage`:**
   - Trường hợp A (Starlake 7 đợt + đặt cọc = 8 dòng `> 6` hoặc gói Tiến độ 13 đợt `> 6`): assert `payload.kind === "quote"`, bảng tóm tắt tự chuyển sang chế độ gom theo năm (`scheduleMode === "yearly"`) và không vượt quá 6 dòng.
   - Trường hợp B (TTS 95% có 4 đợt `<= 6`): assert `scheduleMode === "installments"` và giữ từng đợt.
   - Assert `buildQuoteZaloMessage` chứa tên dự án, mã căn, đường link `/q/[code]`, và không rò `internalNote`; `buildQuoteFileName` tạo tên file sạch dấu tiếng Việt có đuôi `.png` / `.pdf`.
5. **Fixture 5 — Static Contracts cho RBAC, Audit, Robots & Migration `0010`:**
   - Assert `web/src/features/quotes/actions.ts` có `requireAdminPermission("projects:write")` (cho create/revoke/restore) và `requireAdminPermission("projects:delete_draft")` (cho delete revoked).
   - Assert `web/src/server/quotes/quotes.service.ts` dùng `getPrisma()`, `recordAudit(`, kiểm tra `REVOKED`/`EXPIRED` trước khi trả dữ liệu, và không chứa `new PrismaClient(`.
   - Assert `web/src/app/robots.ts` chứa `"/q"` và `"/q/"`.
   - Assert `web/prisma/migrations/0010_project_quote_snapshots.sql` chứa `CREATE TABLE IF NOT EXISTS "project_quote_snapshots"` và các `CREATE [UNIQUE] INDEX IF NOT EXISTS`.
6. **Fixture 6 — UI Editorial v4, Lazy PDF & `server-only` boundary:**
   - Assert `QuoteExportActions.tsx` có `"use client"`, dùng `downloadReactPdfDocument`, lazy `import("./QuoteSheetPdf")` (hoặc `@/features/quotes/components/QuoteSheetPdf`), dùng `SummaryImageButton` & `ScenarioShareBar`, **không** chứa `text-white`, `bg-white`, `rounded-full` và **không** value-import `@/server/`.
   - Assert `QuoteSheetPdf.tsx` dùng `PDF_FONT_FAMILY`, `backgroundColor: "#FFFFFF"`, `wrap={false}`, và `fixed`.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

- [ ] **Không xóa hoặc làm yếu assertion:** Toàn bộ `18` (`test-admin-contracts.mjs`) + `43` (`test-domain-services.ts`) + `9` (`test-sales-policy-engine.ts`) test cũ giữ nguyên pass cùng `6/6` test mới trong `test-quotes.ts` (tổng **`76/76`**).
- [ ] **Không skip/tắt test:** Không có `.skip(`, `.todo(`, `if (false)`.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không có `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any` trong mọi file mới/sửa.
- [ ] **Không sửa ngoài 13 file `OWNS`** và giữ nguyên 100% các diff sẵn có trong `git status`.
- [ ] **Số dòng trong `report.md` được đo thực tế bằng `wc -l` và `git diff -U0`** (không ước lượng bằng trí nhớ).

---

## 7. Prompt bàn giao sang Antigravity App

Chọn chế độ **`Orchestrator` (`Gemini Neon High` planner + `Gemini Helium High` executor)** rồi dán nguyên khối sau:

```text
/run-spec specs/2026-12-20-quote-snapshots-core/spec.md
Thực thi đúng chế độ Orchestrator ở Mục 1. Giữ nguyên 100% các diff đang có sẵn trong git status (chỉ tạo/sửa đúng 13 file trong OWNS, không tạo route /q/[code] hay trang /admin/quotes vì để sang SPEC 2B).
Tạo ProjectQuoteSnapshot + migration 0010 idempotent (JSONB + IF NOT EXISTS), cập nhật audit-redaction.ts (thêm customerName|internalNote) và robots.ts (chặn /q, /q/), xây dựng quotes/schemas.ts (tách PublicQuoteSnapshot vs AdminQuoteSnapshot), quotes.service.ts (Web Crypto shortCode 12 ký tự, recompute qua evaluatePaymentScheme, không trả dữ liệu khi REVOKED/EXPIRED, recordAudit), quotes/actions.ts (projects:write cho create/revoke/restore và projects:delete_draft cho delete revoked), mở rộng summary-card.ts (kind: "quote"), xây dựng quote-export.ts, QuoteSheetPdf.tsx (A4 #FFFFFF, wrap={false} từng hàng), QuoteExportActions.tsx (UI Editorial v4, lazy PDF), và đầy đủ 6 bộ test trong web/scripts/test-quotes.ts.
Trước khi ghi specs/2026-12-20-quote-snapshots-core/report.md, bắt buộc chạy wc -l cho các file mới và git diff -U0 cho các file sửa. Chạy đủ chuỗi kiểm tra trong web/ (prisma:validate, prisma:generate, typecheck, lint, test, build, seo:release-check). Không commit, không deploy.
```
