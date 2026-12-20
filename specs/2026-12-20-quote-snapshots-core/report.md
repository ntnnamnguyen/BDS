# EXECUTION REPORT: Lõi Phiếu Tính Giá Cố Định (`ProjectQuoteSnapshot`), RBAC/PII Guard & Bộ Xuất PNG/PDF A4

> **SPEC nguồn:** `specs/2026-12-20-quote-snapshots-core/spec.md`
> **Ngày hoàn tất:** `2026-12-20`
> **Chế độ đã chạy:** `Orchestrator`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Gemini Neon High planner + Gemini Helium High executor)`
> - Verifier (`@verifier`): `N/A (chế độ Orchestrator — chờ Gemini Web audit)`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS` & số dòng `wc -l` / `git diff -U0`)

### File tạo mới (đo bằng `wc -l`)

| File (`repo-relative`) | Lane sở hữu | Dòng (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/prisma/migrations/0010_project_quote_snapshots.sql` | Orchestrator | `L1-L52` (`52` dòng) | DDL idempotent `CREATE TABLE IF NOT EXISTS "project_quote_snapshots"` (`JSONB`, FK cascade/set null), 4 `CREATE [UNIQUE] INDEX IF NOT EXISTS`. | `Có` |
| `web/src/features/quotes/schemas.ts` | Orchestrator | `L1-L305` (`305` dòng) | `generateQuoteShortCode` (Web Crypto rejection sampling, 12 ký tự), Zod v4 schemas, `publicQuoteSnapshotSchema` / `adminQuoteSnapshotSchema`, `toPublicQuoteSnapshot`. | `Có` |
| `web/src/server/quotes/quotes.service.ts` | Orchestrator | `L1-L544` (`544` dòng) | `server-only`, `crypto.getRandomValues`, server-side recompute qua `evaluatePaymentScheme` (fallback legacy), discriminated union `NOT_FOUND`/`REVOKED`/`EXPIRED`/`ACTIVE`, CRUD + `recordAudit`, chỉ dùng `getPrisma()`. | `Có` |
| `web/src/features/quotes/actions.ts` | Orchestrator | `L1-L148` (`148` dòng) | `"use server"` actions: `create`/`revoke`/`restore` kiểm `projects:write`, `deleteRevoked` kiểm `projects:delete_draft`, Zod validate + `updateTag`/`revalidatePath`. | `Có` |
| `web/src/features/quotes/quote-export.ts` | Orchestrator | `L1-L126` (`126` dòng) | Pure builders: `buildQuoteSummaryCardPayload` (tự chuyển `yearly` khi `schedule.length > 6`), `buildQuoteZaloMessage` (không rò `internalNote`), `buildQuoteFileName`. | `Có` |
| `web/src/features/quotes/components/QuoteSheetPdf.tsx` | Orchestrator | `L1-L484` (`484` dòng) | PDF A4 Light Mode `#FFFFFF`, `PDF_FONT_FAMILY`, `wrap={false}` từng hàng bảng, footer `fixed` kèm số trang, 4 mục (bóc tách giá, lịch từng đợt + tổng cộng, gom năm + PV_cost, vay & stress-test). | `Có` |
| `web/src/features/quotes/components/QuoteExportActions.tsx` | Orchestrator | `L1-L95` (`95` dòng) | `"use client"`, `SummaryImageButton` (PNG), lazy `import("./QuoteSheetPdf")` qua `downloadReactPdfDocument`, `ScenarioShareBar`; không có `text-white`/`bg-white`/`rounded-full`/`@/server/`. | `Có` |
| `web/scripts/test-quotes.ts` | Orchestrator | `L1-L298` (`298` dòng) | Đầy đủ 6 bộ test theo SPEC §5.2. | `Có` |

### File chỉnh sửa (đo bằng `git diff -U0`)

| File (`repo-relative`) | Lane sở hữu | Hunk `git diff -U0` (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/prisma/schema.prisma` | Orchestrator | `@@ -58,0 +59,2 @@`, `@@ -76,0 +79,78 @@` *(gồm cả diff SPEC 1A chưa commit)* | Thêm quan hệ `quoteSnapshots` trên `Project` & `ProjectSalesPolicy`, model `ProjectQuoteSnapshot`, enum `QuoteSnapshotStatus`. | `Có` |
| `web/src/server/audit/audit-redaction.ts` | Orchestrator | `@@ -2 +2 @@` | Bổ sung `customerName|internalNote` vào `SENSITIVE_KEY_PATTERN`. | `Có` |
| `web/src/app/robots.ts` | Orchestrator | `@@ -10 +10 @@` | Bổ sung `"/q", "/q/"` vào `disallow`. | `Có` |
| `web/src/lib/share/summary-card.ts` | Orchestrator | `@@ -41,0 +42,32 @@`, `@@ -44 +76,2 @@`, `@@ -604,0 +638,173 @@`, `@@ -642,0 +849,2 @@` *(+210/-1 dòng)* | Thêm `QuoteSummaryCardScheduleRow`, `QuoteSummaryCardPayload` (`kind: "quote"`), `drawQuoteBody`, giữ nguyên 100% `"analysis"` và `"compare"`. | `Có` |
| `web/package.json` | Orchestrator | `@@ -14 +14 @@` | Nối `&& tsx --test scripts/test-quotes.ts` vào cuối script `"test"`. | `Có` |

- **File ngoài `OWNS` bị chạm:** `Không có` (giữ nguyên 100% mọi diff sẵn có trong `git status`; không tạo `/q/[code]` hay `/admin/quotes`).

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

Chạy tuần tự tại `cwd: web/`:
```bash
cd web && pnpm prisma:validate && pnpm prisma:generate && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm prisma:validate` | `PASS` | `Exit code 0` — `The schema at prisma/schema.prisma is valid` |
| `pnpm prisma:generate` | `PASS` | `Exit code 0` — `Generated Prisma Client (7.10.1) to ./src/generated/prisma in 123ms` |
| `pnpm typecheck` | `PASS` | `Exit code 0` — Prisma `7.10.1` + `cf workers types` + `tsc --noEmit` 0 errors |
| `pnpm lint` | `PASS` | `Exit code 0` — `eslint` 0 errors, 0 warnings |
| `pnpm test` | `PASS` | `Exit code 0` — **76/76 pass** (`18/18` + `43/43` + `9/9` + `6/6`), `0 fail`, `0 cancelled`, `0 skipped`, `0 todo` |
| `pnpm build` | `PASS` | `Exit code 0` — `vite build` (`✓ built in 2.84s / 3.55s / 3.05s / 3.84s / 2.52s`), `Build complete.` |
| `pnpm seo:release-check` | `PASS` | `Exit code 0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |

Chi tiết 6/6 test trong `scripts/test-quotes.ts`:
- `✔ Fixture 1: generateQuoteShortCode returns 12 unambiguous chars and service uses Web Crypto only (1.829541ms)`
- `✔ Fixture 2: toPublicQuoteSnapshot strips internalNote, createdById, and createdByName (5.996443ms)`
- `✔ Fixture 3: redactAuditPayload masks customerName and internalNote recursively (0.218881ms)`
- `✔ Fixture 4: buildQuoteSummaryCardPayload switches yearly vs installments and Zalo message leaks no internalNote (2.360777ms)`
- `✔ Fixture 5: RBAC, recordAudit, REVOKED/EXPIRED guard, robots.ts, and migration 0010 contracts hold (0.193038ms)`
- `✔ Fixture 6: QuoteExportActions and QuoteSheetPdf satisfy Editorial v4, lazy PDF, and server-only rules (0.153052ms)`

---

## 3. Kiểm tra UI `/browser`

- `N/A` — SPEC 2A chưa tạo route `/q/[code]` hay `/admin/quotes` (để sang SPEC 2B).

---

## 4. Kết quả kiểm định chống gian lận test

- [x] Không xóa hay làm yếu assertion/test case cũ (`18/18` + `43/43` + `9/9` giữ nguyên pass + `6/6` mới = **`76/76`**).
- [x] Không thêm `.skip(` / `.todo(` / `if (false)`.
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` (`grep -rnE` qua 10 file TS/TSX mới/sửa: `CLEAN: 0 anti-gaming matches`).
- [x] Không sửa ngoài 13 file `OWNS` (và `report.md`); giữ nguyên 100% các diff sẵn có trong `git status`.
- [x] Số dòng được đo thực tế bằng `wc -l` (8 file mới) và `git diff -U0` (5 file sửa).

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`.
- **Điểm cần Gemini Web (Neon) review kỹ trước SPEC 2B:**
  - `drawQuoteBody` trong `web/src/lib/share/summary-card.ts` (đặc biệt bố cục cột bảng lịch thanh toán 5 cột khi render thật trên Canvas `1080×1350` ở SPEC 2B `/browser`).
  - `createProjectQuoteSnapshot` trong `web/src/server/quotes/quotes.service.ts` khi dự án chưa có CSBH `ACTIVE` và fallback sang `FINANCIAL_LAB` legacy block.
  - Xác nhận áp dụng migration `0010_project_quote_snapshots.sql` cùng `0009` khi khởi tạo D1 remote/local.

---

## 6. Post-Audit Patch (Gemini Hands)

- `web/src/lib/share/summary-card.ts` (`886` dòng): cân lại bề rộng 5 cột trong `drawQuoteBody` (`248 / 185 / 185 / 145`, cột `TỔNG ĐỢT` còn `171px` với `colTotalMaxW = 155px`) tránh đè chữ với cột `KPBT`, và co gọn font/padding dọc khi `rowH < 48`.
- `web/src/features/quotes/components/QuoteSheetPdf.tsx` (`484` dòng): bỏ tên nội bộ `"Gallery Pine & Bronze"` trên header PDF (đổi thành `"Phiếu tính giá cố định · Thẩm định dòng tiền"`) và thay 2 chuỗi cứng `"2% KPBT"` thành `${pricing.kpbtPercent}% KPBT`.
- `web/src/server/quotes/quotes.service.ts` (`544` dòng): chuẩn hóa chuỗi rỗng `""` sang `null` (`|| null`) cho `customerName`, `unitType`, `advisorNote`, `internalNote` trước khi lưu D1.
- Xác minh lại sau vá (`cwd: web/`): `tsc --noEmit` (0 lỗi), `eslint` 3 file sửa (0 lỗi), `pnpm test` (**`76/76`** pass: `18/18` + `43/43` + `9/9` + `6/6`), `pnpm seo:release-check` (`SEO_RELEASE_CHECK_OK`). SPEC 2A đã chuyển sang `DONE`.
