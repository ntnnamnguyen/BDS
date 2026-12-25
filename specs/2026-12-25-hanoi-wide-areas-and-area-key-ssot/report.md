# EXECUTION REPORT: Mở rộng Hệ thống Khu vực Toàn Hà Nội (4 Nhóm · 18 Khu vực + `areaKey` D1/Admin + Bản đồ Toàn Hà Nội)

> **SPEC nguồn:** `specs/2026-12-25-hanoi-wide-areas-and-area-key-ssot/spec.md`
> **Ngày hoàn tất:** `2026-12-25 18:26`
> **Chế độ đã chạy:** `Orchestrator` (Planner **Neon** + Executor **Helium** + Audit & Patch **Gemini Hydrogen**)
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Neon + Helium)`
> - Verifier (`@verifier`): `Gemini Hydrogen (Cross-Model Audit & Patch Verified)`
> **Kết luận tổng thể:** `PASS (DONE)`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`, số dòng `1-based` trích trực tiếp từ `wc -l`, `grep -n` và `git diff -U0`)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/prisma/schema.prisma` | `@hanoi-wide-areas-and-area-key` | `L33`, `L67` | Thêm `areaKey String? @map("area_key")` và `@@index([publicationStatus, areaKey])` | `Có` |
| `web/prisma/migrations/0011_project_area_key.sql` *(NEW)* | `@hanoi-wide-areas-and-area-key` | `L1-L3` (`3` dòng) | Thêm cột nullable `projects.area_key TEXT` và index `projects_status_area_key_idx` | `Có` |
| `web/scripts/init-local-d1.mjs` | `@hanoi-wide-areas-and-area-key` | `L101-L102` | Thêm idempotent skip guard cho `0011_project_area_key.sql` | `Có` |
| `web/scripts/test-d1-readiness.mjs` | `@hanoi-wide-areas-and-area-key` | `L88` | Bổ sung `"area_key"` vào `requiredProjectColumns` | `Có` |
| `web/src/features/projects/areas.ts` *(NEW)* | `@hanoi-wide-areas-and-area-key` | `L1-L485` (`485` dòng) | SSOT thuần: 4 nhóm × 18 khu vực toàn Hà Nội, `aliases`, `locationAliases`, `excludeKeywords`, `HANOI_DEFAULT_VIEWPORT`, `QUICK_HANOI_AREA_CHIPS` (8), `HOME_HANOI_AREA_TABS` (5), `HANOI_AREA_VIEWPORTS`, helper chuẩn hóa & `matchesHanoiAreaText` (boundary token) | `Có` |
| `web/src/features/projects/schemas.ts` | `@hanoi-wide-areas-and-area-key` | `L11-L14`, `L566-L568`, `L736`, `L795-L798`, `L986-L989` | Export `projectAreaKeySchema`, thêm `areaKey` optional nullable vào `projectSummarySchema` & `updateProjectMetadataInputSchema`, nâng `areas.max(18)` | `Có` |
| `web/src/features/projects/display-limits.ts` | `@hanoi-wide-areas-and-area-key` | `L1`, `L17` | Đồng bộ `queryMaxAreas: HANOI_AREA_NAMES.length` (`18`) | `Có` |
| `web/src/features/projects/filters.ts` | `@hanoi-wide-areas-and-area-key` | `L5-L13`, `L27-L28`, `L61-L62`, `L132`, `L142`, `L152-L242` | Re-export SSOT, alias `TAY_HO_AREA_CHIPS`, khớp `areaKey`, fallback boundary token + `locationAliases` via `matchesHanoiAreaText`, quét nhãn `areaKey` trong `matchesProjectSearch`, chuẩn hóa `shortLabel`/`areaKey` về `canonical.label` trong `normalizeQueryAreaList` | `Có` |
| `web/src/features/projects/location.ts` | `@hanoi-wide-areas-and-area-key` | `L1-L13`, `L42-L53`, `L110-L128`, `L141`, `L161`, `L219-L224` | Dùng `HANOI_DEFAULT_VIEWPORT` / `HANOI_AREA_VIEWPORTS` / `HANOI_AREAS`, dùng chung `matchesHanoiAreaText` & hỗ trợ `areaKey` fallback ở `inferAreaViewport` & `resolveProjectCoordinates` | `Có` |
| `web/src/server/projects/projects.serialization.ts` | `@hanoi-wide-areas-and-area-key` | `L3`, `L41`, `L145-L158`, `L173-L186`, `L278-L280` | Select, chuẩn hóa và serialize `areaKey` an toàn (nulling chuỗi cũ/không hợp lệ) | `Có` |
| `web/src/features/projects/api.server.ts` | `@hanoi-wide-areas-and-area-key` | `L12`, `L78-L80`, `L130` | Chuẩn hóa `areaKey` trong `normalizeMockMetadata` và truyền vào `resolveProjectCoordinates` | `Có` |
| `web/src/lib/mocks/projects.ts` | `@hanoi-wide-areas-and-area-key` | `L28`, `L148`, `L270`, `L395`, `L512`, `L623`, `L657`, `L702`, `L739` | Gán `areaKey` cho 7 dự án mock và `null` cho 2 bản nháp/lưu trữ | `Có` |
| `web/src/features/projects/components/ProjectsExplorer.tsx` | `@hanoi-wide-areas-and-area-key` | `L43`, xóa `DESKTOP_QUICK_AREA_LABELS`, `L206`, `L218-L224` | Dùng `QUICK_HANOI_AREA_CHIPS` (8 chip); chọn `>= 2` vùng đặt `mapFocusQuery = undefined` để bản đồ tự `fitBounds` | `Có` |
| `web/src/features/projects/components/ProjectFilterFields.tsx` | `@hanoi-wide-areas-and-area-key` | `L8`, `L338-L343`, `L358` | Render dropdown **Khu vực** chia 4 nhóm từ `HANOI_AREA_GROUPS` | `Có` |
| `web/src/features/projects/components/ProjectsFilterForm.tsx` | `@hanoi-wide-areas-and-area-key` | `L24`, `L55-L60` | Render checklist Mobile chia 4 nhóm từ `HANOI_AREA_GROUPS` | `Có` |
| `web/src/features/projects/components/ProjectMapLocator.tsx` | `@hanoi-wide-areas-and-area-key` | `L33`, `L188-L189`, `L435-L436` | Chuyển tâm mặc định sang `HANOI_DEFAULT_VIEWPORT` | `Có` |
| `web/src/features/home/components/HomeMapPreview.tsx` | `@hanoi-wide-areas-and-area-key` | `L8`, `L12`, `L29`, `L37`, `L42-L43`, `L48-L49`, `L81`, `L90-L96` | Dùng `HOME_HANOI_AREA_TABS` (`Toàn Hà Nội`, `Tây Hồ`, `Cầu Giấy`, `Nam Từ Liêm`, `Đông Anh`); sửa lọc & link từ `?search=` sang `?area=` | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectQualityEditor.tsx` | `@hanoi-wide-areas-and-area-key` | `L28` | Bổ sung `areaKey: string` vào `ProjectQualityDraft` | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/project-metadata.ts` | `@hanoi-wide-areas-and-area-key` | `L1`, `L44`, `L101` | Map `areaKey` trong `createInitialQualityDraft` & `buildProjectMetadataPayload` | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/quality/EditorialAndLifestyleSection.tsx` | `@hanoi-wide-areas-and-area-key` | `L7`, `L20`, `L91-L112` | Thêm `<select id="project-area-key">` chia 4 `<optgroup>` theo `HANOI_AREA_GROUPS` | `Có` |
| `web/scripts/test-domain-services.ts` | `@hanoi-wide-areas-and-area-key` | `L54`, `L68-L74`, `L82`, `L84`, `L138`, `L3215-L3227`, `L5918-L6034` | Import SSOT, cập nhật 2 assertion `areas.max` (`12 -> 18`), append test suite `SPEC H` + regression audit guards (`6034` dòng) | `Có` |

- **Diff stat tổng hợp:** `19 files changed, 336 insertions(+), 111 deletions(-)` + 2 file mới (`3 + 485 = 488` dòng).
- **File ngoài `OWNS` bị chạm:** `Không có`.

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tại `cwd: web/` — dùng `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm prisma:validate` | `PASS` | Exit code `0`, `The schema at prisma/schema.prisma is valid 🚀` |
| `pnpm prisma:generate` | `PASS` | Exit code `0`, `✔ Generated Prisma Client (7.10.1) to ./src/generated/prisma in 107ms` |
| `pnpm typecheck` | `PASS` | Exit code `0`, `prisma generate` + `cf workers types` + `tsc --noEmit` 0 lỗi |
| `pnpm lint` | `PASS` | Exit code `0`, `eslint` 0 lỗi, 0 warning |
| `pnpm test` | `PASS` | Exit code `0`, **140/140 tests passed, 0 failed, 0 skipped** (`22 + 57 + 16 + 9 + 5 + 6 + 8 + 5 + 7 + 5`), gồm `test-admin-contracts.mjs` (`22/22`), `test-domain-services.ts` (`57/57`), `test-d1-readiness.mjs` (`5/5` — verified `0011_project_area_key.sql` idempotent on SQLite) |
| `pnpm build` | `PASS` | Exit code `0`, `✓ built in 2.56s`, `Build complete.` |
| `pnpm seo:release-check` | `PASS` | Exit code `0`, `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` | `PASS` | Exit code `0`, `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` |
| `node scripts/verify-layout-invariants.mjs --routes="<5 SPEC routes>"` | `PASS` | Exit code `0`, `Summary: 30/30 combos passed (5 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` |
| `node scripts/verify-layout-invariants.mjs --routes="<3 audit routes>"` | `PASS` | Exit code `0`, `Summary: 18/18 combos passed (3 routes x 3 viewports x 2 themes)` → `LAYOUT_INVARIANTS_OK` (`/projects?area=Starlake`, `/projects?area=tay_ho`, `/projects?search=%C4%90%C3%B4ng%20Anh`) |
| Local D1 `.sqlite` sync | `N/A` | Host không có file `web/.wrangler/**/*.sqlite`; migration `0011` đã được verify qua `test-d1-readiness.mjs` |

### Danh sách 5 route targeted đã pass (`30/30`)
1. `/`
2. `/projects`
3. `/projects?area=T%C3%A2y%20H%E1%BB%93`
4. `/projects?area=Thanh%20Xu%C3%A2n`
5. `/projects?area=Starlake%20T%C3%A2y%20H%E1%BB%93%20T%C3%A2y&area=Thanh%20Xu%C3%A2n`

---

## 3. Kiểm tra UI `pnpm layout:check` (Playwright headless)

- **Trang đã kiểm tra:** 10 route mặc định (`60/60`) + 5 route targeted (`30/30`). Reused local dev server `http://localhost:3001`.
- **Console errors / hydration errors:** `0` (`LAYOUT_INVARIANTS_OK` ở toàn bộ 90 tổ hợp).

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (tràn ngang, dải chip, `ScrollRail`, bản đồ) |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` | `PASS` | Dải 5 tab `HomeMapPreview` & 8 chip khu vực `/projects` cuộn ngang gọn không tràn |
| `480px` | `PASS` | `PASS` | Bộ lọc đa vùng (`Starlake` + `Thanh Xuân`) hiển thị chuẩn |
| `1440px` | `PASS` | `PASS` | Dropdown **Khu vực** chia 4 nhóm trực quan, không tràn màn hình |

---

## 4. Kết quả kiểm định chống gian lận test

- [x] Không xóa hoặc làm yếu assertion cũ (chỉ sửa đúng 2 assertion `areas.max` tại `L3215`, `L3224` từ `12 -> HANOI_AREA_NAMES.length`; giữ nguyên mọi test legacy `Quảng An`/`Phú Thượng`; append test suite `SPEC H` + audit guards tại `L5918-L6034`).
- [x] Không thêm `.skip` / `.todo` / `if (false)` / `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` (`DIFF_CLEAN` & `NEW_FILES_CLEAN`).
- [x] Không thêm `rounded-full` trên chip/nút hoặc `text-white` cứng trên `bg-tlc-pine` (`DIFF_CLEAN` & `NEW_FILES_CLEAN`).
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `wc -l`, `grep -n` và `git diff -U0`.

---

## 5. Sai lệch so với SPEC & Lưu ý trước khi Deploy

- **Sai lệch nhỏ hợp lý:** Tại `web/src/features/projects/schemas.ts:L736`, giữ `areaKey: projectAreaKeySchema.nullable().optional()` (bỏ `.default(null)`) khớp với `handoverTime` để không vỡ `Partial<ProjectSummary>` trong fixture test cũ (`buildCompleteProject`); serialization server (`projects.serialization.ts`) vẫn luôn chuẩn hóa và trả `null` rõ ràng khi DB trống.
- **Bắt buộc khi deploy production:** Chạy `cd web && pnpm d1:migrate:remote` (áp dụng `0011_project_area_key.sql`) **trước khi** deploy bản Worker mới, sau đó rà lại các dự án đã `PUBLISHED` trong Admin để chọn `areaKey` chuẩn (dự án chưa chọn vẫn tự fallback bằng `aliases` + `excludeKeywords`).

---

## 6. Nhật ký Audit & Vá bổ sung (Cross-Model Audit Sign-Off)

1. **Chuẩn hóa `shortLabel` / `areaKey` trong URL (`?area=Starlake`, `?area=starlake`, `?area=tay_ho`):** `normalizeQueryAreaList` trong `web/src/features/projects/filters.ts:L219-L234` tự quy chiếu qua `findHanoiAreaByKeyOrLabel(cleaned)?.label ?? cleaned` trước khi khử trùng lặp, giúp `orderAreaChipsWithActiveFirst`, dropdown Desktop và checklist Mobile hiển thị đồng nhất `Starlake Tây Hồ Tây` / `Tây Hồ` mà không nhân đôi tab và vẫn giữ nguyên 100% URL legacy (`Quảng An`, `Phú Thượng`).
2. **Tìm kiếm từ khóa tự do theo `areaKey`:** `matchesProjectSearch` (`web/src/features/projects/filters.ts:L169-L198`) quét thêm `getHanoiAreaLabel(project.areaKey)` và đối chiếu `findHanoiAreaByKeyOrLabel(query)` (khớp cả có dấu lẫn không dấu như `?search=Đông Anh` / `?search=dong anh` ngay cả khi `location` chỉ ghi tên xã mới).
3. **Khớp ranh giới từ & cô lập alias ngắn (`matchesHanoiAreaText`):** Gom chung logic `excludeKeywords` và khớp ranh giới token giữa `filters.ts` và `location.ts` về helper duy nhất `matchesHanoiAreaText` trong `web/src/features/projects/areas.ts:L409-L448`, tách `"buoi"` vào `locationAliases` để chỉ khớp trên `location` (tránh false positive khi `name`/`slug` chứa từ *"buổi"*), đồng thời chặn khớp nhầm chuỗi con như `"Tân Khánh"` ↔ `"an khanh"`.
4. **Kiểm chứng lại toàn bộ sau bản vá cuối:** `pnpm prisma:validate && pnpm prisma:generate && pnpm typecheck && pnpm lint && pnpm test (140/140) && pnpm build (2.56s) && pnpm seo:release-check` + Playwright `60/60` mặc định + `30/30` (5 SPEC routes) + `18/18` (3 audit routes) = **`108/108` `LAYOUT_INVARIANTS_OK`**.
