# EXECUTION REPORT: Chuẩn hóa Tỷ lệ Khung ảnh (`16:10`), Chế độ `cover`/`contain`, Nâng cấp `SafeImage` & Gợi ý Tỷ lệ Admin

> **SPEC nguồn:** `specs/2026-12-24-project-image-aspect-and-fit-standards/spec.md`
> **Ngày hoàn tất:** `2026-12-24 13:03`
> **Chế độ đã chạy:** `Orchestrator`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Gemini Neon planning + execution)`
> - Verifier (`@verifier`): `N/A (chờ Gemini Web audit)`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`, kèm số dòng tính từ 1 xác minh từ `git diff -U0` và đếm dòng thực tế)*

| File (`repo-relative`) | Pha | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/lib/media/aspect-ratio.ts` | Pha A | `L1-L106` *(file mới, 106 dòng)* | Export `MediaAspectPresetKey`, `MEDIA_ASPECT_PRESETS`, `evaluateImageAspectMatch` thuần TS (0 phụ thuộc Node/browser). | `Có` |
| `web/src/features/projects/schemas.ts` | Pha A | `L236-L238`, `L244`, `L369` | Export `projectImageFitSchema` (`"cover" \| "contain"`) + `ProjectImageFit`; thêm `imageFit: projectImageFitSchema.optional()` vào `salesPolicyBlockDataSchema` và `projectOverviewBlockDataSchema`. | `Có` |
| `web/src/components/ui/safe-image.tsx` | Pha B | `L16-L19`, `L29-L32`, `L102-L146` | Thêm `fit`, `aspectClassName`, `frameClassName`, `sizes`; khi có `aspectClassName` render `<ResponsiveImage fill ...>` hỗ trợ `cover`/`contain`; không có `aspectClassName` giữ nguyên `width={1200} height={800}`. Không thêm `IntersectionObserver` hay gọi `preloadHD` trong `useEffect`. | `Có` |
| `web/src/features/projects/components/ProjectHeroGallery.tsx` | Pha B | `L83` | Đổi `aspect-[16/10] ... sm:aspect-[4/3]` → `aspect-[16/10]` đồng nhất mobile & desktop; giữ `rounded-none` và không tem góc. | `Có` |
| `web/src/features/projects/components/ProjectCard.tsx` | Pha B | `L174` | Đổi `aspect-[16/9] ... sm:aspect-[4/3]` → `aspect-[16/10]` đồng nhất mobile & desktop; giữ `rounded-none`, subgrid 6 hàng và lazy loading đúng chuẩn. | `Có` |
| `web/src/features/projects/blocks/ProjectOverviewBlock.tsx` | Pha B | `L26`, `L151-L156` | Đọc `imageFit = 'cover'`; truyền `fit={imageFit}`, `aspectClassName="aspect-[16/10]"`, `sizes`, `frameClassName="rounded-none"` vào `<SafeImage>`. | `Có` |
| `web/src/features/projects/blocks/SalesPolicyBlock.tsx` | Pha B | `L3`, `L36-L43`, `L52-L61` | Chuyển từ `<ResponsiveImage>` trong `aspect-[4/5]` sang `<SafeImage>` với `aspect-[16/10]`, `fit={imageFit}`, `frameClassName="rounded-none border border-tlc-border"` hỗ trợ zoom lightbox. | `Có` |
| `web/src/features/media/components/MediaPickerInput.tsx` | Pha C | `L4-L10`, `L25-L30`, `L37-L38`, `L69-L70`, `L82-L100`, `L174-L185`, `L227-L241`, `L291-L314` | Thêm props `recommendedAspect`, `hint`; tự đọc kích thước thực qua upload response & preview `onLoad`; hiển thị hướng dẫn tỷ lệ, kích thước đạt chuẩn và cảnh báo amber không chặn lưu khi lệch tỷ lệ; giữ nguyên chặn SVG & `isPreviewableImageUrl`. | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectIdentityCard.tsx` | Pha C | `L150` | Truyền `recommendedAspect="landscape-16-10"` vào `<MediaPickerInput>` của Thumbnail. | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/ProjectOverviewFields.tsx` | Pha C | `L6-L9`, `L84-L86`, `L104-L124` | Truyền `recommendedAspect` động theo `imageFit`; thêm `<select>` chọn `Chế độ hiển thị ảnh` (`cover` / `contain`). | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/SalesPolicyFields.tsx` | Pha C | `L6-L9`, `L63-L100` | Bổ sung trường chọn ảnh `data.image` (`MediaPickerInput` kèm `recommendedAspect` động) và `<select>` `Chế độ hiển thị ảnh` (`cover` / `contain`). | `Có` |
| `web/scripts/test-image-presentation.ts` | Pha D | `L1-L211` *(file mới, 211 dòng)* | 5 unit/contract tests kiểm chứng `evaluateImageAspectMatch`, backward compat của 2 schema, chuẩn `aspect-[16/10]` & `fit={imageFit}`, `SafeImage` dual-mode không `IntersectionObserver`, và wiring Admin editors. | `Có` |
| `web/package.json` | Pha D | `L14` | Chỉ nối `&& tsx --test scripts/test-image-presentation.ts` vào cuối script `"test"`. | `Có` |
| `web/scripts/test-media-pipeline.ts` | Pha D *(ngoại lệ user duyệt)* | `L393`, `L401-L404`, `L426-L441` | Chuyển `SalesPolicyBlock.tsx` sang `safeImageWrappedSurfaces` để assert `<SafeImage>` (bọc `<ResponsiveImage>`) thay vì assert `<ResponsiveImage>` trực tiếp; vẫn giữ cấm `next/image` và `<img>` thô. | `Ngoại lệ đã duyệt` |

- **File ngoài `OWNS` bị chạm:** `web/scripts/test-media-pipeline.ts` — đã dừng hỏi người dùng trước khi sửa và được người dùng chấp thuận rõ ràng (`Q1: A1 Recommended`) để tương thích việc chuyển `SalesPolicyBlock.tsx` sang `<SafeImage>`.
- **Xác nhận `web/.env.local`:** Không chỉnh sửa (override biến môi trường chỉ truyền tạm trong phiên PowerShell khi chạy `pnpm build` và `pnpm layout:check`).

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tại `cwd: web/`)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm exec tsx --test scripts/test-image-presentation.ts` | `PASS` | `EXIT(image-presentation):0` — `tests 5`, `pass 5`, `fail 0`, `cancelled 0`, `skipped 0`, `todo 0`, `duration_ms 913.6168` |
| `pnpm typecheck` | `PASS` | `EXIT(typecheck):0` — Prisma Client `7.10.1` generated in `202ms`, `.cloudflare\types\index.d.ts` updated, `tsc --noEmit` 0 errors |
| `pnpm lint` | `PASS` | `EXIT(lint):0` — `eslint` 0 errors, 0 warnings |
| `pnpm test` | `PASS` | `EXIT(test):0` — 10 suites, tổng `120/120` tests passed (`22 + 44 + 10 + 8 + 5 + 6 + 8 + 5 + 7 + 5`), `0 fail`, `0 skipped`, `0 todo` |
| `pnpm build` *(transient `$env:NEXT_PUBLIC_SITE_URL="https://hosochungcu.com"`)* | `PASS` | `EXIT(build):0` — Vite RSC/SSR/client builds complete (`✓ built in 5.53s`, `6.36s`, `7.00s`, `8.46s`, `5.56s`) |
| `pnpm seo:release-check` | `PASS` | `EXIT(seo:release-check):0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` *(transient mock env flags)* | `PASS` | `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` *(lưu ý ghi ở Mục 5)* |

### Chi tiết từng suite trong `pnpm test` (từ `task-188.log`)
1. `scripts/test-admin-contracts.mjs`: `22/22 pass`, `0 fail`, `0 skipped`, `216.2384ms`
2. `scripts/test-domain-services.ts`: `44/44 pass`, `0 fail`, `0 skipped`, `3072.0716ms`
3. `scripts/test-sales-policy-engine.ts`: `10/10 pass`, `0 fail`, `0 skipped`, `1892.3257ms`
4. `scripts/test-quotes.ts`: `8/8 pass`, `0 fail`, `0 skipped`, `1794.1323ms`
5. `scripts/test-layout-contracts.mjs`: `5/5 pass`, `0 fail`, `0 skipped`, `195.2025ms`
6. `scripts/test-export-contracts.mjs`: `6/6 pass`, `0 fail`, `0 skipped`, `132.6411ms`
7. `scripts/test-media-pipeline.ts`: `8/8 pass`, `0 fail`, `0 skipped`, `290.0932ms`
8. `scripts/test-d1-readiness.mjs`: `5/5 pass`, `0 fail`, `0 skipped`, `845.1442ms`
9. `scripts/test-error-diagnostics.ts`: `7/7 pass`, `0 fail`, `0 skipped`, `227.7243ms`
10. `scripts/test-image-presentation.ts`: `5/5 pass`, `0 fail`, `0 skipped`, `390.9621ms`

---

## 3. Kiểm tra UI `pnpm layout:check` (Playwright headless — 6 tổ hợp viewport/theme)

- **10 route đã kiểm tra:** `/`, `/projects`, `/projects/starlake-the-prime-k8ct1`, `/projects/starlake-the-prime-k8ct1?tab=financial-lab`, `/projects/starlake-the-prime-k8ct1?tab=floor-plan`, `/projects/compare`, `/analysis`, `/expert-insights`, `/about`, `/contact`
- **Tổng hợp:** `60/60 combos passed (10 routes x 3 viewports x 2 themes)` — `LAYOUT_INVARIANTS_OK`
- **Console / hydration / runtime errors:** `0`

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` (10/10) | `PASS` (10/10) | Không tràn ngang, không lỗi runtime/hydration |
| `480px` | `PASS` (10/10) | `PASS` (10/10) | Không tràn ngang, không lỗi runtime/hydration |
| `1440px` | `PASS` (10/10) | `PASS` (10/10) | Không tràn ngang, không lỗi runtime/hydration |

---

## 4. Kết quả kiểm định chống gian lận test (Self-Audit đối chiếu `git diff`)

- [x] Không xóa hay làm yếu assertion/test case cũ (ngoại lệ duy nhất ở `web/scripts/test-media-pipeline.ts` đã được người dùng phê duyệt: chuyển `SalesPolicyBlock.tsx` sang `safeImageWrappedSurfaces` để xác nhận `<SafeImage>` vẫn bọc `<ResponsiveImage>`, cấm `next/image` và `<img>` thô).
- [x] Không thêm `.skip` / `.todo` / tắt check (`0 skipped`, `0 todo` trên cả 10 suite).
- [x] Không mock giả logic nghiệp vụ lõi (`test-image-presentation.ts` import và gọi trực tiếp `evaluateImageAspectMatch`, `projectOverviewBlockDataSchema`, `salesPolicyBlockDataSchema`).
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` trái quy chuẩn.
- [x] Không chạm `web/.env.local`; mọi file trong `git status --short` khớp đúng 13 file `OWNS` + 1 file ngoại lệ đã duyệt + `report.md`.
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `git diff -U0` và đếm dòng thực tế.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:**
  - Cập nhật tương thích 1 điểm trong `web/scripts/test-media-pipeline.ts` (`L393, L401-L404, L426-L441`) do test 6 cũ kiểm tra tĩnh `<ResponsiveImage>` trực tiếp trên `SalesPolicyBlock.tsx`. Đã hỏi và được người dùng phê duyệt phương án giữ `<SafeImage>` trên `SalesPolicyBlock.tsx` và chuyển assertion sang kiểm tra `<SafeImage>`.
  - `pnpm layout:check` in xong `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` và `LAYOUT_INVARIANTS_OK` nhưng trên Windows child dev server (`shell: true`) không tự đóng pipe khiến lệnh treo sau khi pass; đã hủy task chờ và xác nhận cổng `3001` không còn tiến trình sống chiếm dụng (`PID 0` idle socket).
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  - `web/src/components/ui/safe-image.tsx:L102-L146`: kiểm tra hành vi `fill` + `object-contain` + padding `p-2 sm:p-3` khi ảnh bảng chính sách/sơ đồ rất rộng hoặc rất cao trên mobile `393px`.
  - `web/src/features/media/components/MediaPickerInput.tsx:L82-L100,L227-L241,L291-L314`: kiểm tra khi người dùng chọn lại ảnh từ `MediaLibraryModal` — `detectedDimensions` được cập nhật qua `onLoad` của preview `<ResponsiveImage>` (đúng với cả ảnh đã có sẵn trong R2).
  - `web/scripts/test-media-pipeline.ts:L426-L441`: xác nhận `safeImageWrappedSurfaces` vẫn đảm bảo không có `next/image` hay `<img>` thô.
