# SPEC E: Nâng cấp Hệ thống Nhãn 4 Trục (16 Preset + Thẻ Tùy Chỉnh) & Đồng bộ Bộ lọc / Mock / Test

> **Trạng thái:** `DONE` *(Đã hoàn tất, verify PASS — xem `report.md`)*
> **Ngày tạo:** `2026-12-25`
> **Người lập SPEC (Architect):** Gemini (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 60/60 mặc định + 18/18 targeted: projects?tag=..., compare 2 dự án, compare 3 dự án · 393px / 480px / 1440px · Light + Dark)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống:

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (Tags SSOT → Schema → Explorer → Mocks → Tests)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | Single Agent | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Thay đổi phụ thuộc tuần tự từ nguồn sự thật `tags.ts` → Zod validation `schemas.ts` → UI quick chips `ProjectsExplorer.tsx` → dữ liệu mock `mocks/projects.ts` → unit tests `test-domain-services.ts`. Chạy **Orchestrator (Neon + Helium)** đảm bảo không lệch số lượng preset, giữ nguyên thẻ tùy chỉnh và không vỡ contract test.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Nâng cấp hệ thống nhãn dự án theo hướng **khách quan, kiểm chứng được, không phân biệt đẳng cấp khách hàng**, phục vụ đồng thời cả tệp ở thực 3–8 tỷ tại Hà Nội và tệp Tây Hồ 10–50+ tỷ, **nhưng vẫn giữ nguyên thẻ tùy chỉnh (custom tag)**:
- Bỏ các nhãn cảm tính / trùng lặp trục lọc (`Hạng sang`, `Siêu sang`, `Biệt thự di sản`, `Ven hồ Tây`, `Phù hợp gia đình đa thế hệ`) khỏi preset.
- Mở rộng lên **16 nhãn preset chia 4 trục** trong `web/src/features/projects/tags.ts`.
- Giữ cơ chế nhập **thẻ tùy chỉnh (custom tag)** (`MAX_PROJECT_TAGS = 6`, `MAX_PROJECT_TAG_LENGTH = 48`, khử trùng theo `normalizeProjectTagKey`, `matchesProjectTag` vẫn khớp cả preset lẫn custom tag).
- Khử hardcode `12` và `QUICK_LIFESTYLE_TAGS` cũ để tránh vỡ validation/test/UI.

Chi tiết từng phần:

1. **Nâng cấp nguồn sự thật `web/src/features/projects/tags.ts`:**
   - Mở rộng `PROJECT_LIFESTYLE_TAG_GROUPS` thành **4 trục × 4 nhãn = 16 nhãn preset** (không dùng nhãn phân hạng đẳng cấp kiểu *Bình dân / Trung cấp / Hạng sang / Siêu sang*):
     - `model` — **Mô hình & Riêng tư:** `"Đại đô thị đồng bộ"`, `"Compound khép kín"`, `"Boutique giới hạn"`, `"Thang máy riêng"`
     - `space` — **Không gian & Hạ tầng ở:** `"Mật độ thấp"`, `"View hồ / công viên"`, `"Không gian sống xanh"`, `"Đủ chỗ đỗ ô tô"`
     - `connectivity` — **Cộng đồng & Kết nối:** `"Cộng đồng Expat"`, `"Gần trường quốc tế"`, `"Gần tuyến Metro"`, `"Tiện ích sinh hoạt đủ"`
     - `ownership` — **Công năng sở hữu:** `"Tối ưu ở thực"`, `"Gia đình đa thế hệ"`, `"Dễ cho thuê"`, `"Tích sản lõi nội đô"`
   - Export thêm `QUICK_PROJECT_LIFESTYLE_TAGS` (mảng `readonly string[]` gồm 8 nhãn cầu nối/ưu tiên dùng cho chip lọc nhanh trên `/projects`: `"Đại đô thị đồng bộ"`, `"Mật độ thấp"`, `"Đủ chỗ đỗ ô tô"`, `"Gần tuyến Metro"`, `"Không gian sống xanh"`, `"Compound khép kín"`, `"Cộng đồng Expat"`, `"Dễ cho thuê"`).
   - Giữ nguyên `MAX_PROJECT_TAGS = 6`, `MAX_PROJECT_TAG_LENGTH = 48`, `normalizeProjectTagKey`, `normalizeProjectTags`, `matchesProjectTag` để **thẻ tùy chỉnh tiếp tục được lưu, khử trùng và khớp lọc bình thường**.

2. **Cập nhật giới hạn mảng `tags` trong `web/src/features/projects/schemas.ts`:**
   - Import `PRESET_PROJECT_LIFESTYLE_TAGS` từ `@/features/projects/tags`.
   - Tại `projectListQuerySchema` (`tags`), đổi `.max(12)` sang **`.max(PRESET_PROJECT_LIFESTYLE_TAGS.length)`** để không chặn truy vấn khi mở rộng preset lên 16 nhãn, đồng thời vẫn cho phép lọc theo custom tag qua `?tag=` / `?tags=`.

3. **Đồng bộ chip lọc nhanh tại `web/src/features/projects/components/ProjectsExplorer.tsx`:**
   - Thay mảng hardcode `QUICK_LIFESTYLE_TAGS` cũ bằng import `QUICK_PROJECT_LIFESTYLE_TAGS` từ `@/features/projects/tags` (1 nguồn sự thật duy nhất).

4. **Cập nhật dữ liệu mock tại `web/src/lib/mocks/projects.ts`:**
   - Thay các nhãn cũ (`Hạng sang`, `Siêu sang`, `Biệt thự di sản`, `Ven hồ Tây`, `Phù hợp gia đình đa thế hệ`) trên các dự án mock bằng bộ 16 nhãn mới (giữ tối đa 6 nhãn/dự án, có thể kèm ví dụ custom tag hợp lệ nếu cần, bảo đảm các test lọc/tìm kiếm/so sánh hoạt động đúng).
   - **Không** sửa `web/src/lib/mocks/insights.ts` hay `web/src/lib/mocks/project-blocks.ts`.

5. **Cập nhật & bổ sung Unit Tests tại `web/scripts/test-domain-services.ts`:**
   - Cập nhật assertion số lượng preset từ `12` sang `16` (khớp thay đổi nghiệp vụ có chủ đích).
   - Giữ nguyên các test fixture kiểm tra chuẩn hóa/khử trùng/AND matching/pin-to-front.
   - **Append thêm 1 test mới cuối file** kiểm chứng:
     - `projectListQuerySchema.safeParse({ tags: [...PRESET_PROJECT_LIFESTYLE_TAGS] }).success === true` (16 nhãn).
     - `normalizeProjectTags` & `matchesProjectTag` vẫn giữ và khớp **thẻ tùy chỉnh** (ví dụ `"Sảnh thang máy riêng"`, khử trùng không phân biệt hoa/thường với preset, giới hạn `MAX_PROJECT_TAGS = 6`).

6. **Đồng bộ fallback cắt mảng URL tại `web/src/app/(public)/projects/page.tsx`:**
   - Truyền tham số `maxItems` cho `parseMultiParam` (`12` cho `activeAreas`, `PRESET_PROJECT_LIFESTYLE_TAGS.length` cho `activeTags`) thay cho `normalized.slice(0, 12)` hardcode, để khớp 100% với `projectListQuerySchema`.

7. **Giữ điểm nhấn màu Architectural Bronze 2 sắc độ trên bảng so sánh tại `web/src/features/projects/components/compare/ComparisonTagsRow.tsx` (Phương án 1):**
   - Giữ nguyên 100% màu sắc cũ tại `ProjectDetailTagList`, chip `Nhu cầu` trên `/projects` và `ProjectCard`.
   - Trên hàng `Định vị & Đặc trưng` của `/projects/compare`:
     - Nhãn **khác biệt riêng** (`distinctive`, đứng trước): Bronze đậm nổi bật (`border-tlc-bronze-active-border bg-tlc-bronze-active-bg font-medium text-tlc-bronze`).
     - Nhãn **điểm chung** (`shared`, đứng sau): Bronze dịu (`border-tlc-bronze-border bg-tlc-bronze-tint font-normal text-tlc-bronze`).

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không tạo SQL migration hay thay đổi `web/prisma/schema.prisma`.
- Không sửa `LifestyleTagSelector.tsx` / `ProjectQualityEditor.tsx` (trừ khi cần cho contract test — hiện đã đọc động từ `PROJECT_LIFESTYLE_TAG_GROUPS` và vẫn giữ ô nhập thẻ tùy chỉnh).
- Không sửa `web/src/lib/mocks/insights.ts`, `web/src/lib/mocks/project-blocks.ts`, `web/package.json`, `web/pnpm-lock.yaml`.
- Không xóa/làm yếu các test contract cũ ngoài dòng đổi `12 -> 16` đã nêu ở Mục 2.1.5.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs`/`eval`/`new Function`; không value-import `@/server/` trong Client Components.
- [ ] **D1 & Prisma 7:** Không thay đổi schema hay migration SQL (cột `tags` dạng `Json` giữ tương thích ngược với dữ liệu cũ trong D1).
- [x] **UI Editorial v4 & Layout v5:** Giữ `0` chuỗi `zalo` trên các file UI thuộc `OWNS`; không dùng `rounded-full` trên nút/badge mới; không dùng `text-white` cứng trên `bg-tlc-pine`.
- [x] **Tương thích ngược thẻ tùy chỉnh:** Không chặn custom tag ở `normalizeProjectTags` hay `matchesProjectTag`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Chế độ:** 1 làn tuần tự (`Orchestrator`: Planner `Neon` + Executor `Helium`). Không chạy nhiều `pnpm build` song song.

### Lane 1 — `@tags-taxonomy-orchestrator`
- **OWNS (chỉ được sửa các file sau):**
  - `web/src/features/projects/tags.ts`
  - `web/src/features/projects/schemas.ts`
  - `web/src/app/(public)/projects/page.tsx`
  - `web/src/features/projects/components/ProjectsExplorer.tsx`
  - `web/src/features/projects/components/compare/ComparisonTagsRow.tsx`
  - `web/src/lib/mocks/projects.ts`
  - `web/scripts/test-domain-services.ts`
- **MUST NOT TOUCH:**
  - Toàn bộ file ngoài danh sách `OWNS` (đặc biệt `web/prisma/**`, `web/src/lib/mocks/insights.ts`, `web/src/lib/mocks/project-blocks.ts`, `web/package.json`, `web/pnpm-lock.yaml`).
- **DONE MEANS:**
  - Hoàn tất đầy đủ 5 mục In-Scope tại Mục 2.1, pass toàn bộ cổng kiểm tra Mục 5, ghi báo cáo đầy đủ (`repo-relative` paths + `1-based` line numbers) vào `specs/2026-12-25-project-tags-16-axes-and-custom-tags/report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check && pnpm layout:check
```

### Kiểm tra bổ sung bắt buộc
- [ ] **`test-domain-services.ts`:** `PRESET_PROJECT_LIFESTYLE_TAGS.length === 16`, `projectListQuerySchema` chấp nhận đủ 16 preset, và custom tag được chuẩn hóa/khớp lọc đúng.
- [ ] **`test-admin-contracts.mjs` & `test-export-contracts.mjs`:** Pass 100%.
- [ ] **`pnpm layout:check` mặc định:** `60/60` tổ hợp (`10 routes × 3 viewports × 2 themes`) → `LAYOUT_INVARIANTS_OK`.
- [ ] **`verify-layout-invariants.mjs` cho 3 route targeted (`18/18` tổ hợp → `LAYOUT_INVARIANTS_OK`):**
  - `/projects?tag=%C4%90%E1%BB%A7%20ch%E1%BB%97%20%C4%91%E1%BB%97%20%C3%B4%20t%C3%B4`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake%2Cbiet-thu-ciputra-khu-k-t`

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

- [ ] **Không bỏ test cũ:** Chỉ sửa assertion số lượng `12 -> 16` tương ứng với nâng cấp preset có chủ đích; append test custom tag mới ở cuối `test-domain-services.ts`.
- [ ] **Không thêm `.skip` / `.todo` / `if (false)` / `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any`.**
- [ ] **Không sửa ngoài `OWNS`** (trừ `specs/2026-12-25-project-tags-16-axes-and-custom-tags/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi path, `wc -l`, line range và log lệnh trong `report.md` trích từ kết quả thật.

---

## 7. Prompt bàn giao sang Antigravity App

```text
/run-spec specs/2026-12-25-project-tags-16-axes-and-custom-tags/spec.md
Thực thi theo chế độ Orchestrator (Neon planner + Helium executor) trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH, giữ nguyên cơ chế thẻ tùy chỉnh (custom tag), chạy đủ bộ lệnh kiểm tra + pnpm layout:check (60/60 mặc định + 18/18 targeted) trong web/ và ghi đầy đủ bằng chứng vào specs/2026-12-25-project-tags-16-axes-and-custom-tags/report.md.
```
