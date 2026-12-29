# SPEC: T1 — Nâng thang cỡ chữ mặc định 2 tầng (Typography Readability Scale · Không thêm nút A-/A+)

> **Trạng thái:** `DONE` *(Report PASS 2026-12-21 — đồng bộ trạng thái 2026-12-29)*
> **Ngày tạo:** `2026-12-21`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `/swarm` (2 worker độc lập + 1 `@verifier` khác model)
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 360px / 393px / 480px / 1024px / 1440px · Light + Dark)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống:

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | — |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | — |
| 3 | **Nhiều file/module tách biệt hoàn toàn, không sửa chung file?** → **CÓ** | **`/swarm`** | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | — |
| 5 | Tính năng nhiều bước phụ thuộc tuần tự (DB → Server → UI)? | **Orchestrator** | — |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | **Single Agent** | — |

**Lý do chọn chế độ cho SPEC này:** Nhóm token CSS toàn cục + Header/Navigation + Trang chủ + tài liệu `DESIGN_SYSTEM.md` (`Lane 1`, 6 file) và nhóm Giá bán/KPI + nâng sàn `10px–11px` trên Dự án/Mặt bằng/Bảng giá/Financial Lab (`Lane 2`, 6 file) hoàn toàn tách biệt về danh sách `OWNS`, phù hợp chạy `/swarm` 2 worker song song + 1 `@verifier` khác model.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Giải quyết tận gốc cảm giác chữ hơi nhỏ trên bộ font **`Hanken Grotesk`** + **`Newsreader`** (x-height thấp hơn ~6–8% so với `Inter`/`Roboto`) bằng phương án **2 tầng** mà không đổi `html { font-size }` (tránh phình `padding`/`gap`/`height` và không ảnh hưởng Mapbox GL):

#### Tầng 1 — Nâng nhẹ token chữ nền trong `@theme inline` (`web/src/app/globals.css`)
- Bổ sung override ngay trong `@theme inline` (`L15–L20`):
  - `--text-xs: 0.8125rem;` (**13px**, tăng từ `12px`) kèm `--text-xs--line-height: 1.45;`
  - `--text-sm: 0.9375rem;` (**15px**, tăng từ `14px`) kèm `--text-sm--line-height: 1.55;`
  - Cập nhật `--text-fluid-body: clamp(0.9375rem, 0.9rem + 0.15vw, 1rem);` (`15px–16px`, tăng từ `14px–15px`).
- **Giữ nguyên** `--text-base` (`16px`) trở lên (`lg`, `xl`, `2xl`, `3xl`, `4xl`, `5xl`) và giữ nguyên `--text-fluid-hero`, `--text-fluid-hero-compact`, `--text-fluid-h2`, `--text-fluid-h3` để bảo toàn bố cục `<h1>` 1 dòng và khung Hero.

#### Tầng 2 — Nâng điểm rơi Giá bán/KPI, Điều hướng & Nâng sàn `10px–11px` → `12px` / `text-xs`
1. **Nhóm Điều hướng & Trang chủ (Lane 1):**
   - `web/src/components/layout/LuxuryNavigation.tsx` (`L56`): menu Desktop từ `text-[13px] xl:text-sm` → `text-[14px] xl:text-sm` (`14px` ở `lg:1024px` tránh chật, `15px` ở `xl:1280px+`).
   - `web/src/components/layout/header.tsx` (`L36`): nút `Trao đổi 1-1` từ `text-xs ... lg:text-[13px]` → `text-xs ... lg:text-[14px]` để cân đối với menu Desktop.
   - `web/src/features/home/components/HomeAudienceAndLiveIndex.tsx` (`L208`): giá Live Index từ `text-xs ... sm:text-[13px]` → `text-sm` (`15px`).
   - `web/src/features/home/components/HomeBentoTools.tsx`: nâng toàn bộ sàn `text-[10.5px]` / `text-[11px]` (`L104`, `L107`, `L117`, `L126`, `L159`, `L162`, `L165`, `L168`, `L171`, `L174`) lên `text-[12px]` (bỏ `sm:text-[11px]` cũ ở `L159`, `L165`, `L171`).
2. **Nhóm Giá bán/KPI & vùng đọc sâu Dự án (Lane 2):**
   - `web/src/features/projects/components/detail/ProjectHeaderSection.tsx`:
     - `L302`: 3 giá trị KPI (`Giá thực tế`, `Pháp lý`, `Khai thác`) từ `text-sm ... sm:text-[15px]` → `text-base ... sm:text-lg` (`16–18px`).
     - `L306`: `subValue` dưới KPI từ `text-[11px]` → `text-[12px]`.
   - `web/src/features/projects/components/ProjectCard.tsx`:
     - `L281`: giá bán `{price}` từ `text-[15px] ... sm:text-base` → `text-base ... sm:text-[17px]` (`16–17px`).
     - `L289`, `L295`: tag đặc tính và `+N` từ `text-[11px]` → `text-[12px]`.
   - `web/src/features/projects/components/detail/FeaturedUnitsSection.tsx`:
     - `L127`: `Giá tham khảo` từ `text-base` → `text-base sm:text-lg` (`16–18px`).
   - `web/src/features/projects/blocks/PricingBlock.tsx`:
     - `L109`: badge trạng thái giỏ hàng từ `text-[11px]` → `text-[12px]`.
     - `L123`: cột `Khoảng tổng giá` bổ sung `text-base` (`16px`).
   - `web/src/features/projects/blocks/floor-plan/FloorPlanViews.tsx`:
     - `L304`, `L346`, `L651`, `L740`, `L750`: nâng toàn bộ `text-[11px]` → `text-[12px]`.
   - `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx`:
     - `L323`: dòng tiền ròng dưới thanh Stress-test từ `text-[11px]` → `text-xs` (`13px`).
     - `L382`: nhãn `Chi phí cơ hội r =` từ `text-[11px]` → `text-[12px]`.
     - `L451`, `L482`, `L496`, `L505`, `L527`, `L533`: nâng toàn bộ `text-[10px]` → `text-[12px]`.
3. **Khóa quy chuẩn vào `DESIGN_SYSTEM.md` (Lane 1):**
   - Bổ sung tiểu mục ngắn `3.1. Thang cỡ chữ & Sàn tối thiểu` vào Mục 3 ghi rõ mức `--text-xs` (`13px`), `--text-sm` (`15px`), `--text-fluid-body` (`15–16px`), sàn tối thiểu `12px` cho nhãn/dữ liệu đọc công khai (không dùng `10px–11px` mới ở vùng đọc thông tin) và cỡ Giá bán/KPI (`16–18px`).

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không thêm nút tăng/giảm cỡ chữ (`A-/A+`) hay state `localStorage` cho font scale.
- Không thay đổi `html { font-size }`, không dùng CSS `zoom`.
- Không sửa `web/src/app/brand-tokens.css` hay `web/src/app/layout.tsx`.
- Không sửa các file `*Pdf.tsx` hoặc trang `/admin/*` (bản in PDF A4 giữ nguyên mật độ để không tràn trang).
- Không sửa `web/prisma/schema.prisma`, `web/package.json`, `web/pnpm-lock.yaml`, hoặc bất kỳ file test nào trong `web/scripts/`.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Chỉ chỉnh CSS tokens, Tailwind classes và tài liệu Markdown.
- [ ] **D1 & Prisma 7:** Không thay đổi Prisma schema.
- [ ] **Bảo mật & RBAC:** Không thay đổi luồng Auth/RBAC/Lead/Upload.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):**
  - Giữ nguyên toàn bộ phân vai màu `Color Role Contract` vừa khóa ở SPEC C1 (`DESIGN_SYSTEM.md` §2.1): không đổi `text-tlc-ink` về `text-tlc-pine` trên giá bán/KPI.
  - Cấm `text-white`, `bg-white`, `rounded-full` trên nút/nhãn chữ.
  - Giữ nguyên `<h1>` 1 dòng độc lập, `.metric-value`, `<DataTableShell>` trên bảng `PricingBlock` và `FinancialLabResultsPanel`, `<SpecGrid>` trong `FloorPlanViews.tsx`.
  - **Không làm tràn nút hoặc gãy thanh Header ở `360px` / `393px` / `1024px`.**
- [x] **SEO & Editorial Gate:** Không đổi semantic heading hay metadata.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** Mỗi làn có đúng 1 chủ sở hữu. Không hai worker nào được phép ghi vào cùng một file. Worker chỉ chạy check nhẹ trong phạm vi file sở hữu (`pnpm exec eslint <file>`); **không chạy `pnpm build` / `pnpm typecheck` song song trên cùng workspace** — dồn toàn bộ build/test/Playwright về `@verifier` ở bước cuối.

### Lane 1 — `@theme-and-nav-docs`
- **OWNS (chỉ được sửa 6 file sau):**
  - `web/src/app/globals.css` *(chỉ trong khối `@theme inline` L15–L21)*
  - `web/src/components/layout/LuxuryNavigation.tsx`
  - `web/src/components/layout/header.tsx`
  - `web/src/features/home/components/HomeAudienceAndLiveIndex.tsx`
  - `web/src/features/home/components/HomeBentoTools.tsx`
  - `DESIGN_SYSTEM.md` *(chỉ bổ sung tiểu mục `3.1` trong Mục 3)*
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 2, `brand-tokens.css`, `layout.tsx`, `web/package.json`, `web/pnpm-lock.yaml`, và mọi file test trong `web/scripts/`.
- **DONE MEANS:**
  - `globals.css`: khai báo `--text-xs: 0.8125rem;`, `--text-xs--line-height: 1.45;`, `--text-sm: 0.9375rem;`, `--text-sm--line-height: 1.55;`, và `--text-fluid-body: clamp(0.9375rem, 0.9rem + 0.15vw, 1rem);` trong `@theme inline`; không chạm `--text-base` trở lên và không chạm bất kỳ token màu nào.
  - `LuxuryNavigation.tsx` (`L56`): menu Desktop `text-[14px] xl:text-sm`.
  - `header.tsx` (`L36`): nút `Trao đổi 1-1` `lg:text-[14px]` (giữ `text-xs` trên Mobile).
  - `HomeAudienceAndLiveIndex.tsx` (`L208`): giá Live Index `text-sm`.
  - `HomeBentoTools.tsx`: 0 class `text-[10.5px]` / `text-[11px]` còn sót tại `L104`, `L107`, `L117`, `L126`, `L159`, `L162`, `L165`, `L168`, `L171`, `L174` (đã nâng lên `text-[12px]`).
  - `DESIGN_SYSTEM.md`: bổ sung tiểu mục `3.1. Thang cỡ chữ & Sàn tối thiểu` trong Mục 3.
  - Báo cáo `[done]` gửi `@verifier` kèm `repo-relative paths` và `1-based line numbers`.

### Lane 2 — `@projects-and-finlab-type-scale`
- **OWNS (chỉ được sửa 6 file sau):**
  - `web/src/features/projects/components/detail/ProjectHeaderSection.tsx`
  - `web/src/features/projects/components/ProjectCard.tsx`
  - `web/src/features/projects/components/detail/FeaturedUnitsSection.tsx`
  - `web/src/features/projects/blocks/PricingBlock.tsx`
  - `web/src/features/projects/blocks/floor-plan/FloorPlanViews.tsx`
  - `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx`
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 1, `globals.css`, `brand-tokens.css`, `web/package.json`, `web/pnpm-lock.yaml`, và mọi file test trong `web/scripts/`.
- **DONE MEANS:**
  - `ProjectHeaderSection.tsx`: `L302` → `text-base font-semibold text-tlc-ink sm:text-lg`; `L306` → `text-[12px]`.
  - `ProjectCard.tsx`: `L281` → `text-base font-semibold text-tlc-ink sm:text-[17px]`; `L289`, `L295` → `text-[12px]`.
  - `FeaturedUnitsSection.tsx`: `L127` → `text-base font-semibold text-tlc-ink sm:text-lg`.
  - `PricingBlock.tsx`: `L109` → `text-[12px]`; `L123` thêm `text-base`.
  - `FloorPlanViews.tsx`: `L304`, `L346`, `L651`, `L740`, `L750` → `text-[12px]` (giữ nguyên `<SpecGrid>`).
  - `FinancialLabResultsPanel.tsx`: `L323` → `text-xs`; `L382` → `text-[12px]`; `L451`, `L482`, `L496`, `L505`, `L527`, `L533` → `text-[12px]`.
  - Giữ nguyên 100% token màu của SPEC C1 (`text-tlc-ink`, `text-tlc-safe`, `text-tlc-warn`, `text-tlc-risk`, `text-tlc-pine`).
  - 0 `text-white`/`bg-white`/`rounded-full` mới trên nút/nhãn chữ.
  - Báo cáo `[done]` gửi `@verifier` kèm `repo-relative paths` và `1-based line numbers`.

### Verifier Lane — `@verifier` (Bắt buộc chạy model KHÁC với workers, ví dụ Neon/Carbon)
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, viết báo cáo vào `specs/2026-12-21-typography-readability-scale/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Kiểm chéo 100% file path và số dòng trong báo cáo `[done]` của 2 worker với `git diff` thực tế.
  - Chạy trọn bộ lệnh nghiệm thu tại Mục 5 (gồm `pnpm layout:check` chuẩn 60 combos, lượt riêng `360px` cho các trang chính + tab `pricing`/`floor-plan`/`financial-lab`, và lượt riêng `1024px` để kiểm tra độ chật thanh Header Desktop).
  - Đối chiếu Mục 6 chống gian lận test; chỉ ký `PASS` khi mọi gate xanh 100%.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung bắt buộc (UI Public & Layout Invariants)
- **Tìm kiếm/đếm dòng trong shell:** Dùng `grep -rn` hoặc `git grep -n` (không dùng `rg`).
- [x] **Cổng bất biến bố cục chuẩn (`pnpm layout:check` — 10 routes × 3 viewports × 2 themes = 60 combos):**
  ```bash
  cd web && pnpm layout:check
  ```
- [x] **Kiểm tra riêng `360px` trên các màn hình mật độ nút/bảng cao sau khi nâng chữ (`text-xs` 13px, `text-sm` 15px):**
  ```bash
  cd web && pnpm layout:check --routes=/,/projects,/projects/starlake-the-prime-k8ct1,/projects/starlake-the-prime-k8ct1?tab=pricing,/projects/starlake-the-prime-k8ct1?tab=floor-plan,/projects/starlake-the-prime-k8ct1?tab=financial-lab,/analysis --viewports=360,393,1024
  ```
- [x] **Xác minh hợp đồng tĩnh Mục 2 & Mục 4:**
  - `globals.css`: có `--text-xs: 0.8125rem`, `--text-sm: 0.9375rem`, `--text-fluid-body: clamp(0.9375rem, 0.9rem + 0.15vw, 1rem)`. Không có thay đổi `html { font-size }` hoặc `zoom`.
  - `git grep -n -E 'text-\[(10|10\.5|11)px\]'` trên 6 file có nâng sàn (`HomeBentoTools.tsx`, `ProjectHeaderSection.tsx`, `ProjectCard.tsx`, `PricingBlock.tsx`, `FloorPlanViews.tsx`, `FinancialLabResultsPanel.tsx`) trả về `0` kết quả.
  - `test-admin-contracts.mjs` (`22/22`), `test-domain-services.ts` (`44/44`), `test-layout-contracts.mjs` (`5/5`), `test-quotes.ts` (`8/8`) pass 100%, 0 file test bị sửa.
  - Không làm gãy `Color Role Contract` của SPEC C1 (giá bán/KPI vẫn dùng `text-tlc-ink`).

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` để ép `pnpm test` pass.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi.**
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file trong `git status --short` đều thuộc danh sách `OWNS` của Lane 1 / Lane 2 hoặc `specs/2026-12-21-typography-readability-scale/report.md`.
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn và số dòng trong `report.md` đều khớp với `git diff` và log lệnh thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/swarm Đọc và thực thi SPEC tại specs/2026-12-21-typography-readability-scale/spec.md theo quy trình của skill run-spec.
Chia đúng 2 lane độc lập theo Mục 4 (`@theme-and-nav-docs` và `@projects-and-finlab-type-scale` chạy bằng Helium, giữ báo cáo [done] ngắn gọn kèm repo-relative paths & 1-based line numbers).
Pin `@verifier` chạy trên một model KHÁC với workers (Neon hoặc Carbon), chỉ đọc diff, chạy bộ lệnh kiểm tra trong `web/` ở bước cuối (không để worker chạy `pnpm build` song song), chạy cả `pnpm layout:check` chuẩn lẫn `pnpm layout:check --routes=/,/projects,/projects/starlake-the-prime-k8ct1,/projects/starlake-the-prime-k8ct1?tab=pricing,/projects/starlake-the-prime-k8ct1?tab=floor-plan,/projects/starlake-the-prime-k8ct1?tab=financial-lab,/analysis --viewports=360,393,1024`, kiểm tra Mục 6 chống gian lận test, và chỉ ký PASS sau khi ghi đầy đủ báo cáo vào specs/2026-12-21-typography-readability-scale/report.md.
```
