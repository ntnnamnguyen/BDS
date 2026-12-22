# EXECUTION REPORT: P4 — Tái cấu trúc Trang Chi tiết Dự án (Hero tinh gọn, Xóa khoảng trống 2/3–1/3 & Thẻ Căn hộ nổi bật kèm ảnh)

> **SPEC nguồn:** `specs/2026-12-21-project-detail-layout-polish/spec.md`
> **Ngày hoàn tất:** `2026-12-21 09:16`
> **Chế độ đã chạy:** `/swarm`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: Workers `Gemini Helium (High)` (`@hero-and-featured-units`, `@editorial-body-sidebar`)
> - Verifier (`@verifier`): `Gemini Neon (High)`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Đã đối chiếu trực tiếp với `git status --short`, `git diff -U0` và `wc -l` tại gốc repo `BDS`. Tổng diff: `8 files changed, 221 insertions(+), 180 deletions(-)`.)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/projects/components/detail/ProjectHeaderSection.tsx` *(422 dòng)* | `@hero-and-featured-units` | `L2`, `L158`, `L183`, `L338-L363` | Bỏ 2 hộp `Phù hợp nếu…`/`Cân nhắc / Tránh nếu…`, biến `fitSummary` và import thừa `CheckCircle2`/`XCircle`; thay bằng 1 dòng lưu ý nhanh mỏng (`AlertCircle`, `border-l-2 border-l-tlc-bronze bg-tlc-surface`, neo `<a href="#advisor-assessment">Thẩm định 2 chiều ↓</a>`) chỉ render khi có `cautionSummary`; giữ đúng 1 thẻ `<h1>` (`L273`) | `Có` |
| `web/src/features/projects/components/detail/FeaturedUnitsSection.tsx` *(168 dòng)* | `@hero-and-featured-units` | `L3-L4`, `L7`, `L32-L44`, `L49`, `L60`, `L70-L72`, `L79-L94` | Thêm `scroll-mt-24` trên `#featured-units`; co lưới theo `featured.length` (`1`: `md:max-w-xl`, `2`: `md:grid-cols-2`, `>= 3`: `md:grid-cols-2 lg:grid-cols-3`) kèm `imageSizes`; bổ sung ảnh sạch `aspect-[16/10] rounded-none` (không dán tem lên góc ảnh) bằng `next/image` + `getProjectImageSource(unit.thumbnailSrc)` bọc trong `<button>` nhảy tới `floor-plan`; 0 `text-white`/`bg-white`/`rounded-full`/`font-mono` | `Có` |
| `web/src/lib/mocks/projects.ts` *(755 dòng)* | `@hero-and-featured-units` | `L28-L30` | Đồng bộ bản ghi `starlake-the-prime-k8ct1`: `priceRange: "16,8 – 37,5 tỷ (187 – 245 tr/m²)"`, `minPriceBillion: 16.8`, `maxPriceBillion: 37.5` | `Có` |
| `web/src/features/projects/components/ProjectDetailView.tsx` *(241 dòng)* | `@editorial-body-sidebar` | `L103-L105`, `L151`, `L175-L198`, `L202-L223` | Thêm mục `#featured-units` (`Căn hộ nổi bật`) vào `quickNavItems` khi `featuredUnits.length > 0`; thay lưới 5 track cũ bằng `grid-cols-1 lg:grid-cols-12 lg:items-start lg:gap-8` (cột trái `lg:col-span-8` xếp liền `ProjectHighlightsSection` + `LegalDossierSection` + `AdvisorAssessmentSection`; cột phải `lg:col-span-4 lg:sticky lg:top-24` chứa `ConsultationSidebar`, không có `@container` trên sticky); đặt `FeaturedUnitsSection` & `ProjectDetailTabs` full-width ngay sau khối 2 cột | `Có` |
| `web/src/features/projects/components/detail/ProjectHighlightsSection.tsx` *(49 dòng)* | `@editorial-body-sidebar` | `L1`, `L9`, `L19`, `L21-L26`, `L37`, `L40` | Bỏ `bg-tlc-brand-panel` và `Sparkles`; chuyển sang khung Editorial nhẹ `border-tlc-border border-t-2 border-t-tlc-pine bg-tlc-surface p-4 sm:p-6`, gỡ `mb-6 sm:mb-8` ngoài cùng; item `bg-tlc-elevated dark:bg-tlc-canvas` với `CheckCircle2` màu `text-tlc-pine` | `Có` |
| `web/src/features/projects/components/detail/LegalDossierSection.tsx` *(195 dòng)* | `@editorial-body-sidebar` | `L32` | Gỡ `mb-8` trên `<section>` ngoài cùng để khớp nhịp `space-y-6 sm:space-y-8` của cột trái | `Có` |
| `web/src/features/projects/components/detail/AdvisorAssessmentSection.tsx` *(80 dòng)* | `@editorial-body-sidebar` | `L22-L78` | Gỡ wrapper lưới cũ, trả thẳng `<section id="advisor-assessment">` trong cột `lg:col-span-8`; giữ chấm trạng thái `h-1.5 w-1.5 rounded-full` (`6px`, `L70`, hợp lệ) | `Có` |
| `web/src/features/projects/components/detail/ConsultationSidebar.tsx` *(78 dòng)* | `@editorial-body-sidebar` | `L25-L76` | Gỡ wrapper lưới cũ và `lg:sticky` trùng; đặt `id="project-private-consultation"` + `scroll-mt-24` trên `<aside>`; giữ `<CtaPanel>` (`L29-L48`); thay `ProjectWatchlistWidget` `variant="card"` bằng thẻ phụ gọn + mô tả 11 từ + `<ProjectWatchlistWidget variant="dialog" triggerLabel="Đăng ký nhận biến động giá & pháp lý" />` (`L50-L75`) | `Có` |

- **File ngoài `OWNS` bị chạm (nếu có):** `Không có` *(toàn bộ 8 file trong `git status --short` đều thuộc `OWNS` của Lane 1 / Lane 2; 0 file test trong `web/scripts/` bị sửa; thư mục `specs/2026-12-21-project-detail-layout-polish/` chứa `spec.md` và `report.md` này).*
- **Đối chiếu báo cáo worker (`#35`, `#36`):** Khớp chính xác đường dẫn và dải dòng với `git diff -U0` / `wc -l`.

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tuần tự bởi `@verifier` tại `cwd: web/` sau khi 2 worker hoàn tất. Ghi chú môi trường: ở lượt chạy `layout:check` đầu tiên, có 1 tiến trình `vinext dev` cũ của người dùng từ `09:04` (`PID 17332` trên `pts/3`) giữ lock cổng `3001` với cache `.vite/deps_*` cũ sau `pnpm build`; sau khi báo `@coordinator` (#38) và được người dùng duyệt (#39), `@verifier` đã kiểm tra `ps -p 17332 -o pid,cmd`, dừng `PID 17332`, xác nhận `PORT_3001_FREE` rồi chạy lại trọn vẹn 2 lượt `pnpm layout:check` đạt `60/60` và `24/24`.)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `Exit code 0` — `prisma generate` (139ms), `cf workers types` (`.cloudflare/types/index.d.ts`), `tsc --noEmit` (0 errors) |
| `pnpm lint` | `PASS` | `Exit code 0` — `eslint` (0 errors, 0 warnings) |
| `pnpm test` | `PASS` | `Exit code 0` — **88/88 tests passed, 0 failed, 0 skipped, 0 todo** (`test-admin-contracts.mjs`: 22/22; `test-domain-services.ts`: 44/44; `test-sales-policy-engine.ts`: 9/9; `test-quotes.ts`: 8/8; `test-layout-contracts.mjs`: 5/5) |
| `pnpm build` | `PASS` | `Exit code 0` — `vinext` / Vite 8 build complete (5 bundle stages: `2.71s`, `560ms`, `3.10s`, `4.19s`, `2.62s`), full route tree generated |
| `pnpm seo:release-check` | `PASS` | `Exit code 0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` | `PASS` | `Exit code 0` — `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` |
| `pnpm layout:check --routes=/projects/starlake-the-prime-k8ct1,/projects/starlake-the-prime-k8ct1?tab=floor-plan,/projects/starlake-the-prime-k8ct1?tab=pricing --include-360` | `PASS` | `Exit code 0` — `Summary: 24/24 combos passed (3 routes x 4 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` |
| `pnpm prisma:validate` | `N/A` | Không thay đổi `web/prisma/schema.prisma` theo phạm vi SPEC |

---

## 3. Kiểm tra UI & Bất biến bố cục Playwright (`pnpm layout:check`)

- **Lượt 1 — Bộ 10 route chuẩn (`pnpm layout:check`):** `/`, `/projects`, `/projects/starlake-the-prime-k8ct1`, `/projects/starlake-the-prime-k8ct1?tab=financial-lab`, `/projects/starlake-the-prime-k8ct1?tab=floor-plan`, `/projects/compare`, `/analysis`, `/expert-insights`, `/about`, `/contact` (`60/60` combos PASS).
- **Lượt 2 — Riêng trang chi tiết K8CT1 & các tab kèm `360px` (`pnpm layout:check --routes=... --include-360`):**
  - `/projects/starlake-the-prime-k8ct1`
  - `/projects/starlake-the-prime-k8ct1?tab=floor-plan`
  - `/projects/starlake-the-prime-k8ct1?tab=pricing`
  (`24/24` combos PASS).
- **Vi phạm bố cục / tràn ngang / lỗi console sau khi giải phóng `PID 17332`:** `0`

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (tràn ngang, `<h1>`, Hero Note Strip, lưới 8/4, Sidebar `dialog`, `FeaturedUnitsSection`) |
| :--- | :---: | :---: | :--- |
| `360px` | `PASS` | `PASS` | Kiểm tra trên 3 route K8CT1 (`--include-360`): Hero note strip xuống dòng gọn (`flex-col`), lưới 1 cột tự nhiên, ảnh `FeaturedUnitsSection` `rounded-none` không tràn ngang |
| `393px` | `PASS` | `PASS` | Đạt 100% trên cả 10 route chuẩn và 3 route K8CT1 |
| `480px` | `PASS` | `PASS` | Đạt 100% trên cả 10 route chuẩn và 3 route K8CT1 |
| `1440px` | `PASS` | `PASS` | Đạt 100% trên cả 10 route chuẩn và 3 route K8CT1; lưới 12 cột (`lg:col-span-8` + `lg:col-span-4` sticky) không còn khoảng trống chết; 2 thẻ `FeaturedUnitsSection` trải đều `md:grid-cols-2` |

---

## 4. Kết quả kiểm định chống gian lận test & Hợp đồng tĩnh (`@verifier`)

- [x] Không xóa hay làm yếu assertion/test case cũ (0 file trong `web/scripts/` bị sửa).
- [x] Không thêm `.skip` / `.todo` / `if (false)` / tắt check (0 kết quả trên toàn bộ dòng `+` của `git diff -U0`).
- [x] Không mock giả kết quả nghiệp vụ cốt lõi (chỉ đồng bộ 3 dòng `priceRange` / `minPriceBillion` / `maxPriceBillion` của K8CT1 trong `web/src/lib/mocks/projects.ts:28-30` theo đúng SPEC).
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` vô căn cứ (0 kết quả trên toàn bộ 8 file).
- [x] Đã đối chiếu trực tiếp file path + số dòng ở Mục 1 với `git diff -U0` và `wc -l`.
- [x] **Xác minh hợp đồng tĩnh Mục 5:**
  - `test-layout-contracts.mjs` pass `5/5` (gồm `ConsultationSidebar.tsx` giữ `<CtaPanel>` tại `L29-L48`, không đặt `@container` trên phần tử `sticky`).
  - `test-admin-contracts.mjs` pass `22/22` (gồm `ProjectWatchlistWidget`).
  - `ProjectHeaderSection.tsx`: không còn 2 hộp `Phù hợp nếu` / `Cân nhắc / Tránh nếu`, có neo `#advisor-assessment` (`L357`), giữ đúng 1 thẻ `<h1>` (`L273`).
  - `ProjectHighlightsSection.tsx`: không còn `bg-tlc-brand-panel` và `Sparkles`.
  - `ConsultationSidebar.tsx`: dùng `variant="dialog"` cho `ProjectWatchlistWidget` (`L71`), giữ `<CtaPanel>` (`L29`), không có `@container` trên sticky.
  - `FeaturedUnitsSection.tsx`: dùng `rounded-none` cho ảnh (`L84`, `L91`), không dán tem chồng góc ảnh, co lưới `md:grid-cols-2` khi 2 thẻ (`L35-L36`), 0 `text-white`/`bg-white`/`rounded-full`/`font-mono`.
  - `web/src/lib/mocks/projects.ts`: K8CT1 có `priceRange: "16,8 – 37,5 tỷ (187 – 245 tr/m²)"`, `minPriceBillion: 16.8`, `maxPriceBillion: 37.5` (`L28-L30`).
  - Toàn bộ 8 file: 0 `text-white`/`bg-white`/`rounded-full` trên nút/nhãn chữ (chấm `h-1.5 w-1.5 rounded-full` 6px tại `AdvisorAssessmentSection.tsx:70` hợp lệ theo quy chuẩn `≤ 6px`).

**Ghi chú các vòng reject/xử lý (`/swarm`):**
- Không có vòng reject code — cả `@hero-and-featured-units` (#35) và `@editorial-body-sidebar` (#36) đều đạt chuẩn 100% ở lần kiểm chứng đầu tiên.
- **#38 → #39 (Môi trường):** `@verifier` phát hiện tiến trình `vinext dev` cũ (`PID 17332` trên `pts/3`) bị stale cache `.vite/deps_*` sau `pnpm build`, báo `@coordinator`; sau khi người dùng duyệt dừng `PID 17332` (#39), cả 2 lượt `pnpm layout:check` đều đạt `60/60` và `24/24` (exit 0).

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`.
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  1. **Ảnh đại diện `FeaturedUnitsSection.tsx` (`L79-L94`) khi dữ liệu căn hộ dùng ảnh bản vẽ 2D:** Hiện ảnh thẻ dùng `object-cover` trong khung `aspect-[16/10]` (khớp SPEC Hạng mục B). Vì ảnh đầu tiên (`plan.images[0]`) của `K8A-02`/`K8A-05` là `Mặt bằng 2D`, cần kiểm tra trực quan trên trình duyệt thực tế xem tỷ lệ `16/10` với `object-cover` có cắt mép chú thích bản vẽ hay nên ưu tiên `object-contain` / ảnh phối cảnh không gian làm ảnh bìa ở đợt tối ưu ảnh sau.
  2. **Nhãn neo `Đi tới` `#legal-dossier-heading` trong `ProjectDetailView.tsx` (`L96`):** Giữ nguyên hành vi cũ; với dự án có `features.length === 0` và `!hasAdvisorAssessment`, cột trái `lg:col-span-8` vẫn còn `LegalDossierSection`, nên lưới 8/4 luôn có nội dung cân đối ở cả dự án tối giản.
  3. **Khởi động lại `pnpm dev` trên terminal người dùng (`pts/3`):** `PID 17332` đã được dừng theo duyệt tại `#39` để hoàn tất cổng Playwright; người dùng chỉ cần chạy lại `pnpm dev` khi muốn tiếp tục xem trực tiếp trên `http://localhost:3001`.
