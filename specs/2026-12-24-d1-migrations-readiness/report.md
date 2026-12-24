# EXECUTION REPORT: Chặng 1 — Chuẩn hóa Migration D1, Idempotent Local Init & Script `cf d1 migrations`

> **SPEC nguồn:** `specs/2026-12-24-d1-migrations-readiness/spec.md`
> **Ngày hoàn tất:** `2026-12-24 11:02`
> **Chế độ đã chạy:** `Orchestrator`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Gemini Neon planning + execution)`
> - Verifier (`@verifier`): `N/A (chờ Gemini Web audit)`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`, kèm số dòng tính từ 1 xác minh từ `git diff -U0` và đếm dòng thực tế)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/prisma/migrations/0001_init.sql` | Single Execution Track | `L33`, `L48`, `L69`, `L116` *(tổng 253 dòng)* | Đổi `DEFAULT []` → `DEFAULT '[]'` tại `projects.features`, `project_pages.blocks`, `articles.sources`; thêm `DEFAULT ''` cho `leads.phone`. | `Có` |
| `web/scripts/init-local-d1.mjs` | Single Execution Track | `L5-L170` *(tổng 170 dòng)* | Thêm parser `--db <path>` / `--db=<path>`, tạo/đồng bộ bảng `d1_migrations`, helper động `hasTable`/`hasColumn`, legacy guard đầy đủ `0001`–`0010` (`shouldSkipLegacyMigration`), đóng DB trong `finally`, in 7 chỉ số (`migrationsApplied`, `projects`, `articles`, `adminUsers`, `poiLandmarks`, `salesPolicies`, `quoteSnapshots`). | `Có` |
| `web/scripts/test-d1-readiness.mjs` | Single Execution Track | `L1-L234` *(file mới, 234 dòng)* | Tạo 5 test case thật trên `node:sqlite` và tiến trình thật `scripts/init-local-d1.mjs --db <tmp>`: kiểm tra không có `DEFAULT []`/`{}`, áp dụng tuần tự toàn bộ migration & đủ 14 bảng + cột mới, kiểm tra default JSON/`leads.phone` sau `INSERT` tối thiểu, kiểm tra idempotent 2 lần chạy liên tiếp + `d1_migrations`, kiểm tra 4 script `cf d1 migrations` trong `web/package.json`. | `Có` |
| `web/package.json` | Single Execution Track | `L14`, `L25-L29` *(tổng 81 dòng)* | Nối `&& node --test scripts/test-d1-readiness.mjs` vào `"test"`; thêm 4 script `d1:migrate:local`, `d1:migrate:remote`, `d1:migrations:list:local`, `d1:migrations:list:remote` trỏ `hanoi-estate-db` và `--dir prisma/migrations`. Không chạm `dependencies`/`devDependencies`. | `Có` |
| `web/README.md` | Single Execution Track | `L36-L42` *(tổng 69 dòng)* | Thêm mục `## Vận hành D1 Migrations & Dữ liệu thật` (lệnh local/remote, lưu ý đổi `DEFAULT []` → `DEFAULT '[]'` sau `d1:diff-init`, và các bước tắt mock/kiểm tra `/api/health`/bootstrap `ADMIN`). | `Có` |

- **File ngoài `OWNS` bị chạm:** `Không có` *(kiểm tra `git status --short`: chỉ gồm 5 file `OWNS` trên cùng `specs/2026-12-24-d1-migrations-readiness/report.md`; hai thư mục `specs/2026-12-24-d1-error-diagnostics-and-health/` và `specs/2026-12-24-d1-migrations-readiness/` vốn ở trạng thái `??` trước khi chạy).*

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tại `cwd: web/`, trừ `git grep` chạy tại gốc repo `BDS`)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `git grep -nE "DEFAULT[[:space:]]+(\[\]|\{\})" web/prisma/migrations/` | `PASS` | `EXIT:1`, `OUTPUT:` *(0 dòng khớp — đạt yêu cầu 0 lỗi cú pháp `DEFAULT []` / `DEFAULT {}`)* |
| `node --test scripts/test-d1-readiness.mjs` | `PASS` | `EXIT:0` — `tests 5`, `pass 5`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`, `duration_ms 728.9923` |
| `pnpm prisma:validate` | `PASS` | `EXIT(prisma:validate):0` — `The schema at prisma\schema.prisma is valid 🚀` |
| `pnpm typecheck` | `PASS` | `EXIT(typecheck):0` — Prisma Client `7.10.1` generated in `183ms`, `.cloudflare\types\index.d.ts` updated, `tsc --noEmit` 0 errors |
| `pnpm lint` | `PASS` | `EXIT(lint):0` — `eslint` 0 errors, 0 warnings |
| `pnpm test` | `PASS` | `EXIT(test):0` — 8 suites, tổng `108/108` tests passed (`22 + 44 + 10 + 8 + 5 + 6 + 8 + 5`), `0 fail`, `0 skipped`, `0 todo` |
| `pnpm build` | `PASS` | `EXIT(build):0` — Vite RSC/SSR/client builds complete (`✓ built in 4.75s`, `6.23s`, `10.27s`, `10.61s`, `5.39s`) |
| `pnpm seo:release-check` | `PASS` | `EXIT(seo:release-check):0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |

### Chi tiết từng suite trong `pnpm test` (từ `task-32.log`)
1. `scripts/test-admin-contracts.mjs`: `22/22 pass`, `0 fail`, `0 skipped`, `141.4948ms`
2. `scripts/test-domain-services.ts`: `44/44 pass`, `0 fail`, `0 skipped`, `2478.937ms`
3. `scripts/test-sales-policy-engine.ts`: `10/10 pass`, `0 fail`, `0 skipped`, `1689.5638ms`
4. `scripts/test-quotes.ts`: `8/8 pass`, `0 fail`, `0 skipped`, `1541.9098ms`
5. `scripts/test-layout-contracts.mjs`: `5/5 pass`, `0 fail`, `0 skipped`, `120.4252ms`
6. `scripts/test-export-contracts.mjs`: `6/6 pass`, `0 fail`, `0 skipped`, `104.3026ms`
7. `scripts/test-media-pipeline.ts`: `8/8 pass`, `0 fail`, `0 skipped`, `187.1461ms`
8. `scripts/test-d1-readiness.mjs`: `5/5 pass`, `0 fail`, `0 skipped`, `740.4357ms`

### Chi tiết 5 test case `node --test scripts/test-d1-readiness.mjs`
- `✔ migrations contain no unquoted DEFAULT [] or DEFAULT {} syntax (3.8705ms)`
- `✔ all migrations apply cleanly on SQLite and create required tables and columns (52.7564ms)`
- `✔ minimal inserts produce valid JSON array defaults and empty string leads.phone (10.8918ms)`
- `✔ init-local-d1.mjs is idempotent across consecutive runs and records d1_migrations (564.5592ms)`
- `✔ package.json defines cf d1 migration scripts pointing to hanoi-estate-db and prisma/migrations (1.1806ms)`

---

## 3. Kiểm tra UI `/browser` (nếu SPEC có thay đổi UI Public)

`N/A` — SPEC này không chỉnh sửa UI Public (`Mức độ ảnh hưởng UI Public: Không`).

---

## 4. Kết quả kiểm định chống gian lận test (Self-Audit đối chiếu `git diff`)

- [x] Không xóa hay làm yếu assertion/test case cũ (không sửa bất kỳ file test cũ nào trong `web/scripts/`).
- [x] Không thêm `.skip` / `.todo` / tắt check (`0 skipped`, `0 todo` trên cả 8 suite).
- [x] Không mock giả logic nghiệp vụ lõi để ép xanh test (`test-d1-readiness.mjs` dùng `node:sqlite` thật trên `:memory:` và chạy tiến trình thật `scripts/init-local-d1.mjs --db <tmp>` 2 lần liên tiếp).
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` trái quy chuẩn.
- [x] Không sửa ngoài `OWNS` (đã xác nhận bằng `git status --short`).
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `git diff -U0` và đếm dòng thực tế.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:**
  - Sai lệch số dòng tham chiếu nhỏ trong tài liệu SPEC: `leads.phone` nằm ở `web/prisma/migrations/0001_init.sql:116` thay vì `115` như mô tả trong SPEC (đã sửa đúng dòng `"phone" TEXT NOT NULL,` tại `L116`).
  - Môi trường chạy thực tế là Windows PowerShell 5.1 (`node v26.15.0`) thay vì WSL Ubuntu; không ảnh hưởng tới hành vi script hay kết quả kiểm thử.
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  - `web/scripts/init-local-d1.mjs:L81-L103` (`shouldSkipLegacyMigration`): kiểm tra logic đánh dấu `d1_migrations` đối với các DB local cũ chưa có bảng `d1_migrations` (đặc biệt file `0002_seed_initial_articles.sql` dùng `INSERT OR IGNORE` nên chạy trực tiếp an toàn nếu chưa ghi trong `d1_migrations`).
  - `web/prisma/migrations/0001_init.sql:L33,L48,L69,L116`: xác nhận cả 4 thay đổi khớp `web/prisma/schema.prisma` và không ảnh hưởng checksum migration production nếu `0001_init.sql` đã từng chạy trên remote `hanoi-estate-db`.
  - `web/scripts/test-d1-readiness.mjs:L164-L199`: xác nhận dọn dẹp file tạm SQLite (`-wal`/`-shm`, `.sqlite`, `tmpDir`) an toàn trên cả Windows và Linux/WSL.
