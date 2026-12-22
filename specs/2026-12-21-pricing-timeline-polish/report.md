# EXECUTION REPORT: P1 — Nâng cấp Bảng giá chi tiết (bỏ ảnh) & Tiến độ gọn kèm Thumbnail Lightbox

> **SPEC nguồn:** `specs/2026-12-21-pricing-timeline-polish/spec.md`
> **Ngày hoàn tất:** `2026-12-21 07:45`
> **Chế độ đã chạy:** `/swarm`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: Workers `Gemini Helium (High)` (`@pricing-block`, `@timeline-block`)
> - Verifier (`@verifier`): `Gemini Neon (High)`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Đã đối chiếu trực tiếp với `git status --short`, `git diff -U0` và `wc -l` tại gốc repo `BDS`)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/projects/schemas.ts` *(1038 dòng)* | `@pricing-block` | `L215-L216`, `L224-L225` | Giữ `image: z.string().optional()` tại `L214` (tương thích ngược); bổ sung `vatNote`, `optimizationGuide`, `pricePerSqmRange`, `optimizationNote` vào `pricingBlockDataSchema` | `Có` |
| `web/src/features/projects/blocks/PricingBlock.tsx` *(162 dòng)* | `@pricing-block` | `L1-L162` *(lưu ý: `#5` ghi `L1-L161`, thực tế dòng `162` là dấu `}` kết thúc component)* | Bỏ `next/image`, `getProjectImageSource` và cột ảnh; dùng `<DataTableShell framed surface="elevated">` full-width 4 cột (`Loại hình & Diện tích`, `Đơn giá / m²`, `Khoảng tổng giá`, `Gợi ý tối ưu`), thêm `vatNote` và `<details>` cho `optimizationGuide`; 0 `text-white`/`bg-white`/`rounded-full` | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/PricingFields.tsx` *(286 dòng)* | `@pricing-block` | `L6`, `L46-L79`, `L99-L100`, `L115-L279` | Bổ sung trường chỉnh sửa `vatNote`, `optimizationGuide` (`splitNonEmptyLines`), `pricePerSqmRange`, `optimizationNote` theo đúng chuẩn `./styles` của admin block editors; không có input ảnh | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-defaults.ts` *(418 dòng)* | `@pricing-block` | `L220-L226`, `L233-L234` | Chỉ sửa trong `case "PRICING_TABLE":` — bỏ `image`, thêm giá trị mặc định cho `vatNote`, `optimizationGuide`, `pricePerSqmRange`, `optimizationNote` | `Có` |
| `web/src/lib/mocks/project-blocks.ts` *(2161 dòng)* | `@pricing-block` | `L607-L647` (`mock-pricing`), `L965-L989` (`ciputra-pricing`), `L1262-L1295` (`starlake-pricing`), `L1735-L1759` (`ngd-pricing`), `L2085-L2109` (`celestine-pricing`) | Cập nhật đủ 5/5 block `type: "PRICING_TABLE"`: bỏ `image`, điền đầy đủ `vatNote`, `optimizationGuide`, `pricePerSqmRange`, `optimizationNote`, giữ nguyên `minPrice`/`maxPrice` số dương | `Có` |
| `web/scripts/test-layout-contracts.mjs` *(230 dòng)* | `@pricing-block` | Xóa `L120-L121` cũ | Gỡ comment legacy và `"src/features/projects/blocks/PricingBlock.tsx"` khỏi `allowlist` của test `DataTableShell` (siết chặt hợp đồng, không sửa assertion nào khác) | `Có` |
| `web/src/features/projects/blocks/TimelineBlock.tsx` *(291 dòng)* | `@timeline-block` | `L3-L291` (`+249/-99`; cụ thể `L26-L92`, `L95-L214`, `L217-L288`) | Chuyển bố cục trục dọc 1 cột gọn (`max-w-4xl`), mốc `ongoing` giữ màu gốc + `border-l-2 border-l-tlc-pine`; thumbnail `w-28 sm:w-36 aspect-[3/2] rounded-none` dùng `opacity-80 grayscale` hồi màu khi hover cho `completed`/`upcoming`, nút `ZoomIn`; Lightbox dùng `@/components/ui/dialog` hỗ trợ `ArrowLeft`/`ArrowRight`, ẩn nút `‹ / ›` khi `<= 1` ảnh | `Có` |

- **File ngoài `OWNS` bị chạm (nếu có):** `Không có` *(toàn bộ 7 file trong `git status --short` đều thuộc `OWNS` của Lane 1 / Lane 2; thư mục `specs/2026-12-21-pricing-timeline-polish/` chứa `spec.md` và `report.md` này).*

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tuần tự bởi `@verifier` tại `cwd: web/` sau khi 2 worker hoàn tất)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `Exit code 0` — `prisma generate` (128ms), `cf workers types` (`.cloudflare/types/index.d.ts`), `tsc --noEmit` (0 errors) |
| `pnpm lint` | `PASS` | `Exit code 0` — `eslint` (0 errors, 0 warnings) |
| `pnpm test` | `PASS` | `Exit code 0` — **87/87 tests passed, 0 failed, 0 skipped, 0 todo** (`test-admin-contracts.mjs`: 22/22; `test-domain-services.ts`: 43/43; `test-sales-policy-engine.ts`: 9/9; `test-quotes.ts`: 8/8; `test-layout-contracts.mjs`: 5/5) |
| `pnpm build` | `PASS` | `Exit code 0` — `vinext` / Vite 8 build complete (5 bundle stages: `2.59s`, `2.92s`, `3.00s`, `3.82s`, `2.42s`), full route tree generated |
| `pnpm seo:release-check` | `PASS` | `Exit code 0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` | `PASS` | `Exit code 0` — `Summary: 54/54 combos passed (9 routes x 3 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` |
| `pnpm layout:check --routes=/projects/starlake-the-prime-k8ct1?tab=pricing,/projects/starlake-the-prime-k8ct1?tab=timeline --include-360` | `PASS` | `Exit code 0` — `Summary: 16/16 combos passed (2 routes x 4 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` |
| `pnpm prisma:validate` | `N/A` | Không thay đổi `web/prisma/schema.prisma` theo phạm vi SPEC |

---

## 3. Kiểm tra UI & Bất biến bố cục Playwright (`pnpm layout:check`)

- **Lượt 1 — Bộ 9 route chuẩn (`pnpm layout:check`):** `/`, `/projects`, `/projects/starlake-the-prime-k8ct1?tab=financial-lab`, `/projects/starlake-the-prime-k8ct1?tab=floor-plan`, `/projects/compare`, `/analysis`, `/expert-insights`, `/about`, `/contact` (`54/54` combos PASS).
- **Lượt 2 — 2 tab sửa đổi kèm `360px` (`pnpm layout:check --routes=... --include-360`):** `/projects/starlake-the-prime-k8ct1?tab=pricing`, `/projects/starlake-the-prime-k8ct1?tab=timeline` (`16/16` combos PASS).
- **Vi phạm bố cục / tràn ngang / lỗi console ở các combo Playwright:** `0`

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (tràn ngang, `<h1>`, `.metric-value`, `DataTableShell`, Lightbox/Timeline) |
| :--- | :---: | :---: | :--- |
| `360px` | `PASS` | `PASS` | Kiểm tra trên `?tab=pricing` & `?tab=timeline` (`--include-360`): bảng giá cuộn ngang gọn trong `<DataTableShell>` không tràn trang; Timeline 1 cột + thumbnail `w-28` không đè chữ |
| `393px` | `PASS` | `PASS` | Đạt 100% trên cả 9 route chuẩn và 2 tab `?tab=pricing`, `?tab=timeline` |
| `480px` | `PASS` | `PASS` | Đạt 100% trên cả 9 route chuẩn và 2 tab `?tab=pricing`, `?tab=timeline` |
| `1440px` | `PASS` | `PASS` | Đạt 100% trên cả 9 route chuẩn và 2 tab `?tab=pricing`, `?tab=timeline`; `PricingBlock` full-width `max-w-7xl`, `TimelineBlock` gọn `max-w-4xl` |

---

## 4. Kết quả kiểm định chống gian lận test & Hợp đồng tĩnh (`@verifier`)

- [x] Không xóa hay làm yếu assertion/test case cũ *(chỉ gỡ `PricingBlock.tsx` khỏi `allowlist` trong `test-layout-contracts.mjs` — siết chặt hợp đồng)*.
- [x] Không thêm `.skip` / `.todo` / tắt check.
- [x] Không mock giả logic nghiệp vụ lõi để ép xanh test.
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` trái quy chuẩn (`grep -rnE` trả về 0 kết quả vi phạm trên các file sản phẩm & test).
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `git diff -U0` và `wc -l`.
- [x] **Xác minh hợp đồng tĩnh Mục 5:**
  - `web/scripts/test-layout-contracts.mjs`: không còn `"src/features/projects/blocks/PricingBlock.tsx"` trong `allowlist` (L118–L121).
  - `web/src/features/projects/blocks/PricingBlock.tsx`: không còn import `next/image` hay render `data.image`; bọc `<table>` trong `<DataTableShell framed surface="elevated">` với đủ 4 cột (`Loại hình & Diện tích`, `Đơn giá / m²`, `Khoảng tổng giá`, `Gợi ý tối ưu`), có `vatNote` và `<details>` cho `optimizationGuide`; 0 `text-white`, `bg-white`, `rounded-full`.
  - `web/src/features/projects/blocks/TimelineBlock.tsx`: bố cục 1 cột gọn `max-w-4xl`; `opacity-80 grayscale` hồi màu khi hover cho mốc không phải `ongoing`, mốc `ongoing` giữ màu gốc + `border-l-2 border-l-tlc-pine`; `Dialog` Lightbox hỗ trợ `ArrowLeft`/`ArrowRight` + ẩn nút `Trước`/`Sau` khi `imageSteps.length <= 1`; 0 `text-white`/`bg-white`; `rounded-full` chỉ dùng ở 2 chấm trạng thái `h-1.5 w-1.5` (6px, L145 & L165 — hợp lệ theo quy chuẩn `≤ 6px`).
  - `web/src/features/projects/schemas.ts`: giữ `image: z.string().optional()` (L214) tương thích ngược dữ liệu cũ trong DB.

**Ghi chú các vòng reject/sửa lỗi (`/swarm`):**
- Không có vòng reject — cả `@timeline-block` (#4) và `@pricing-block` (#5) đều đạt chuẩn ở lần kiểm chứng đầu tiên.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có` *(1 ghi chú nhỏ về metadata báo cáo: `#5` ghi `PricingBlock.tsx (L1-L161)`, thực tế file có 162 dòng gồm dấu `}` đóng ở `L162`, đã chuẩn hóa lại trong bảng Mục 1)*.
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  1. **UX nhập nhiều dòng ở Admin `PricingFields.tsx` (`L63-L78`):** `textarea` `optimizationGuide` đang dùng `splitNonEmptyLines(event.target.value)` ngay trong `onChange` (giống các editor hiện hữu như `FinancialLabFields.tsx`, `ProjectOverviewFields.tsx`). Vì `splitNonEmptyLines` cắt dòng trống/trailing newline ngay khi gõ, thao tác nhấn `Enter` cuối dòng trên trình duyệt có thể không giữ newline tạm nếu quản trị viên gõ trực tiếp thay vì dán văn bản; nên cân nhắc chuẩn hóa dùng state chuỗi cục bộ hoặc tách khi blur/submit ở đợt cải tiến Admin sau.
  2. **Key của hàng bảng giá `PricingBlock.tsx` (`L94`):** Đang dùng composite key `${item.unitType}-${areaRange ?? ''}-${item.minPrice}-${item.maxPrice ?? ''}`; an toàn với dữ liệu thực tế khác nhau, nhưng nếu quản trị viên tạo 2 dòng trùng hệt nhau trong cùng một block thì React có thể cảnh báo trùng key.
  3. **Bàn phím Lightbox `TimelineBlock.tsx` (`L77-L92`):** Listener `ArrowLeft`/`ArrowRight` gắn trên `window` chỉ chạy khi `isLightboxOpen && hasMultipleImages` và gọi `event.preventDefault()`, không ảnh hưởng trang khi đóng modal; tuy nhiên nên kiểm tra thủ công thêm hành vi vuốt/bấm Lightbox trên thiết bị cảm ứng thực tế nếu cần thêm gesture swipe ở pha sau.
