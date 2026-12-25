# SPEC H: Mở rộng Hệ thống Khu vực Toàn Hà Nội (4 Nhóm · 18 Khu vực + `areaKey` D1/Admin + Bản đồ Toàn Hà Nội & `fitBounds` Đa Vùng)

> **Trạng thái:** `DONE` *(Hoàn tất & nghiệm thu trên nền commit `02c340f`)*
> **Ngày tạo:** `2026-12-25`
> **Người lập SPEC (Architect):** Gemini (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 60/60 mặc định + 30/30 targeted: /, /projects, /projects?area=Tây+Hồ, /projects?area=Thanh+Xuân, /projects?area=Starlake+Tây+Hồ+Tây&area=Thanh+Xuân · 393px / 480px / 1440px · Light + Dark)`
> **Ảnh hưởng Prisma/D1:** `Có (bắt buộc pnpm prisma:validate && pnpm prisma:generate + SQL migration 0011 + init-local-d1.mjs + test-d1-readiness.mjs)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống:

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (DB Migration → SSOT `areas.ts` → Schema/Filters/Location/API → Public UI & Admin → Tests)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | Single Agent | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Thay đổi đi tuần tự từ Prisma/D1 migration `0011` → SSOT `areas.ts` → `schemas.ts` / `filters.ts` / `location.ts` / `projects.serialization.ts` / `api.server.ts` → UI Public & Admin Dropdown → unit & D1 readiness tests. Chạy **Orchestrator (Neon + Helium)** đảm bảo đồng bộ kiểu `HanoiAreaKey` xuyên suốt toàn stack mà không xung đột artifact build.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Mở rộng hệ thống khu vực từ 6 vùng Tây Hồ sang **toàn Hà Nội** theo **Phương án A** (vừa có SSOT 4 nhóm · 18 khu vực kèm `aliases` & `viewport`, vừa có cột nullable `area_key` trong Prisma/D1 + dropdown chọn vùng trong Admin để dữ liệu mới miễn nhiễm hoàn toàn với lỗi gõ tắt / đổi tên phường hành chính):

1. **Prisma Schema, SQL Migration `0011` & Local D1 Init:**
   - `web/prisma/schema.prisma`:
     - Thêm `areaKey String? @map("area_key")` ngay dưới `location` trong `model Project`.
     - Thêm index `@@index([publicationStatus, areaKey])` trong `model Project`.
   - `web/prisma/migrations/0011_project_area_key.sql` *(NEW)*:
     ```sql
     -- Add optional normalized area key for Hanoi-wide project filtering (e.g. "tay_ho", "cau_giay", "dong_anh")
     ALTER TABLE "projects" ADD COLUMN "area_key" TEXT;
     CREATE INDEX IF NOT EXISTS "projects_status_area_key_idx" ON "projects"("status", "area_key");
     ```
   - `web/scripts/init-local-d1.mjs`: thêm `case "0011_project_area_key.sql": return hasColumn(db, "projects", "area_key");` trong `shouldSkipLegacyMigration`.
   - `web/scripts/test-d1-readiness.mjs`: bổ sung `"area_key"` vào `requiredProjectColumns`.

2. **SSOT Khu vực Toàn Hà Nội `web/src/features/projects/areas.ts` *(NEW — domain thuần, không phụ thuộc React/DB)*:**
   - Export `HanoiAreaDefinition` (`key`, `label`, `shortLabel?`, `groupId`, `aliases`, `excludeKeywords?`, `viewport: { lat, lng, zoom }`), `HanoiAreaGroup`.
   - Export `HANOI_DEFAULT_VIEWPORT = { lat: 21.035, lng: 105.815, zoom: 11.4 }`.
   - Export `HANOI_AREA_GROUPS` (**4 nhóm · 18 khu vực chuẩn**; gộp `Quảng An`, `Phú Thượng` vào `aliases` của `Tây Hồ`, không giữ thành chip riêng):
     - **`tay-ho` — Tây Hồ & Tây Hồ Tây:**
       - `tay_ho` (`"Tây Hồ"`, `aliases: ["tay ho", "quang an", "xuan dieu", "phu thuong", "nhat tan", "tu lien", "thuy khue", "buoi"]`, `excludeKeywords: ["tay ho tay"]`)
       - `starlake` (`"Starlake Tây Hồ Tây"`, `shortLabel: "Starlake"`, `aliases: ["starlake", "tay ho tay"]`) *(không đưa `"xuan tao"` vào để không đụng `ngoai_giao_doan`)*
       - `ciputra` (`"Ciputra"`, `aliases: ["ciputra", "nam thang long"]`)
       - `ngoai_giao_doan` (`"Ngoại Giao Đoàn"`, `aliases: ["ngoai giao doan"]`)
     - **`inner-core` — Nội đô lõi:**
       - `ba_dinh` (`"Ba Đình"`, `aliases: ["ba dinh", "kim ma", "lieu giai", "giang vo", "doi can", "ngoc khanh"]`)
       - `hoan_kiem` (`"Hoàn Kiếm"`, `aliases: ["hoan kiem", "hang bai", "tran hung dao", "ly thuong kiet"]`)
       - `dong_da` (`"Đống Đa"`, `aliases: ["dong da", "lang ha", "thai ha", "nguyen chi thanh", "xa dan"]`)
       - `hai_ba_trung` (`"Hai Bà Trưng"`, `aliases: ["hai ba trung", "minh khai", "times city", "bach mai", "pho hue", "ba trieu"]`)
     - **`west-south` — Phía Tây & Nam:**
       - `cau_giay` (`"Cầu Giấy"`, `aliases: ["cau giay", "trung hoa", "nhan chinh", "dich vong", "yen hoa", "mai dich", "trung kinh"]`)
       - `nam_tu_liem` (`"Nam Từ Liêm"`, `aliases: ["nam tu liem", "my dinh", "smart city", "tay mo", "dai mo", "me tri", "phung khoang"]`)
       - `bac_tu_liem` (`"Bắc Từ Liêm"`, `aliases: ["bac tu liem", "co nhue", "phu dien", "dong ngac"]`)
       - `thanh_xuan` (`"Thanh Xuân"`, `aliases: ["thanh xuan", "nguyen tuan", "le van luong", "khuat duy tien", "royal city", "ha dinh"]`)
       - `ha_dong` (`"Hà Đông"`, `aliases: ["ha dong", "van phu", "van quan", "duong noi", "mo lao", "an hung", "la khe"]`)
       - `hoai_duc` (`"Hoài Đức"`, `aliases: ["hoai duc", "an khanh", "splendora", "geleximco", "hinode", "van canh", "kim chung"]`)
     - **`east-north` — Phía Đông & Bắc sông Hồng:**
       - `long_bien` (`"Long Biên"`, `aliases: ["long bien", "viet hung", "sai dong", "bo de", "vinhomes riverside", "ngoc thuy", "thach ban"]`)
       - `gia_lam` (`"Gia Lâm"`, `aliases: ["gia lam", "ocean park", "trau quy", "da ton", "kieu ky", "duong xa"]`)
       - `dong_anh` (`"Đông Anh"`, `aliases: ["dong anh", "co loa", "global gate", "vinhomes co loa", "vinh ngoc", "hai boi"]`)
       - `hoang_mai` (`"Hoàng Mai"`, `aliases: ["hoang mai", "linh dam", "gamuda", "yen so", "dinh cong", "tam trinh", "tan mai"]`)
   - Export `HANOI_AREAS`, `HANOI_AREA_KEYS` (tuple 18 key), `HanoiAreaKey`, `HANOI_AREA_NAMES` (18 label), `QUICK_HANOI_AREA_CHIPS` (8 chip nhanh trên `/projects`: `Tây Hồ`, `Starlake`, `Ciputra`, `Cầu Giấy`, `Nam Từ Liêm`, `Thanh Xuân`, `Long Biên`, `Đông Anh`), `HOME_HANOI_AREA_TABS` (5 tab trên `HomeMapPreview.tsx`: `Toàn Hà Nội`, `Tây Hồ`, `Cầu Giấy`, `Nam Từ Liêm`, `Đông Anh`), `HANOI_AREA_VIEWPORTS`, và các helper thuần: `normalizeAreaTextKey`, `findHanoiAreaByKeyOrLabel`, `getHanoiAreaLabel`, `normalizeProjectAreaKeyInput`.

3. **Schema, Display Limits, Serialization & Server API (`areaKey` wiring):**
   - `web/src/features/projects/schemas.ts`: import `HANOI_AREA_KEYS`, `HANOI_AREA_NAMES`; export `projectAreaKeySchema = z.enum(HANOI_AREA_KEYS)`; thêm `areaKey: projectAreaKeySchema.nullable().optional().default(null)` vào `projectSummarySchema` (tự kế thừa ở `projectDetailSchema`); thêm `areaKey: projectAreaKeySchema.nullable().optional()` vào schema metadata cập nhật Admin; đổi `projectListQuerySchema.areas` `.max(12)` → `.max(HANOI_AREA_NAMES.length)`.
   - `web/src/features/projects/display-limits.ts`: cập nhật `TAG_DISPLAY_LIMITS.queryMaxAreas: HANOI_AREA_NAMES.length` (`18`).
   - `web/src/server/projects/projects.serialization.ts`: thêm `areaKey: true` vào `projectSummarySelect`; chuẩn hóa `areaKey` qua `normalizeProjectAreaKeyInput` trong `serializeProjectSummary`, `serializeProjectDetail` và `normalizeEditorMetadata` (nếu giá trị DB cũ/lạ không hợp lệ thì fallback `null`, không làm crash SSR).
   - `web/src/features/projects/api.server.ts`: chuẩn hóa `areaKey` trong `normalizeMockMetadata`.
   - `web/src/lib/mocks/projects.ts`: gán `areaKey` chuẩn cho 7 dự án mock (`starlake`, `ciputra`, `tay_ho`, `ngoai_giao_doan`, `tay_ho`, `hoan_kiem`, `thanh_xuan`); giữ `null` cho 2 bản nháp/lưu trữ để test fallback legacy.

4. **Logic Khớp Khu vực & Tọa độ Bản đồ (`filters.ts`, `location.ts`):**
   - `web/src/features/projects/filters.ts`:
     - Re-export `HANOI_AREA_GROUPS`, `HANOI_AREA_NAMES`, `QUICK_HANOI_AREA_CHIPS`; giữ `export const TAY_HO_AREA_CHIPS = HANOI_AREA_NAMES;` làm alias tương thích ngược (`AREA_FILTER_OPTIONS` gồm mặc định + 18 khu vực).
     - Bổ sung `areaKey?: string | null;` vào `ProjectFilterCandidate`.
     - Nâng cấp `matchesProjectArea(project, area)`:
       - Khi `area` khớp 1 khu vực chuẩn (`canonical = findHanoiAreaByKeyOrLabel(area)`):
         - Nếu dự án có `areaKey` hợp lệ → khớp chính xác `project.areaKey === canonical.key`.
         - Nếu dự án chưa có `areaKey` (legacy) → chuẩn hóa `[location, name, slug]`, **loại bỏ các cụm trong `canonical.excludeKeywords`** trước khi kiểm tra `canonical.aliases` (VD `"Starlake Tây Hồ Tây"` không có `areaKey` sẽ không bị khớp nhầm vào `"Tây Hồ"`).
       - Khi `area` là chuỗi legacy/tự do (VD `"Quảng An"`, `"Phú Thượng"`) → giữ logic substring `includes(needle)` trên `[location, name, slug]` (tương thích ngược 100% URL cũ & unit test).
   - `web/src/features/projects/location.ts`:
     - Dùng `HANOI_DEFAULT_VIEWPORT`, `HANOI_AREA_VIEWPORTS`, `HANOI_AREAS`, `findHanoiAreaByKeyOrLabel` từ `@/features/projects/areas`.
     - Giữ `TAY_HO_DEFAULT_VIEWPORT` và `TAY_HO_AREA_VIEWPORTS` làm alias tương thích ngược.
     - Cập nhật `resolveAreaFocusViewport` nhận diện được cả `key`, `label`, `shortLabel` của đủ 18 khu vực; cập nhật `inferAreaViewport` dùng `aliases` của `HANOI_AREAS` và bổ sung fallback `areaKey` trong `resolveProjectCoordinates` khi `location` thiếu chi tiết.

5. **Public UI & Đồng bộ Bản đồ Toàn Hà Nội (`ProjectsExplorer.tsx`, `ProjectFilterFields.tsx`, `ProjectsFilterForm.tsx`, `ProjectMapLocator.tsx`, `HomeMapPreview.tsx`):**
   - `ProjectFilterFields.tsx` & `ProjectsFilterForm.tsx`: render `AREA_FILTER_GROUPS` / `AREA_CHECKLIST_GROUPS` theo `HANOI_AREA_GROUPS` (4 nhóm có nhãn × 18 khu vực, đồng nhất với cách chia nhóm của `TAG_FILTER_GROUPS`).
   - `ProjectsExplorer.tsx`:
     - Dùng `QUICK_HANOI_AREA_CHIPS` (8 chip nhanh; khu vực chọn thêm từ dropdown vẫn tự ghim lên đầu dải chip nhờ `orderAreaChipsWithActiveFirst`).
     - Đặt `mapFocusQuery = activeAreas.length === 1 ? activeAreas[0] : activeAreas.length > 1 ? undefined : activeSearch` để **chọn 1 vùng thì zoom thẳng**, còn **chọn `>= 2` vùng thì `focusViewport = null` cho bản đồ tự `fitBounds`**.
   - `ProjectMapLocator.tsx`: chuyển tâm mặc định sang `HANOI_DEFAULT_VIEWPORT`.
   - `HomeMapPreview.tsx`:
     - Dùng `HOME_HANOI_AREA_TABS` (`Toàn Hà Nội`, `Tây Hồ`, `Cầu Giấy`, `Nam Từ Liêm`, `Đông Anh`).
     - **Sửa lỗi logic lọc:** lọc bằng `matchesProjectQueryFilters(project, { area: selectedArea })` (thay vì `search`), zoom bằng `resolveAreaFocusViewport(selectedArea)`, và dựng link `expandMapHref` bằng `params.set("area", selectedArea)` (thay vì `search`).

6. **Dropdown Chọn Khu vực trong Admin (`ProjectQualityEditor.tsx`, `project-metadata.ts`, `EditorialAndLifestyleSection.tsx`):**
   - Thêm `areaKey: string` (`""` khi chưa gán) vào `ProjectQualityDraft` và `EditorialAndLifestyleValues`; nối trong `createInitialQualityDraft` & `buildProjectMetadataPayload` (`quality.areaKey || null`).
   - Render `<select id="project-area-key">` có `<optgroup>` theo 4 nhóm trong `HANOI_AREA_GROUPS` (mặc định `"— Tự nhận diện theo địa điểm —"`) ngay cạnh ô `#project-location` trong `EditorialAndLifestyleSection.tsx`.

7. **Cập nhật & Append Unit Tests (`web/scripts/test-domain-services.ts`):**
   - Cập nhật đúng 2 assertion số lượng `areas.max` có chủ đích tại `L3203` (`length: 12` → `HANOI_AREA_NAMES.length`) và `L3209` (`length: 13` → `HANOI_AREA_NAMES.length + 1`).
   - Giữ nguyên toàn bộ assertion tương thích ngược `Quảng An` / `Phú Thượng` / `Starlake` / `Ngoại Giao Đoàn` / `Ciputra`.
   - Append test suite `SPEC H` kiểm chứng: 4 nhóm × 18 khu vực chuẩn, `QUICK_HANOI_AREA_CHIPS` (8 mục), khớp chính xác qua `areaKey` (không false positive giữa `starlake` và `tay_ho`), fallback legacy khi `areaKey = null` (có test `excludeKeywords` + `?area=Quảng An`), `resolveAreaFocusViewport` cho đủ 18 khu vực, và `projectAreaKeySchema`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không đổi logic lọc RAM trên Worker sang SQL `WHERE` riêng (chưa cần ở quy mô `< 200–300` dự án; `area_key` đã sẵn sàng kèm index `projects_status_area_key_idx` cho giai đoạn sau).
- Không thay đổi trang SEO riêng theo quận (`/projects/khu-vuc/[slug]`).
- Không thay đổi `ComparisonTableGroups.tsx`, `ComparisonCashflowRows.tsx`, `SectionHeading.tsx`, `web/package.json`, `web/pnpm-lock.yaml`.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs`/`eval`/`new Function`; không value-import `@/server/` trong Client Components.
- [x] **D1 & Prisma 7:** Migration `0011_project_area_key.sql` chỉ thêm cột nullable `TEXT` và index (tương thích SQLite/D1 100%, không dùng `DEFAULT []` hay `DEFAULT {}`); cập nhật `init-local-d1.mjs` và `test-d1-readiness.mjs`; chạy `pnpm prisma:validate && pnpm prisma:generate`.
- [x] **UI Editorial v4 & Layout v5:** Token `--tlc-*`; bo góc `0px`/`4px` (cấm `rounded-full` trên chip/nút); cấm `text-white` cứng trên `bg-tlc-pine`; giữ `<ScrollRail>` trên `HomeMapPreview.tsx` và dải chip `/projects`.
- [x] **Tương thích ngược & SEO:** Giữ hoạt động URL cũ (`?area=Quảng+An`, `?area=Phú+Thượng`) và dự án cũ `areaKey = null`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Chế độ:** 1 làn tuần tự (`Orchestrator`: Planner `Neon` + Executor `Helium`). Không chạy nhiều `pnpm build` song song.

### Lane 1 — `@hanoi-wide-areas-and-area-key`
- **OWNS (chỉ được sửa/tạo đúng 21 file sau):**
  - `web/prisma/schema.prisma`
  - `web/prisma/migrations/0011_project_area_key.sql` *(NEW)*
  - `web/scripts/init-local-d1.mjs`
  - `web/scripts/test-d1-readiness.mjs`
  - `web/src/features/projects/areas.ts` *(NEW)*
  - `web/src/features/projects/schemas.ts`
  - `web/src/features/projects/display-limits.ts`
  - `web/src/features/projects/filters.ts`
  - `web/src/features/projects/location.ts`
  - `web/src/server/projects/projects.serialization.ts`
  - `web/src/features/projects/api.server.ts`
  - `web/src/lib/mocks/projects.ts`
  - `web/src/features/projects/components/ProjectsExplorer.tsx`
  - `web/src/features/projects/components/ProjectFilterFields.tsx`
  - `web/src/features/projects/components/ProjectsFilterForm.tsx`
  - `web/src/features/projects/components/ProjectMapLocator.tsx`
  - `web/src/features/home/components/HomeMapPreview.tsx`
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectQualityEditor.tsx`
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/project-metadata.ts`
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/quality/EditorialAndLifestyleSection.tsx`
  - `web/scripts/test-domain-services.ts` *(chỉ sửa `L3203`/`L3209` và append test `SPEC H` cuối file)*
- **MUST NOT TOUCH:**
  - Toàn bộ file ngoài danh sách `OWNS` (`ComparisonTableGroups.tsx`, `ComparisonCashflowRows.tsx`, `SectionHeading.tsx`, `web/package.json`, `web/pnpm-lock.yaml`, mọi assertion legacy `Quảng An`/`Phú Thượng` trong `web/scripts/test-domain-services.ts`).
- **DONE MEANS:**
  - Hoàn tất đầy đủ 7 mục In-Scope tại Mục 2.1, pass toàn bộ cổng kiểm tra Mục 5, ghi báo cáo đầy đủ (`repo-relative` paths + `1-based` line numbers) vào `specs/2026-12-25-hanoi-wide-areas-and-area-key-ssot/report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Chạy trong thư mục `web/`:

```bash
cd web && pnpm prisma:validate && pnpm prisma:generate && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check && pnpm layout:check
```

### Kiểm tra bổ sung bắt buộc
- **Tìm kiếm/đếm dòng trong shell:** Dùng `grep -rn` hoặc `git grep -n`, không mặc định gọi `rg`.
- [ ] **`test-d1-readiness.mjs`:** Pass 100%, xác nhận `0011_project_area_key.sql` chạy sạch trên SQLite và tạo cột `projects.area_key`.
- [ ] **Local D1 sync (nếu có `.sqlite` local):** Chạy `node scripts/init-local-d1.mjs` an toàn idempotent để cập nhật DB dev.
- [ ] **`pnpm layout:check` mặc định:** `60/60` tổ hợp (`10 routes × 3 viewports × 2 themes`) → `LAYOUT_INVARIANTS_OK`.
- [ ] **`verify-layout-invariants.mjs` cho 5 route targeted (`30/30` tổ hợp → `LAYOUT_INVARIANTS_OK`):**
  - `/`
  - `/projects`
  - `/projects?area=T%C3%A2y%20H%E1%BB%93`
  - `/projects?area=Thanh%20Xu%C3%A2n`
  - `/projects?area=Starlake%20T%C3%A2y%20H%E1%BB%93%20T%C3%A2y&area=Thanh%20Xu%C3%A2n`

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

- [ ] **Không xóa hoặc làm yếu assertion cũ:** Chỉ sửa đúng 2 assertion giới hạn `areas.max` (`L3203`, `L3209`) theo số khu vực mới `18`; giữ nguyên mọi test legacy `Quảng An`/`Phú Thượng`; append test suite `SPEC H` cuối `web/scripts/test-domain-services.ts`.
- [ ] **Không thêm `.skip` / `.todo` / `if (false)` / `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any`.**
- [ ] **Không thêm `rounded-full` trên chip/nút hoặc `text-white` cứng trên `bg-tlc-pine`.**
- [ ] **Không sửa ngoài `OWNS`** (trừ `specs/2026-12-25-hanoi-wide-areas-and-area-key-ssot/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi path, `wc -l`, line range và log lệnh trong `report.md` trích từ kết quả thật.

---

## 7. Prompt bàn giao sang Antigravity App

```text
/run-spec specs/2026-12-25-hanoi-wide-areas-and-area-key-ssot/spec.md
Thực thi theo chế độ Orchestrator (Neon planner + Helium executor) trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH (giữ nguyên tương thích ngược URL cũ Quảng An/Phú Thượng và dự án cũ areaKey = null), chạy đủ pnpm prisma:validate && pnpm prisma:generate + bộ lệnh kiểm tra + pnpm layout:check (60/60 mặc định + 30/30 targeted gồm /, /projects, Tây Hồ, Thanh Xuân, đa vùng Starlake + Thanh Xuân) trong web/ và ghi đầy đủ bằng chứng vào specs/2026-12-25-hanoi-wide-areas-and-area-key-ssot/report.md.
```
