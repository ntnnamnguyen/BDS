# EXECUTION REPORT: C1 — Chuẩn hóa Phân vai Hệ màu Toàn bộ Public (Color Role Consistency · Light & Dark Mode)

> **SPEC nguồn:** `specs/2026-12-21-color-role-consistency/spec.md`
> **Ngày hoàn tất:** `2026-12-21 09:56`
> **Chế độ đã chạy:** `/swarm`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: Workers `Gemini Helium (High)` (`@projects-map-color-roles`, `@home-analysis-quote-docs`)
> - Verifier (`@verifier`): `Gemini Neon (High)`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Đã đối chiếu trực tiếp với `git status --short`, `git diff -U0` và `wc -l` tại gốc repo `BDS`. Tổng diff: `16 files changed, 64 insertions(+), 51 deletions(-)`.)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/components/layout/LuxuryNavigation.tsx` *(184 dòng)* | `@projects-map-color-roles` | `L61`, `L71` | Đổi active indicator Mobile (`border-tlc-brand-gold` → `border-tlc-pine`) và Desktop (`bg-tlc-brand-gold` → `bg-tlc-pine`); 0 `tlc-brand-gold` | `Có` |
| `web/src/components/layout/footer.tsx` *(152 dòng)* | `@projects-map-color-roles` | `L52`, `L60`, `L68`, `L76`, `L92`, `L100`, `L108`, `L116` | Đổi 8 link điều hướng `hover:text-tlc-bronze` → `hover:text-tlc-pine`; 0 `hover:text-tlc-bronze` | `Có` |
| `web/src/features/projects/components/detail/ProjectDetailTagList.tsx` *(57 dòng)* | `@projects-map-color-roles` | `L42` | Chuyển tag đặc tính sang trung tính `border-tlc-border bg-tlc-surface text-tlc-body hover:border-tlc-pine hover:text-tlc-pine focus-visible:ring-tlc-pine`; 0 `tlc-bronze-active-*` | `Có` |
| `web/src/features/projects/components/detail/ProjectHeaderSection.tsx` *(422 dòng)* | `@projects-map-color-roles` | `L254`, `L302`, `L342`, `L346`, `L350` | Nhãn `Căn hộ` → `text-tlc-body` (giữ `LOW_RISE` Bronze); 3 KPI tĩnh → `text-tlc-ink`; thanh `Lưu ý nhanh` → `border-l-tlc-risk` + icon/nhãn `text-tlc-risk` | `Có` |
| `web/src/features/projects/components/ProjectCard.tsx` *(400 dòng)* | `@projects-map-color-roles` | `L267`, `L281` | Nhãn `Căn hộ` → `text-tlc-body` (giữ `LOW_RISE` Bronze); giá `{price}` → `text-tlc-ink` | `Có` |
| `web/src/features/projects/components/ProductTypeBadge.tsx` *(38 dòng)* | `@projects-map-color-roles` | `L13`, `L31` | Cập nhật JSDoc + biến thể `APARTMENT` sang trung tính `border-tlc-border bg-tlc-surface text-tlc-body` (giữ `LOW_RISE` Bronze) | `Có` |
| `web/src/features/projects/components/detail/FeaturedUnitsSection.tsx` *(168 dòng)* | `@projects-map-color-roles` | `L127` | `Giá tham khảo` đổi `text-tlc-pine` → `text-tlc-ink` | `Có` |
| `web/src/features/projects/blocks/PricingBlock.tsx` *(162 dòng)* | `@projects-map-color-roles` | `L123` | Cột `Khoảng tổng giá` đổi `text-tlc-pine` → `text-tlc-ink` (giữ `font-semibold`) | `Có` |
| `web/src/features/projects/components/map/MapPreviewCards.tsx` *(233 dòng)* | `@projects-map-color-roles` | `L84`, `L158` | Giá thực tế trên thẻ hover & thẻ đang chọn đổi `text-tlc-pine` → `text-tlc-ink` | `Có` |
| `web/src/features/projects/components/map/MapOverlays.tsx` *(415 dòng)* | `@projects-map-color-roles` | `L394` | Nhãn `{pricePill}` chuyển sang trung tính `border-tlc-border bg-tlc-surface text-tlc-ink` | `Có` |
| `web/src/features/home/components/HomeAudienceAndLiveIndex.tsx` *(235 dòng)* | `@home-analysis-quote-docs` | `L92`, `L144`, `L208` | Link phụ `hover:text-tlc-bronze` → `hover:text-tlc-pine`; giá Live Index `text-tlc-pine` → `text-tlc-ink` | `Có` |
| `web/src/features/home/components/HomeBentoTools.tsx` *(215 dòng)* | `@home-analysis-quote-docs` | `L43`, `L92`, `L116`, `L125`, `L147`, `L191` | Mũi tên hover `group-hover:text-tlc-bronze` → `group-hover:text-tlc-pine`; đơn giá mẫu `118 tr/m²`, `94 tr/m²` → `text-tlc-ink` | `Có` |
| `web/src/features/investment/components/ForwardCalculatorPanel.tsx` *(735 dòng)* | `@home-analysis-quote-docs` | `L140`, `L193`, `L243`, `L444` | Giá trị số trung lập (`input.price`, `input.interest`, `input.rent`, `Lợi suất thuê`) → `text-tlc-ink` (giữ nguyên `tlc-safe`/`tlc-warn`/`tlc-risk` & `tlc-pine` cho nút/slider/preset) | `Có` |
| `web/src/features/investment/components/ReverseBudgetPanel.tsx` *(520 dòng)* | `@home-analysis-quote-docs` | `L96`, `L170`, `L240`, `L318` | Giá trị số trung lập (`equity`, `stressRate`, `reverseRent`, `Lãi suất test`) → `text-tlc-ink` (giữ nguyên `tlc-safe`/`tlc-warn` & `tlc-pine` cho nút/slider/preset) | `Có` |
| `web/src/features/quotes/components/PublicQuoteView.tsx` *(467 dòng)* | `@home-analysis-quote-docs` | `L46-L48`, `L247`, `L262`, `L294`, `L302`, `L308`, `L366` | Số tiền tĩnh `Giá thực trả HĐMB` & `KPBT` → `text-tlc-ink`; vá toàn bộ 5 vị trí token chết (`text-tlc-positive` → `text-tlc-safe`, `text-tlc-warning` → `text-tlc-warn`, `text-tlc-danger` → `text-tlc-risk`, gồm cả `L366`); giữ nguyên ranh giới PII / Test 8 | `Có` |
| `DESIGN_SYSTEM.md` *(125 dòng)* | `@home-analysis-quote-docs` | `L34-L46` | Bổ sung tiểu mục `2.1. Phân vai màu bắt buộc (Color Role Contract)` chốt rõ 4 nhóm màu + quy tắc icon 90% trung tính + cấm token chết | `Có` |

- **File ngoài `OWNS` bị chạm (nếu có):** `Không có` *(toàn bộ 16 file trong `git diff` đều thuộc `OWNS` của Lane 1 / Lane 2; 0 file test trong `web/scripts/` bị sửa; `specs/2026-12-21-project-detail-layout-polish/` là thư mục untracked tồn tại sẵn từ SPEC P4 trước C1).*
- **Đối chiếu báo cáo worker (`#44`, `#45`):** Khớp 100% từng đường dẫn và số dòng `1-based` với `git diff -U0` / `wc -l`.

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tuần tự bởi `@verifier` tại `cwd: web/` sau khi 2 worker hoàn tất)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `Exit code 0` — `prisma generate` (134ms), `cf workers types` (`.cloudflare/types/index.d.ts`), `tsc --noEmit` (0 errors) |
| `pnpm lint` | `PASS` | `Exit code 0` — `eslint` (0 errors, 0 warnings) |
| `pnpm test` | `PASS` | `Exit code 0` — **88/88 tests passed, 0 failed, 0 skipped, 0 todo** (`test-admin-contracts.mjs`: 22/22; `test-domain-services.ts`: 44/44; `test-sales-policy-engine.ts`: 9/9; `test-quotes.ts`: 8/8 gồm Test 8; `test-layout-contracts.mjs`: 5/5) |
| `pnpm build` | `PASS` | `Exit code 0` — `vinext` / Vite 8 build complete (5 bundle stages: `2.58s`, `2.87s`, `3.09s`, `3.95s`, `2.55s`), full route tree generated |
| `pnpm seo:release-check` | `PASS` | `Exit code 0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` | `PASS` | `Exit code 0` — `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` |
| `pnpm layout:check --routes=/,/projects,/projects/starlake-the-prime-k8ct1,/projects/starlake-the-prime-k8ct1?tab=pricing,/analysis --include-360` | `PASS` | `Exit code 0` — `Summary: 40/40 combos passed (5 routes x 4 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` |
| `pnpm prisma:validate` | `N/A` | Không thay đổi `web/prisma/schema.prisma` theo phạm vi SPEC |

---

## 3. Kiểm tra UI & Bất biến bố cục Playwright (`pnpm layout:check`)

- **Lượt 1 — Bộ 10 route chuẩn (`pnpm layout:check`):** `/`, `/projects`, `/projects/starlake-the-prime-k8ct1`, `/projects/starlake-the-prime-k8ct1?tab=financial-lab`, `/projects/starlake-the-prime-k8ct1?tab=floor-plan`, `/projects/compare`, `/analysis`, `/expert-insights`, `/about`, `/contact` (`60/60` combos PASS).
- **Lượt 2 — 5 route đại diện các màn hình chỉnh phân vai màu kèm `360px` (`pnpm layout:check --routes=... --include-360`):**
  - `/`
  - `/projects`
  - `/projects/starlake-the-prime-k8ct1`
  - `/projects/starlake-the-prime-k8ct1?tab=pricing`
  - `/analysis`
  (`40/40` combos PASS).
- **Vi phạm bố cục / tràn ngang / lỗi console ở tất cả 100 combo Playwright:** `0`

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (phân vai màu Ink / Pine / Bronze / Risk, tương phản, không tràn ngang) |
| :--- | :---: | :---: | :--- |
| `360px` | `PASS` | `PASS` | Kiểm tra trên đủ 5 route đại diện (`--include-360`): 0 tràn ngang, 0 lỗi runtime/layout |
| `393px` | `PASS` | `PASS` | Đạt 100% trên cả 10 route chuẩn và 5 route riêng |
| `480px` | `PASS` | `PASS` | Đạt 100% trên cả 10 route chuẩn và 5 route riêng |
| `1440px` | `PASS` | `PASS` | Đạt 100% trên cả 10 route chuẩn và 5 route riêng |

---

## 4. Kết quả kiểm định chống gian lận test & Hợp đồng tĩnh (`@verifier`)

- [x] Không xóa hay làm yếu assertion/test case cũ (0 file trong `web/scripts/` bị sửa).
- [x] Không thêm `.skip` / `.todo` / `if (false)` / tắt check (0 kết quả trên toàn bộ dòng `+` của `git diff -U0`).
- [x] Không mock giả kết quả nghiệp vụ cốt lõi.
- [x] Không thêm `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` mới (0 kết quả trên toàn bộ dòng `+` của `git diff -U0 -- web/`).
- [x] Đã đối chiếu trực tiếp file path + số dòng ở Mục 1 với `git diff -U0` và `wc -l`.
- [x] **Xác minh hợp đồng tĩnh Mục 2, 4, 5:**
  - `LuxuryNavigation.tsx`: 0 `tlc-brand-gold`; active indicator dùng `border-tlc-pine` (`L61`) & `bg-tlc-pine` (`L71`).
  - `footer.tsx`: 0 `hover:text-tlc-bronze`; toàn bộ 8 link dùng `hover:text-tlc-pine`.
  - `ProjectDetailTagList.tsx`: 0 `tlc-bronze-active-bg` / `tlc-bronze-active-border`; tag dùng trung tính + hover/focus `tlc-pine` (`L42`).
  - `ProjectHeaderSection.tsx`: 3 KPI tĩnh dùng `text-tlc-ink` (`L302`), nhãn `Căn hộ` dùng `text-tlc-body` (`L254`), khối `Lưu ý nhanh` dùng `border-l-tlc-risk` & `text-tlc-risk` (`L342`, `L346`, `L350`).
  - `PublicQuoteView.tsx`: 0 token chết (`text-tlc-positive` / `text-tlc-warning` / `text-tlc-danger`), 0 `@/server/`, 0 `internalNote`; Test 8 trong `test-quotes.ts` pass `8/8`.
  - Toàn bộ 15 file TSX bị sửa: 0 `text-white`/`bg-white`/`rounded-full` mới trên nút/nhãn chữ *(2 chấm trạng thái `h-1.5 w-1.5 rounded-full` 6px sẵn có tại `MapOverlays.tsx:251,255` hợp lệ theo quy chuẩn `≤ 6px`)*.
  - `DESIGN_SYSTEM.md`: đã bổ sung tiểu mục `2.1. Phân vai màu bắt buộc (Color Role Contract)` (`L34-L46`) gồm đủ 4 nhóm màu, quy tắc icon 90% trung tính, và quy định cấm token chết.

**Ghi chú các vòng reject/sửa lỗi (`/swarm`):**
- Không có vòng reject — cả `@projects-map-color-roles` (#44) và `@home-analysis-quote-docs` (#45) đều đạt chuẩn 100% ngay ở lần kiểm chứng đầu tiên.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có` *(chú thích tích cực: `PublicQuoteView.tsx` ngoài L46–L48 và L294 đã vá thêm cả token chết `text-tlc-warning` → `text-tlc-warn` tại `L366` theo yêu cầu tại `#43`, đưa số token chết về đúng `0`)*.
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  1. **Chỉ tiêu `Tổng lợi nhuận ròng` trong `ForwardCalculatorPanel.tsx` (`L579`, `L605`, `L608`):** Hiện nằm ngoài danh sách dòng yêu cầu đổi ở SPEC C1 nên vẫn giữ `text-tlc-pine` (như worker `#45` ghi chú); nếu muốn chuẩn hóa tuyệt đối toàn bộ chỉ tiêu kết quả không tương tác trên `/analysis` sang `text-tlc-ink` hoặc `text-tlc-safe`/`text-tlc-risk` theo dấu âm/dương, có thể xử lý ở một lượt polish nhỏ sau.
  2. **Kiểm tra trực quan trang báo giá `/q/[code]`:** Vì `/q/[code]` cần mã báo giá thực trong DB (không nằm trong danh sách route tĩnh của `pnpm layout:check`), nên kiểm tra thủ công thêm 1 báo giá thật ở cả Light & Dark Mode để xác nhận tương phản thực tế của 3 token trạng thái vừa vá (`text-tlc-safe`, `text-tlc-warn`, `text-tlc-risk`).
  3. **Kiểm tra lại toàn repo cho token chết khác (nếu còn ở ngoài phạm vi 16 file C1):** Trong 16 file của C1 đã sạch 0 token chết; Architect có thể quét rộng toàn `web/src/` ở đợt audit tổng thể kế tiếp để khóa triệt để `tlc-positive`/`tlc-warning`/`tlc-danger`.
