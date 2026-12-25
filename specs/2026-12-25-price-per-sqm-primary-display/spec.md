# SPEC G: Tách nổi bật Đơn giá `/m²` cho Chung cư trên `ProjectCard`, `ProjectHeaderSection` & Live Index Trang chủ

> **Trạng thái:** `DONE` *(Đã hoàn tất, verify PASS — xem `report.md`)*
> **Ngày tạo:** `2026-12-25`
> **Người lập SPEC (Architect):** Gemini (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 60/60 mặc định + 24/24 targeted: /, /projects, /projects/starlake-the-prime-k8ct1, /projects/biet-thu-ciputra-khu-k-t · 393px / 480px / 1440px · Light + Dark)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống:

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (Helper thuần → 3 bề mặt Public + 1 gợi ý Admin → Tests)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | Single Agent | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Helper thuần `price-display.ts` là đầu vào chung cho `ProjectCard.tsx`, `ProjectHeaderSection.tsx`, `HomeAudienceAndLiveIndex.tsx` và bộ test `test-domain-services.ts`. Chạy **Orchestrator (Neon + Helium)** đảm bảo nhất quán hiển thị giữa 3 bề mặt và giữ nguyên `subgrid` của thẻ dự án.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Giải quyết tình trạng đơn giá `(tr/m²)` trong ngoặc bị cắt `...` trên thẻ dự án và biên độ tổng giá Studio → Penthouse gây nhiễu nhận thức người mua:
- Với **Chung cư (`APARTMENT`)**: đưa **Đơn giá `/m²`** lên làm chỉ số chính nổi bật, **Tổng giá phổ thông** nằm ngay dòng phụ gọn (không bao giờ cắt mất `/m²`).
- Với **Biệt thự / Thấp tầng (`LOW_RISE`)**: giữ nguyên **Tổng giá trị tài sản** làm chỉ số chính và phần ghi chú trong ngoặc (`Đất + Xây · Sổ đỏ từng lô`) làm dòng phụ.
- Bổ sung hướng dẫn biên tập ngắn ngay trong Admin để nhập `minPriceBillion`/`maxPriceBillion` theo rổ căn phổ thông (loại trừ ngoại lệ Penthouse / Sky Villa).

Chi tiết 6 hạng mục:

1. **Tạo module domain thuần `web/src/features/projects/price-display.ts` *(NEW — không phụ thuộc React, không đổi DB)*:**
   - Export:
     ```ts
     export interface ProjectPriceDisplay {
       primary: string;
       secondary: string | null;
       isPerSqmPrimary: boolean;
     }

     export function resolveProjectPriceDisplay(input: {
       priceRange: string | null | undefined;
       productType?: ProjectProductType | null;
       fallback?: string;
     }): ProjectPriceDisplay
     ```
   - Quy tắc tách & chuẩn hóa:
     - Nếu `priceRange` rỗng/chỉ khoảng trắng → `{ primary: fallback, secondary: null, isPerSqmPrimary: false }` (mặc định `fallback = "Đang cập nhật"`).
     - Tách chuỗi thành `base` và `paren` tùy chọn bằng `/^(.*?)\s*\(([^()]+)\)\s*$/`.
     - Nhận diện đơn giá theo diện tích bằng `/m²|m2/i` hoặc `/\b(?:tr|triệu)\s*\/\s*m/i`.
     - Chuẩn hóa phần đơn giá: thay `triệu/m²` (hoặc `triệu/m2`) → `tr/m²`, viết hoa `"từ "` đầu chuỗi → `"Từ "`.
     - Khi `productType === "LOW_RISE"`: giữ `{ primary: base, secondary: paren, isPerSqmPrimary: false }`.
     - Khi `productType !== "LOW_RISE"` (`APARTMENT` hoặc chưa đặt):
       - Nếu `paren` là đơn giá `/m²` → `{ primary: normalizePerSqm(paren), secondary: base, isPerSqmPrimary: true }` *(VD: `"16,8 – 37,5 tỷ (187 – 245 tr/m²)"` → primary `"187 – 245 tr/m²"`, secondary `"16,8 – 37,5 tỷ"`)*.
       - Nếu `base` là đơn giá `/m²` → `{ primary: normalizePerSqm(base), secondary: paren, isPerSqmPrimary: true }` *(hỗ trợ cả dạng đảo `"85 – 115 tr/m² (3,2 – 11,5 tỷ)"` và đứng độc lập `"Từ 85 tr/m²"`)*.
       - Nếu không có phần `/m²` nào → `{ primary: base, secondary: paren, isPerSqmPrimary: false }`.
   - Helper định dạng nhãn dòng phụ `formatSecondaryPriceLabel(display: ProjectPriceDisplay): string | null`: nếu `secondary` rỗng trả `null`; nếu `display.isPerSqmPrimary` và `secondary` chưa bắt đầu bằng `"tổng"`/`"từ"` (không phân biệt hoa/thường) thì thêm tiền tố `"Tổng giá: "`, ngược lại giữ nguyên `secondary`.

2. **Cập nhật `web/src/features/projects/components/ProjectCard.tsx`:**
   - Giữ nguyên cấu trúc Track 4 trong `md:row-span-6 md:grid-rows-subgrid`.
   - Dùng `resolveProjectPriceDisplay({ priceRange: price, productType: resolvedProductType, fallback: "Đang cập nhật giá thực tế" })`.
   - Render `primary` (`metric-value truncate font-sans text-base font-semibold text-tlc-ink sm:text-[17px]`) và nếu có `secondaryLabel` thì render dòng phụ gọn ngay dưới (`truncate font-sans text-xs tabular-nums text-tlc-muted`) — đảm bảo đơn giá `/m²` luôn nổi bật và không bị cắt.

3. **Cập nhật `web/src/features/projects/components/detail/ProjectHeaderSection.tsx`:**
   - Dùng `resolveProjectPriceDisplay({ priceRange: project.priceRange, productType: project.productType, fallback: "Đang cập nhật" })` trong `buildKpiCards` (giữ nguyên `splitParentheticalNote` cho `expectedYield`).
   - Khi `APARTMENT` và `priceDisplay.isPerSqmPrimary === true`:
     - `shortLabel: "Đơn giá / m²"`, `label: "Đơn giá thực tế (gồm VAT)"`, `value: priceDisplay.primary`, `subValue: formatSecondaryPriceLabel(priceDisplay)`.
   - Khi `LOW_RISE` hoặc không có `/m²`:
     - Giữ `shortLabel: "Giá thực tế"`, `value: priceDisplay.primary`, `subValue: priceDisplay.secondary`.

4. **Cập nhật `web/src/features/home/components/HomeAudienceAndLiveIndex.tsx`:**
   - Dùng `resolveProjectPriceDisplay` tại cột giá của mục lục 3 dự án cập nhật gần nhất (`recentProjects`): xếp dọc 2 dòng gọn `primary` (`font-sans text-sm font-semibold tabular-nums text-tlc-ink`) và `secondaryLabel` (`text-[11px] tabular-nums text-tlc-muted`, nếu có), căn `md:text-right` để không chèn sang cột pháp lý.

5. **Bổ sung gợi ý biên tập tại `web/src/app/(admin)/admin/projects/[id]/edit/_components/quality/EditorialAndLifestyleSection.tsx`:**
   - Thêm `placeholder` rõ ràng cho ô `priceRange`: `"VD chung cư: 3,2 – 11,5 tỷ (82 – 105 tr/m²) · thấp tầng: 62 – 98 tỷ (Đất + Xây)"`.
   - Thêm 1 dòng ghi chú ngắn dưới `minPriceBillion` / `maxPriceBillion`: nhập theo rổ căn phổ thông (Studio / 1PN–3PN), không lấy ngoại lệ Penthouse / Sky Villa để bộ lọc ngân sách trên `/projects` không bị nhiễu.

6. **Append Unit Tests tại `web/scripts/test-domain-services.ts` *(chỉ append cuối file)*:**
   - Suite `SPEC G: resolveProjectPriceDisplay & formatSecondaryPriceLabel`:
     1. Chung cư chuẩn `"16,8 – 37,5 tỷ (187 – 245 tr/m²)"` → `primary: "187 – 245 tr/m²"`, `secondary: "16,8 – 37,5 tỷ"`, `isPerSqmPrimary: true`, `formatSecondaryPriceLabel` → `"Tổng giá: 16,8 – 37,5 tỷ"`.
     2. Chung cư có chữ `triệu/m²` & `từ` → `"9,5 – 14,2 tỷ (Từ 85 triệu/m²)"` → `primary: "Từ 85 tr/m²"`, `secondary: "9,5 – 14,2 tỷ"`, `isPerSqmPrimary: true`.
     3. Chung cư dạng đảo `"85 – 115 tr/m² (3,2 – 11,5 tỷ)"` → `primary: "85 – 115 tr/m²"`, `secondary: "3,2 – 11,5 tỷ"`, `isPerSqmPrimary: true`.
     4. Chung cư đứng độc lập `"từ 85 tr/m²"` → `primary: "Từ 85 tr/m²"`, `secondary: null`, `isPerSqmPrimary: true`.
     5. Chung cư không có `/m²` (`"Từ 3,2 tỷ"`) → `primary: "Từ 3,2 tỷ"`, `secondary: null`, `isPerSqmPrimary: false`.
     6. Thấp tầng (`LOW_RISE`) kể cả khi trong ngoặc có `/m²` (`"62,0 – 98,0 tỷ (Đất + Xây · ~250 tr/m²)"`) → giữ `primary: "62,0 – 98,0 tỷ"`, `secondary: "Đất + Xây · ~250 tr/m²"`, `isPerSqmPrimary: false`.
     7. `null` / `""` → trả về `fallback`, `secondary: null`, `isPerSqmPrimary: false`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không thay đổi `web/prisma/schema.prisma`, không tạo SQL migration.
- Không thay đổi `ComparisonPricingRows.tsx`, `ComparisonTableGroups.tsx`, `filters.ts`, `schemas.ts`.
- Không thay đổi `web/src/lib/mocks/projects.ts` hay dữ liệu D1 hiện có.
- Không sửa/xóa assertion test cũ trong `web/scripts/**`.
- Không thay đổi `web/package.json`, `web/pnpm-lock.yaml`.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs`/`eval`/`new Function`; không value-import `@/server/` trong Client Components.
- [ ] **D1 & Prisma 7:** Không thay đổi schema hay migration SQL.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** Token `--tlc-*`; giữ `tabular-nums` / `.metric-value` cho số tiền (cấm `.metric-value` trên câu dài); giữ `md:row-span-6 md:grid-rows-subgrid` của `ProjectCard`; cấm `rounded-full` trên nút/tem chữ; cấm `text-white` cứng trên `bg-tlc-pine`.
- [x] **SEO & Hợp đồng miền:** Không làm gãy `isProjectComplete` (`priceRange` gốc giữ nguyên), `CompareTrayContext` vẫn truyền `priceRange` đầy đủ khi nhấn `+ So sánh`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Chế độ:** 1 làn tuần tự (`Orchestrator`: Planner `Neon` + Executor `Helium`). Không chạy nhiều `pnpm build` song song.

### Lane 1 — `@price-per-sqm-display`
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/src/features/projects/price-display.ts` *(NEW)*
  - `web/src/features/projects/components/ProjectCard.tsx`
  - `web/src/features/projects/components/detail/ProjectHeaderSection.tsx`
  - `web/src/features/home/components/HomeAudienceAndLiveIndex.tsx`
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/quality/EditorialAndLifestyleSection.tsx`
  - `web/scripts/test-domain-services.ts` *(chỉ append test mới cuối file)*
- **MUST NOT TOUCH:**
  - Toàn bộ file ngoài danh sách `OWNS` (`web/prisma/**`, `ComparisonPricingRows.tsx`, `ComparisonTableGroups.tsx`, `filters.ts`, `schemas.ts`, `web/package.json`, `web/pnpm-lock.yaml`, mọi assertion cũ trong `web/scripts/**`).
- **DONE MEANS:**
  - Hoàn tất đầy đủ 6 hạng mục tại Mục 2.1, pass toàn bộ cổng kiểm tra Mục 5, ghi báo cáo đầy đủ (`repo-relative` paths + `1-based` line numbers) vào `specs/2026-12-25-price-per-sqm-primary-display/report.md`.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check && pnpm layout:check
```

### Kiểm tra bổ sung bắt buộc
- **Tìm kiếm/đếm dòng trong shell:** Dùng `grep -rn` hoặc `git grep -n`, không mặc định gọi `rg`.
- [ ] **`pnpm layout:check` mặc định:** `60/60` tổ hợp (`10 routes × 3 viewports × 2 themes`) → `LAYOUT_INVARIANTS_OK`.
- [ ] **`verify-layout-invariants.mjs` cho 4 route targeted (`24/24` tổ hợp → `LAYOUT_INVARIANTS_OK`):**
  - `/`
  - `/projects`
  - `/projects/starlake-the-prime-k8ct1` *(kiểm chứng header `APARTMENT` → `Đơn giá / m²`)*
  - `/projects/biet-thu-ciputra-khu-k-t` *(kiểm chứng header `LOW_RISE` → `Giá thực tế`)*
- [ ] **`test-domain-services.ts`:** Pass toàn bộ 7 ca biên của `resolveProjectPriceDisplay` & `formatSecondaryPriceLabel`.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

- [ ] **Không xóa hoặc làm yếu assertion cũ:** Chỉ append test suite `SPEC G` vào cuối `web/scripts/test-domain-services.ts`.
- [ ] **Không thêm `.skip` / `.todo` / `if (false)` / `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any`.**
- [ ] **Không thêm `rounded-full` trên nút/badge hoặc `text-white` cứng trên `bg-tlc-pine`.**
- [ ] **Không sửa ngoài `OWNS`** (trừ `specs/2026-12-25-price-per-sqm-primary-display/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi path, `wc -l`, line range và log lệnh trong `report.md` trích từ kết quả thật.

---

## 7. Prompt bàn giao sang Antigravity App

```text
/run-spec specs/2026-12-25-price-per-sqm-primary-display/spec.md
Thực thi theo chế độ Orchestrator (Neon planner + Helium executor) trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH (giữ nguyên subgrid của ProjectCard và giá gốc cho LOW_RISE + CompareTrayContext), chạy đủ bộ lệnh kiểm tra + pnpm layout:check (60/60 mặc định + 24/24 targeted gồm /, /projects, /projects/starlake-the-prime-k8ct1, /projects/biet-thu-ciputra-khu-k-t) trong web/ và ghi đầy đủ bằng chứng vào specs/2026-12-25-price-per-sqm-primary-display/report.md.
```
