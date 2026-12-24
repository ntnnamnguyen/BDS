# SPEC: Chặng 1 — Chuẩn hóa Migration D1, Idempotent Local Init & Script `cf d1 migrations`

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-24`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Không`
> **Quan hệ chuỗi SPEC:** Chặng 1 / 2 của đợt chuẩn bị hạ tầng trước giai đoạn nhập liệu chính thức *(chạy trước `specs/2026-12-24-d1-error-diagnostics-and-health/spec.md`)*.

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống (chỉ dùng `/swarm` khi công việc tách được thành các làn độc lập — tránh chạy `/swarm` cho tác vụ tuần tự hoặc sửa chồng file):

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (DB → Script → Test → Docs)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | **Single Agent** | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Khối việc chỉ gồm 5 file gắn chặt nhau theo chuỗi phụ thuộc tuần tự (`0001_init.sql` → `init-local-d1.mjs` → `test-d1-readiness.mjs` → `package.json` → `README.md`). Dùng **Orchestrator (Neon + Helium)** kiểm soát chặt, không phát sinh chi phí điều phối `/swarm` và chốt gọn 1 commit hạ tầng DB sạch trước khi sang Chặng 2.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)
- **Vấn đề thực tế đã xác minh trên repo:**
  1. `web/prisma/migrations/0001_init.sql` dùng `DEFAULT []` (thiếu dấu nháy đơn) tại 3 cột JSON (`projects.features` dòng 33, `project_pages.blocks` dòng 48, `articles.sources` dòng 69). Thử nghiệm thực tế trên `node:sqlite` cho thấy SQLite lưu `DEFAULT []` thành **chuỗi rỗng `''`** (JSON hỏng) thay vì `'[]'`. Ngoài ra `leads.phone` (dòng 115) thiếu `DEFAULT ''` so với `@default("")` trong `web/prisma/schema.prisma`.
  2. `web/scripts/init-local-d1.mjs` hiện chỉ có guard bỏ qua cho `0001`, `0003`, `0004`, `0005` — **thiếu guard cho `0006` (`projects.tags`) và `0008` (`projects.handover_time`)**, và không tạo/ghi bảng `d1_migrations` chuẩn Cloudflare D1. Chạy `pnpm d1:init:local` lần thứ 2 sẽ crash `duplicate column name: tags`.
  3. `web/package.json` chưa có script `cf d1 migrations` trỏ đúng `--dir prisma/migrations` (vì mặc định `cf d1 migrations` tìm ở `./migrations`) để áp dụng/kiểm tra migration đồng bộ giữa local và remote D1 `hanoi-estate-db`.
- **Mục tiêu đạt được:**
  1. Sửa dứt điểm lỗi cú pháp `DEFAULT []` và thiếu `DEFAULT ''` trong `0001_init.sql`.
  2. Biến `web/scripts/init-local-d1.mjs` thành công cụ khởi tạo/nâng cấp D1 local idempotent 100% (chạy N lần không lỗi, đồng bộ bảng `d1_migrations`, hỗ trợ cờ `--db <path>` để test tự động).
  3. Chuẩn hóa bộ script `cf d1 migrations` trong `web/package.json` và bổ sung bộ kiểm thử tự động `web/scripts/test-d1-readiness.mjs` vào `pnpm test`.
  4. Cập nhật hướng dẫn vận hành D1 local/remote và quy trình chuyển sang dữ liệu thật trong `web/README.md`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- **Không sửa bất kỳ file nào trong `web/src/**`** (thuộc Chặng 2: `specs/2026-12-24-d1-error-diagnostics-and-health/spec.md`).
- **Không sửa `web/prisma/schema.prisma`** và **không xóa/đổi tên/di chuyển `web/prisma/migrations/0002_seed_initial_articles.sql` → `0010_project_quote_snapshots.sql`** (lưu ý `web/scripts/verify-seo-release.mjs` kiểm tra bắt buộc file `0002_seed_initial_articles.sql` phải chứa `INSERT OR IGNORE INTO "articles"`).
- **Không sửa `web/.env.local`**, **không thay đổi `dependencies`/`devDependencies`** và không chạm `web/pnpm-lock.yaml`.
- **Không tự chạy lệnh mutate lên D1 remote production** trong quá trình thực thi SPEC này.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [ ] **Runtime Cloudflare Workers (`workerd`):** Không áp dụng cho code runtime (`web/src/**` không bị chỉnh sửa; chỉ script CLI Node.js dùng `node:sqlite` và `node:fs`).
- [x] **D1 & Prisma 7:** Migration SQL phải tương thích hoàn toàn với SQLite / Cloudflare D1 và khớp định nghĩa bảng/cột của `web/prisma/schema.prisma`; giữ nguyên các file migration `0002`–`0010`.
- [ ] **Bảo mật & RBAC:** Không thay đổi luồng auth/RBAC/Turnstile; không đưa secret hoặc token vào `web/README.md` hay script.
- [ ] **UI Editorial v4 & Layout v5:** Không áp dụng (không đụng UI Public).
- [x] **SEO & Editorial Gate:** Bảo toàn `web/prisma/migrations/0002_seed_initial_articles.sql` và vượt qua 100% `pnpm seo:release-check`.

---

## 4. Quyền sở hữu file & Chi tiết kỹ thuật (Ownership Contract)

### Single Execution Track — `Orchestrator (Neon + Helium)`
- **OWNS (chỉ được sửa/tạo đúng 5 file sau):**
  1. `web/prisma/migrations/0001_init.sql`
  2. `web/scripts/init-local-d1.mjs`
  3. `web/scripts/test-d1-readiness.mjs` *(tạo mới)*
  4. `web/package.json`
  5. `web/README.md`
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - Toàn bộ thư mục `web/src/**`
  - `web/prisma/schema.prisma`
  - `web/prisma/migrations/0002_seed_initial_articles.sql` đến `web/prisma/migrations/0010_project_quote_snapshots.sql`
  - `web/pnpm-lock.yaml`, `web/.env.local`, `web/.env.example`
  - Toàn bộ file test hiện có trong `web/scripts/` (`test-admin-contracts.mjs`, `test-domain-services.ts`, `test-sales-policy-engine.ts`, `test-quotes.ts`, `test-layout-contracts.mjs`, `test-export-contracts.mjs`, `test-media-pipeline.ts`, `verify-seo-release.mjs`, `verify-layout-invariants.mjs`)

#### Đặc tả chi tiết từng file trong `OWNS`:

1. **`web/prisma/migrations/0001_init.sql`:**
   - Dòng 33 (`projects`): đổi `"features" JSONB NOT NULL DEFAULT [],` → `"features" JSONB NOT NULL DEFAULT '[]',`
   - Dòng 48 (`project_pages`): đổi `"blocks" JSONB NOT NULL DEFAULT [],` → `"blocks" JSONB NOT NULL DEFAULT '[]',`
   - Dòng 69 (`articles`): đổi `"sources" JSONB NOT NULL DEFAULT [],` → `"sources" JSONB NOT NULL DEFAULT '[]',`
   - Dòng 115 (`leads`): đổi `"phone" TEXT NOT NULL,` → `"phone" TEXT NOT NULL DEFAULT '',`

2. **`web/scripts/init-local-d1.mjs`:**
   - Hỗ trợ tham số dòng lệnh tùy chọn `--db <path>` (ví dụ `node scripts/init-local-d1.mjs --db /tmp/test.sqlite`):
     - Nếu truyền `--db <path>`: chỉ xử lý đúng file SQLite đó (cho phép tạo mới file nếu chưa tồn tại để test tự động).
     - Nếu không truyền `--db`: giữ nguyên logic quét thư mục `web/.cloudflare/state/v3/d1/miniflare-D1DatabaseObject/` và lọc mọi `*.sqlite` trừ `metadata.sqlite`.
   - Trước vòng lặp migration, tạo bảng theo dõi chuẩn Cloudflare D1:
     ```sql
     CREATE TABLE IF NOT EXISTS "d1_migrations" (
       "id" INTEGER PRIMARY KEY AUTOINCREMENT,
       "name" TEXT UNIQUE NOT NULL,
       "applied_at" TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
     );
     ```
   - Đọc tập `appliedMigrations` từ `SELECT "name" FROM "d1_migrations"`.
   - Kiểm tra trạng thái bảng/cột hiện có (legacy guard để nâng cấp an toàn DB local cũ chưa có `d1_migrations`):
     - Tạo helper `hasTable(db, name)` và `hasColumn(db, table, column)` (gọi lại trực tiếp để phản ánh trạng thái mới nhất sau mỗi bước).
     - Các điều kiện bỏ qua `db.exec(sql)` nếu cấu trúc đã tồn tại (nhưng **vẫn ghi** tên file vào `d1_migrations` bằng `INSERT OR IGNORE`):
       - `0001_init.sql` → `hasTable(db, "projects")`
       - `0003_legal_dossier_and_suitability.sql` → `hasColumn(db, "projects", "legal_dossier")`
       - `0004_lead_intent_watchlist.sql` → `hasColumn(db, "leads", "intent")`
       - `0005_product_type_and_price_bounds.sql` → `hasColumn(db, "projects", "product_type")`
       - `0006_project_lifestyle_tags.sql` → `hasColumn(db, "projects", "tags")`
       - `0007_poi_landmarks.sql` → `hasTable(db, "poi_landmarks")`
       - `0008_project_handover_time.sql` → `hasColumn(db, "projects", "handover_time")`
       - `0009_project_sales_policies.sql` → `hasTable(db, "project_sales_policies")`
       - `0010_project_quote_snapshots.sql` → `hasTable(db, "project_quote_snapshots")`
     - Với mỗi file trong `migrationFiles`:
       - Nếu `appliedMigrations.has(file)` → `continue`.
       - Nếu không rơi vào legacy guard → `db.exec(sql)`.
       - Luôn thực thi `db.prepare('INSERT OR IGNORE INTO "d1_migrations" ("name") VALUES (?)').run(file)` và thêm vào `appliedMigrations`.
   - In thống kê cuối cùng gồm `migrationsApplied` (tổng dòng trong `d1_migrations`) và số dòng các bảng lõi: `projects`, `articles`, `adminUsers`, `poiLandmarks`, `salesPolicies`, `quoteSnapshots`.

3. **`web/scripts/test-d1-readiness.mjs` (tạo mới, dùng `node:test`, `node:assert/strict`, `node:sqlite`, `node:child_process`, `node:os`, `node:fs`):**
   - **Test 1 — Không có lỗi cú pháp `DEFAULT []` / `DEFAULT {}` thiếu nháy đơn:** Quét toàn bộ file `*.sql` trong `prisma/migrations/`, khẳng định không file nào khớp `/\bDEFAULT\s+(\[\]|\{\})/i`.
   - **Test 2 — Áp dụng tuần tự 100% migration trên SQLite sạch & đủ bảng/cột:** Chạy lần lượt toàn bộ `*.sql` vào `new DatabaseSync(":memory:")` không lỗi; khẳng định tồn tại đủ 14 bảng (`customer`, `projects`, `project_pages`, `project_sales_policies`, `project_quote_snapshots`, `articles`, `Media`, `media_reconciliations`, `leads`, `lead_activities`, `admin_users`, `admin_sessions`, `audit_logs`, `poi_landmarks`) và các cột mới bổ sung (`projects`: `legal_dossier`, `product_type`, `min_price_billion`, `max_price_billion`, `photo_taken_at`, `tags`, `handover_time`; `leads`: `intent`, `watchlist_topics`).
   - **Test 3 — Giá trị mặc định JSON & `leads.phone` hợp lệ sau khi `INSERT` tối thiểu:** Insert bản ghi tối thiểu vào `projects`, `project_pages`, `articles`, `leads` (bỏ qua các cột có `DEFAULT`) rồi `SELECT` lại:
     - `projects.features === "[]"`, `projects.tags === "[]"`, `project_pages.blocks === "[]"`, `articles.sources === "[]"` và `JSON.parse(...)` đều trả `[]`.
     - `leads.phone === ""`.
   - **Test 4 — `init-local-d1.mjs` idempotent 2 lần liên tiếp & ghi nhận `d1_migrations`:** Tạo đường dẫn file tạm trong `os.tmpdir()`, gọi `execFileSync(process.execPath, ["scripts/init-local-d1.mjs", "--db", tmpDb])` **2 lần liên tiếp**, xác nhận cả 2 lần đều thành công (exit code `0`), đọc bảng `d1_migrations` khẳng định số bản ghi bằng đúng tổng số file `.sql` trong `prisma/migrations/`; dọn dẹp file tạm (kể cả `-wal`/`-shm` nếu có) trong `finally`.
   - **Test 5 — Script D1 trong `package.json`:** Đọc `web/package.json` khẳng định đủ 4 script `d1:migrate:local`, `d1:migrate:remote`, `d1:migrations:list:local`, `d1:migrations:list:remote` đều trỏ tới `hanoi-estate-db` và `--dir prisma/migrations`.

4. **`web/package.json`:**
   - Thêm 4 script sau ngay dưới `"d1:init:local"` (giữ nguyên toàn bộ scripts và dependencies hiện có):
     ```json
     "d1:migrate:local": "cf d1 migrations apply hanoi-estate-db --local --dir prisma/migrations",
     "d1:migrate:remote": "cf d1 migrations apply hanoi-estate-db --dir prisma/migrations",
     "d1:migrations:list:local": "cf d1 migrations list hanoi-estate-db --local --dir prisma/migrations",
     "d1:migrations:list:remote": "cf d1 migrations list hanoi-estate-db --dir prisma/migrations"
     ```
   - Nối thêm `&& node --test scripts/test-d1-readiness.mjs` vào cuối script `"test"`.

5. **`web/README.md`:**
   - Bổ sung mục ngắn gọn (rõ ràng, không thừa chữ) về:
     - Khởi tạo & đồng bộ D1 local: `pnpm d1:init:local` (idempotent, ghi `d1_migrations`) và `pnpm d1:migrate:local` / `pnpm d1:migrations:list:local`.
     - Áp dụng migration lên D1 production: `pnpm d1:migrations:list:remote` → `pnpm d1:migrate:remote`.
     - Lưu ý bắt buộc khi sinh SQL migration mới bằng `pnpm d1:diff-init`: luôn đổi `DEFAULT []` → `DEFAULT '[]'` (và `DEFAULT {}` → `DEFAULT '{}'`) vì SQLite lưu `DEFAULT []` thành chuỗi rỗng `''`.
     - Lưu ý khi chuyển sang giai đoạn dữ liệu thật: tắt `API_ENABLE_MOCK_FALLBACK=false` và `NEXT_PUBLIC_UI_ENABLE_MOCKS=false` trong `.env.local`, kiểm tra `/api/health`, rồi bootstrap tài khoản `ADMIN` đầu tiên tại `/admin/login`.

- **DONE MEANS:**
  - Toàn bộ 5 file trong `OWNS` đáp ứng đủ yêu cầu trên, `git status --short` không chứa file ngoài `OWNS` (trừ `specs/2026-12-24-d1-migrations-readiness/report.md`).
  - Trọn bộ lệnh nghiệm thu ở Mục 5 xanh 100% và được ghi đầy đủ log bằng chứng (kèm `repo-relative paths` và `1-based line numbers`) vào `specs/2026-12-24-d1-migrations-readiness/report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm prisma:validate && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung
- **Tìm kiếm/đếm dòng trong shell:** Dùng `grep -rn` hoặc `git grep -n`, **không dùng `rg`**.
- [x] **Kiểm tra trực tiếp test mới:** `cd web && node --test scripts/test-d1-readiness.mjs` phải pass 5/5 test case.
- [x] **Xác nhận không còn `DEFAULT []` trong migration:** `git grep -nE "DEFAULT[[:space:]]+(\[\]|\{\})" web/prisma/migrations/` trả về **0 dòng**.
- [ ] **UI Public đổi (`pnpm layout:check`):** Không bắt buộc (không đụng UI Public).

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

Reviewer / `@verifier` bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` chỉ để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh `pnpm test`.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** `test-d1-readiness.mjs` phải chạy thật trên SQLite (`node:sqlite`) và chạy tiến trình thật `scripts/init-local-d1.mjs --db <tmp>` 2 lần liên tiếp (không giả lập kết quả).
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file nằm trong `git status --short` đều thuộc đúng 5 file `OWNS` ở Mục 4 (và `specs/2026-12-24-d1-migrations-readiness/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi đường dẫn file, số dòng và log lệnh trong `report.md` đều khớp kết quả chạy thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/run-spec specs/2026-12-24-d1-migrations-readiness/spec.md
Thực thi theo đúng chế độ Orchestrator (Neon + Helium) trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS (chỉ 5 file) / MUST NOT TOUCH, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ (kèm kiểm tra git grep DEFAULT [] trả 0 dòng và node --test scripts/test-d1-readiness.mjs pass 5/5) và ghi đầy đủ bằng chứng vào specs/2026-12-24-d1-migrations-readiness/report.md.
```
