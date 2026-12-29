# EXECUTION REPORT: Nhật ký Thực địa (`TIMELINE_PROGRESS`) & Nhãn Nguồn gốc Ảnh (`ACTUAL` vs `RENDER`)

> **SPEC nguồn:** `specs/2026-12-29-field-inspection-timeline-and-media-provenance/spec.md`
> **Ngày hoàn tất:** `2026-12-29 15:20` *(Kiểm toán chéo, vá 1 P1 + 2 P2 & chốt `DONE`: `2026-12-29 15:30`)*
> **Chế độ đã chạy:** `Orchestrator (Neon + Helium)`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Neon planner + Helium executor)`
> - Verifier / Auditor (`@verifier`): `Gemini Hands (Kiểm toán chéo 2026-12-29: đối chiếu 20/20 OWNS, vá 1 P1 + 2 P2, chạy lại trọn bộ pipeline & pnpm layout:check)`
> **Kết luận tổng thể:** `PASS` *(Đã chốt `DONE` trong `spec.md` ngày `2026-12-29`)*

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`; số dòng 1-based lấy trực tiếp từ `wc -l` và `git diff -U0`)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/projects/schemas.ts` | `Orchestrator` | `L212-L223`, `L237`, `L239`, `L291-L294`, `L309-L310`, `L524` | Thêm `TIMELINE_STEP_KINDS`, `timelineStepImageSchema` (`src: z.string()`), `steps[].kind` & `steps[].images` (`max(8)`), `GALLERY_IMAGE_SOURCE_TYPES`, `images[].sourceType` & `capturedAt`, export `TimelineStepImage`. | `Có` |
| `web/src/features/projects/field-log.ts` *(mới)* | `Orchestrator` | `L1-L261` *(261 dòng)* | Tạo module pure TS (không `"server-only"`): `GALLERY_CATEGORY_PRESETS`, `normalizeTimelineStepImages`, `extractLatestFieldInspection`, `collectLatestFieldPhotos`, `resolveGallerySourceType`. | `Có` |
| `web/src/features/projects/components/detail/FieldInspectionSummarySection.tsx` *(mới)* | `Orchestrator` | `L1-L143` *(143 dòng)* | Thẻ tóm tắt ghi nhận thực địa đầu trang (`id="field-inspection-summary"`, `scroll-mt-24`), tách tiêu đề/ngày và nút `Xem chi tiết tiến độ →`, dải tối đa 4 ảnh `<ResponsiveImage preset="card">`, `remainingCount = Math.max(0, totalFieldPhotosCount - displayedImages.length)`, zoom `LazySafeImageZoomModal`. | `Có` |
| `web/src/features/projects/components/ProjectDetailView.tsx` | `Orchestrator` | `L15`, `L20`, `L80`, `L99-L100`, `L184` *(cùng xóa `ProjectHighlightsSection` có sẵn trước khi chạy SPEC)* | Gắn `<FieldInspectionSummarySection inspection={latestFieldInspection} />` trước `<LegalDossierSection />` và đưa `#field-inspection-summary` lên đầu `quickNavItems` khi có ảnh thực địa. | `Có` |
| `web/src/features/projects/blocks/TimelineBlock.tsx` | `Orchestrator` | `L5`, `L7`, `L9-L12`, `L26-L35`, `L40-L87`, `L118-L298` *(307 dòng)* | Thêm `id="timeline-progress-section"` & `id="timeline-step-<id>"` với `scroll-mt-36`; bỏ hoàn toàn `grayscale`, `opacity-80`, và overlay góc `<ZoomIn>`; hiển thị 1 ảnh / lưới 2–8 ảnh sạch `0px` kèm `isFieldLogTimelineStep` nhất quán với `field-log.ts` (không gắn nhầm `Khảo sát thực địa` / `Ảnh thực địa` cho `milestone`/`upcoming`) và zoom `SafeImageZoomModal`. | `Có` |
| `web/src/features/projects/blocks/ProjectDetailTabs.tsx` | `Orchestrator` | `L93`, `L110`, `L130-L132`, `L171-L175`, `L221-L244`, `L284-L285` *(378 dòng)* | Mở rộng event `ho-so-chung-cu:select-project-tab` nhận `targetId?`; cuộn qua `useEffect([activeSlug, scrollRequestNonce])` + `requestAnimationFrame` (chỉ xóa `pendingTargetIdRef.current = null` bên trong callback `rAF` để không rơi cuộn dưới StrictMode/re-render) + tôn trọng `prefers-reduced-motion`, fallback `#project-detail-tabs`. | `Có` |
| `web/src/features/projects/components/detail/ProjectHeaderSection.tsx` | `Orchestrator` | `L15-L18`, `L43-L132` *(513 dòng)* | Tra cứu đầy đủ `allFieldPhotos` (`collectLatestFieldPhotos(blocks, Number.MAX_SAFE_INTEGER)`) và `IMAGE_GALLERY` cho Slide 1 (`primaryImageUrl`) trước khi khử trùng để không sót `sourceType`/`capturedAt`; chèn đủ tối đa `MAX_HERO_FIELD_PHOTOS = 3` ảnh thực địa bổ sung vào Slide 2+. | `Có` |
| `web/src/features/projects/components/ProjectHeroGallery.tsx` | `Orchestrator` | `L4`, `L26-L27`, `L144-L190`, `L275-L294` | Tách bố cục thanh chú thích gọn cho `393px`; hiển thị `Ảnh thực địa` (`text-tlc-pine`) kèm ngày vs `Phối cảnh 3D · CĐT` (`text-tlc-muted`, không gắn ngày thực địa lên ảnh 3D); đồng bộ `meta` trong `SafeImageZoomModal`. | `Có` |
| `web/src/features/projects/blocks/GalleryBlock.tsx` | `Orchestrator` | `L5`, `L7`, `L81-L150` | Mở rộng điều kiện `<figcaption>` bao gồm `sourceType \|\| capturedAt \|\| category \|\| caption`, dùng `<MetaList showDotFrom="sm">` phân biệt `Ảnh thực địa` và `Phối cảnh 3D · CĐT`. | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-defaults.ts` | `Orchestrator` | `L245` | Đổi category mặc định của `IMAGE_GALLERY` trong `createDefaultBlock` từ `"Nội thất"` sang `"Ngoại khu & Cảnh quan"`. | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/TimelineFields.tsx` | `Orchestrator` | `L5-L12`, `L19-L34`, `L42-L59`, `L62-L67`, `L132-L424` | Thêm banner hướng dẫn, bố cục 3 hàng (`kind`, `<textarea rows={2}>`, 0–8 ảnh `MediaPickerInput` `ACTUAL_PHOTO` ghi `src: asset.url` trong `onSelectAsset`), dùng `setOptionalProp`, xóa `step.image` legacy khi sửa/xóa ảnh. | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/GalleryFields.tsx` | `Orchestrator` | `L5`, `L7-L13`, `L106`, `L120-L298` | Giữ nguyên `assetKind="RENDER"`, `onSelectAsset=`, `alt: "Hình ảnh dự án"`; đổi category mặc định sang `GALLERY_CATEGORY_PRESETS[1]`; dùng `PresetOrCustomSelect`, thêm `sourceType` + `capturedAt` qua `setOptionalProp` và tự suy luận trong `onSelectAsset`. | `Có` |
| `web/src/lib/mcp/internal-resources.ts` | `Orchestrator` | `L16`, `L35`, `L66-L67`, `L96-L99` | Bổ sung `galleryCategoryPresets`, cập nhật schema `IMAGE_GALLERY.images` (`sourceType`, `capturedAt`) và `TIMELINE_PROGRESS.steps` (`usageNotice`, `kind`, `images`). | `Có` |
| `.agents/skills/ingest-project-draft/SKILL.md` | `Orchestrator` | `L66` | Nhắc gắn ảnh công trường `ACTUAL_PHOTO` vào `TIMELINE_PROGRESS.steps[].images[]` với `kind: "field_log"`, không nhét lịch `%` thanh toán vào `TIMELINE_PROGRESS`, và gắn `sourceType` cho `IMAGE_GALLERY`. | `Có` |
| `web/scripts/test-domain-services.ts` | `Orchestrator` | `L190-L211`, `L7091-L7407` | Thêm unit test cho `normalizeTimelineStepImages`, `extractLatestFieldInspection`, `collectLatestFieldPhotos`, `resolveGallerySourceType`, `timelineBlockDataSchema`, `galleryBlockDataSchema`. | `Có` |
| `web/scripts/test-media-dam.ts` | `Orchestrator` | `L543-L603` | Thêm test xác minh `extractProjectMediaSlots` nhận đủ URL trong `TIMELINE_PROGRESS.steps[].images[].src` và legacy `step.image`. | `Có` |
| `web/scripts/test-admin-contracts.mjs` | `Orchestrator` | `L1541-L1603` | Thêm contract test cho `TimelineFields.tsx`, `GalleryFields.tsx`, và `block-defaults.ts`. | `Có` |
| `web/scripts/test-layout-contracts.mjs` | `Orchestrator` | `L600-L729` *(gồm cả test bỏ `ProjectHighlightsSection` có sẵn trước khi chạy SPEC)* | Thêm layout contract test cho vị trí `FieldInspectionSummarySection`, `TimelineBlock` sạch không `grayscale`/`opacity-80`/`<ZoomIn`, `ProjectDetailTabs` `targetId` scroll, `ProjectHeaderSection` Slide 1 provenance, `ProjectHeroGallery`/`GalleryBlock` nhãn nguồn. | `Có` |
| `web/scripts/test-internal-mcp-contracts.ts` | `Orchestrator` | `L20`, `L1165-L1193` | Thêm test xác minh `hosochungcu://specs/project-blocks` trả `galleryCategoryPresets`, `sourceType`/`capturedAt`, và `TIMELINE_PROGRESS` field-log schema. | `Có` |
| `specs/2026-12-29-field-inspection-timeline-and-media-provenance/report.md` *(mới)* | `Orchestrator` | Toàn file | Báo cáo nghiệm thu thực thi SPEC. | `Có` |

- **File ngoài `OWNS` bị chạm trong đợt thực thi này:** `Không có`.
  *(Ghi chú pre-existing dirty state trước khi chạy `/run-spec`: `web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectQualityEditor.tsx` [modified] và `web/src/features/projects/components/detail/ProjectHighlightsSection.tsx` [deleted] là thay đổi từ đợt gỡ bỏ `ProjectHighlightsSection` trước đó, được giữ nguyên tuyệt đối không đụng tới.)*

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy lại trọn bộ tại `cwd: web/` sau vòng vá kiểm toán chéo 1 P1 + 2 P2 ngày `2026-12-29` — exit code 0 toàn bộ chuỗi)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `Exit code 0`, `Generated Prisma Client (7.10.1)`, `.cloudflare/types/index.d.ts`, `tsc --noEmit` 0 errors. |
| `pnpm lint` | `PASS` | `Exit code 0`, `eslint` 0 errors, 0 warnings. |
| `pnpm test` | `PASS` | `TOTAL tests=241 pass=241 fail=0 skipped=0` (đủ 18 suites; các suite `test-media-dam-ui.ts`, `test-media-pipeline.ts`, `test-image-presentation.ts` giữ nguyên xanh 100%). |
| `pnpm build` | `PASS` | `Exit code 0`, `built in 2.29s`, `Build complete.` |
| `pnpm seo:release-check` | `PASS` | `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome pnpm layout:check` | `PASS` | `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` (`EXIT_CODE=0`) |
| `pnpm prisma:validate` | `N/A` | SPEC không thay đổi Prisma schema hay migration D1. |

---

## 3. Kiểm tra UI `pnpm layout:check` (Playwright headless)

- **Trang đã kiểm tra:** 10 route công khai mặc định của `scripts/verify-layout-invariants.mjs` (bao gồm `/projects/starlake-the-prime-k8ct1` có `TIMELINE_PROGRESS` với ảnh thực địa để kích hoạt `FieldInspectionSummarySection` và thanh chú thích `ProjectHeroGallery`).
- **Console errors / runtime / hydration errors:** `0` (`LAYOUT_INVARIANTS_OK`)

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (tràn ngang, `<h1>`, `.metric-value`, `MetaList`) |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` | `PASS` | 10/10 route × 2 theme pass; thanh chú thích `ProjectHeroGallery` xếp dọc gọn (`flex-col sm:flex-row`) không ép chữ, `FieldInspectionSummarySection` không tràn ngang. |
| `480px` | `PASS` | `PASS` | 10/10 route × 2 theme pass. |
| `1440px` | `PASS` | `PASS` | 10/10 route × 2 theme pass. |

---

## 4. Kết quả kiểm định chống gian lận test

- [x] Không xóa hay làm yếu assertion/test case cũ (đã giữ nguyên `assetKind="RENDER"`, `onSelectAsset=`, `Hình ảnh dự án` ở `GalleryFields.tsx`, `aspect-[16/10]` ở `ProjectHeroGallery.tsx`, và toàn bộ test cũ).
- [x] Không thêm `.skip` / `.todo` / tắt check (`git diff` grep trả `CLEAN: zero anti-test-gaming patterns found`).
- [x] Không mock giả logic nghiệp vụ lõi để ép xanh test (kiểm thử trực tiếp `normalizeTimelineStepImages`, `extractLatestFieldInspection`, `collectLatestFieldPhotos`, `resolveGallerySourceType`, `extractProjectMediaSlots`, Zod schemas).
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` trái quy chuẩn.
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `wc -l`, `git status --short`, và `git diff -U0`.

**Ghi chú sửa lỗi & kiểm toán chéo:**
1. Lần chạy đầu `pnpm typecheck` dừng ở `TimelineFields.tsx:27` (`TS2322`: `NormalizedTimelineImage` không có index signature `[x: string]: JsonValue`). Đã map tường minh các trường `src`, `alt?`, `caption?`, `capturedAt?` thành `TimelineStepImage` tại `L23-L33` (không dùng ép kiểu).
2. **Vòng kiểm toán chéo (`2026-12-29 15:30`):** vá trực tiếp 1 P1 (`ProjectDetailTabs.tsx` chuyển `pendingTargetIdRef.current = null` vào trong callback `requestAnimationFrame` để không bị rơi cuộn dưới StrictMode/re-render) và 2 P2 (`TimelineBlock.tsx` thêm `isFieldLogTimelineStep` đồng bộ điều kiện nhãn `Khảo sát thực địa` và zoom `meta` với `field-log.ts`; `ProjectHeaderSection.tsx` đọc đầy đủ `allFieldPhotos` cho Slide 1 và chèn tối đa `MAX_HERO_FIELD_PHOTOS = 3` ảnh thực địa bổ sung vào Slide 2+), chạy lại trọn bộ pipeline (`typecheck`, `lint`, `241/241` tests, `build`, `seo:release-check`, `60/60` `pnpm layout:check`) và chốt `DONE`.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có` (toàn bộ yêu cầu gốc + 11 chốt tiền kiểm + 1 P1 / 2 P2 sau audit đều đã hoàn tất và xác minh xanh 100%).
- **Việc hậu thực thi (ngoài code commit):**
  - Chưa chạy `git commit`, `git push`, hoặc `pnpm run deploy` theo đúng quy định `run-spec` (lưu ý tách riêng 2 file dirty có sẵn từ đợt gỡ `ProjectHighlightsSection` khi commit).
  - Sau khi deploy bản mới, chủ dự án có thể dùng Admin hoặc Internal MCP để biên tập lại `TIMELINE_PROGRESS` của `Maison Privée` (tách lịch % thanh toán sang `SALES_POLICY`, gắn ảnh thực địa `kind: "field_log"`) và gắn `sourceType: "render"` cho ảnh phối cảnh 3D trong `IMAGE_GALLERY`.
