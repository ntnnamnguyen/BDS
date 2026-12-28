# SPEC (Pha 2/2): Media DAM Admin UI · `MediaScopeContext` · Preview 768px & Trình Biên Tập

> **Trạng thái:** `DONE` *(Audit PASS 2026-12-28 — 17/17 OWNS, 220/220 tests pass across 18 suites)*
> **Ngày tạo:** `2026-12-28`
> **Chuỗi triển khai:** `Pha 2/2` *(Điều kiện tiên quyết: hoàn tất và commit `specs/2026-12-28-media-dam-core-and-mcp/spec.md`)*
> **Người lập SPEC (Architect):** Gemini + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Không (chỉ cập nhật client-compress.ts, Admin UI /admin/media, MediaScopeContext/MediaPickerInput và dialog biên tập trong /admin/projects & /admin/content)`
> **Ảnh hưởng Prisma/D1:** `Không (toàn bộ schema, migration 0016, services, actions và upload route đã hoàn tất ở Pha 1)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống:

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator** · Workers: **Helium** · `@verifier`: **Model khác** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (`client-compress.ts` preview 768px + `CHART_MAP` 3600px → `MediaScopeContext` + `MediaPickerInput` + `MediaLibraryModal` → trang `/admin/media` + `MediaMetadataDialog` → nối vào Editor Dự án/Bài viết/CSBH → contract tests & full verification gate)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | Single Agent | **Helium** |

**Lý do chọn chế độ cho Pha 2:** Chỉ gồm **17 file** (chủ yếu Admin UI + `client-compress.ts` + 1 file test mới) nhưng `MediaPickerInput`, `MediaLibraryModal`, `MediaScopeContext` và các editor phụ thuộc chặt vào props/callback chung (`scope`, `assetKind`, `onSelectAsset`). Chạy 1 luồng **Orchestrator** giữ props đồng nhất và tránh xung đột build.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope — Pha 2: Trải nghiệm Quản trị DAM, Nén Preview 768px & Context Biên tập)

Hoàn thiện giao diện quản trị và quy trình upload/chọn ảnh trên Admin UI để tận dụng đầy đủ tầng lưu trữ DAM 3 lớp đã xây ở Pha 1: tự động sinh ảnh preview 768px trên trình duyệt (giảm tải tuyệt đối cho Cloudflare Workers), tự động gắn `scopes` + `assetKind` ngay khi upload trong trình biên tập Dự án/Bài viết, và cung cấp đầy đủ công cụ lọc đa chiều, sửa metadata/xác nhận `VERIFIED`, gán phạm vi hàng loạt và đồng bộ lại tham chiếu `USAGE` khi cần.

#### 1. Nén ảnh trình duyệt & Sinh Preview 768px (`web/src/features/media/client-compress.ts`)
- **Giữ nguyên** `CLIENT_COMPRESS_CONFIG` và hành vi tương thích ngược của `compressMediaFileForUpload(file, folderOrKind, options)` (đảm bảo toàn bộ `test 8` trong `web/scripts/test-media-pipeline.ts` pass không cần sửa).
- Mở rộng chế độ nét cao (`3600px` / WebP `0.94`, giữ PNG `<= 2.5 MB`) cho cả **`FLOOR_PLAN` và `CHART_MAP`** *(ngoài `"floor-plans"` cũ)*.
- Thêm `generateMediaPreviewForUpload(file: File): Promise<File | null>`:
  - Dùng `ImageBitmap` + canvas tạo bản preview WebP cạnh lớn nhất `768px`, quality `0.78`.
  - Bỏ qua PDF, SVG, GIF (trả `null`).
  - Fail-safe trả `null` nếu môi trường không có `createImageBitmap`/canvas (như Node.js test) hoặc nếu file tạo ra vượt quá `512 KB` (`524_288` bytes) thì thử giảm quality xuống `0.68` trước khi fallback `null`.

#### 2. Context Phạm vi & Bộ chọn Media dùng chung (`web/src/features/media/components/`)
- **`MediaScopeContext.tsx` *(NEW)*:** Export `MediaScopeValue` (`{ entityType: MediaEntityType; entityId: string; label?: string }`), `MediaScopeProvider` và `useMediaScope()`.
- **`MediaPickerInput.tsx`:**
  - Tự nhận `scope` từ `useMediaScope()` (có prop `scope` để override khi cần).
  - **Suy luận `assetKind` tự động cho 29 caller cũ:** Thêm prop optional `assetKind?: MediaAssetKind`. Nếu caller chỉ truyền prop `folder` cũ (`"projects"`, `"floor-plans"`, `"facilities"`, `"documents"`, `"general"`) mà chưa truyền `assetKind`, tự động suy luận bằng `resolveAssetKindFromFolder(folder)` — **không** để ảnh upload từ các block cũ rơi mặc định về `EDITORIAL`.
  - Khi upload trực tiếp từ `MediaPickerInput`: nén bằng `compressMediaFileForUpload` theo `assetKind`/folder, tạo preview bằng `generateMediaPreviewForUpload`, gửi kèm `assetKind`, `scopes` (JSON từ context/prop), và `preview` (nếu có) vào `POST /api/admin/media/upload`. Hiển thị thông báo gọn nếu server trả `deduplicated: true`.
  - Bổ sung callback `onSelectAsset?: (asset: MediaItem) => void` (gọi khi chọn từ modal hoặc sau khi upload thành công).
  - **Bất biến bắt buộc (`test-media-pipeline.ts` test 6):** Tiếp tục render ảnh bằng `<ResponsiveImage>`, không import `next/image`, không dùng thẻ `<img>` thô, giữ nguyên chặn `image/svg+xml`.
- **`MediaLibraryModal.tsx`:**
  - Nhận `scope` (từ prop hoặc `useMediaScope()`) và `defaultAssetKind`.
  - Khi có `scope`, mặc định mở tab **"Của dự án/bài viết này"** (lọc theo `entityType` + `entityId`), kèm nút chuyển nhanh sang **"Toàn thư viện"** + bộ lọc `assetKind` + ô tìm kiếm `search`.
  - Khi người dùng chọn 1 ảnh, trả đủ `MediaItem` cho callback `onSelectAsset` (đồng thời giữ tương thích callback `onSelect(url)` hiện tại).
  - **Bất biến bắt buộc (`test-media-pipeline.ts` test 6):** Tiếp tục render ảnh bằng `<ResponsiveImage>`, không import `next/image`, không dùng thẻ `<img>` thô.

#### 3. Trang Quản trị Thư viện `/admin/media` (`web/src/app/(admin)/admin/media/`)
- **`page.tsx`:**
  - Load song song danh sách gọn `projects` (`id, name`), `articles` (`id, title`) và truyền kèm `HANOI_AREAS` xuống `MediaLibraryClient` phục vụ dropdown lọc và gán phạm vi.
- **`_components/MediaUploadDropzone.tsx`:**
  - Thêm bộ chọn **Phạm vi mặc định** (`Inbox / Chưa gán`, `Dự án`, `Bài phân tích & thị trường`, `Khu vực`) và **Loại tài sản** (`8 assetKind` từ `MEDIA_ASSET_KIND_LABELS`).
  - Khi chọn `LEGAL_DOC` hoặc `SALES_DOC`, hiển thị 1 dòng lưu ý ngắn (≤ 12 từ) rằng tài liệu trong thư viện là link công khai — không tải tài liệu mật nội bộ.
  - Tự động gọi `compressMediaFileForUpload` (theo `assetKind`) + `generateMediaPreviewForUpload` và đính kèm `preview`, `assetKind`, `scopes` khi upload.
  - **Bất biến bắt buộc (`test-media-pipeline.ts` test 8):** Giữ nguyên checkbox `preserveOriginal` với id/name `media-preserve-original` và `type="checkbox"`, giữ nguyên chặn `image/svg+xml`.
- **`_components/MediaLibraryClient.tsx`:**
  - Lọc đa chiều gọi `listMediaAction`: `Phạm vi` (`Tất cả` / `Inbox chưa gán` / `Dự án` / `Bài viết` / `Khu vực` + chọn thực thể cụ thể) × `assetKind` × `aiStatus` × `usage` (`Tất cả` / `Chưa sử dụng` / `Đang sử dụng`) × `search`.
  - Hiển thị thông báo/toast rõ ràng khi upload trả `deduplicated: true` ("Ảnh đã có sẵn trong thư viện, đã tự động gắn phạm vi mới mà không tải trùng lên R2").
  - Chế độ chọn nhiều ảnh → thanh thao tác gán phạm vi hàng loạt (`batchAssignMediaScopeAction`).
  - Nút hành động gọn **"Đồng bộ lại tham chiếu"** gọi `reconcileMediaUsageLinksAction` để chủ dự án chủ động hồi phục `MediaLink(USAGE)` khi cần.
  - Quản lý trạng thái mở/đóng `MediaMetadataDialog` và cập nhật danh sách sau khi lưu.
  - **Bất biến bắt buộc (`test-media-pipeline.ts` test 8):** Giữ nguyên wiring `preserveOriginal` và `onPreserveOriginalChange`, giữ nguyên chặn `image/svg+xml`.
- **`_components/MediaAssetCard.tsx`:**
  - Hiển thị badge `assetKind`, badge `aiStatus` (`Chờ AI` / `AI đã gắn nhãn` / `Đã duyệt` / `Bỏ qua`), chip phạm vi (`Dự án` / `Bài viết` / `Khu vực`), badge `Đang dùng: N nội dung`, checkbox chọn hàng loạt và nút mở `MediaMetadataDialog`.
  - **Bất biến bắt buộc (`test-media-pipeline.ts` test 6):** Tiếp tục render ảnh bằng `<ResponsiveImage>`, không import `next/image`, không dùng thẻ `<img>` thô.
- **`_components/MediaUsageDialog.tsx`:**
  - Điều hướng link theo `ref.entityType`:
    - `"ARTICLE"` → `/admin/content/${ref.projectId}/edit` với nhãn `"Mở bài viết"`.
    - `"PROJECT"` (hoặc mặc định) → `/admin/projects/${ref.projectId}/edit` với nhãn `"Mở dự án"`.
  - Cập nhật wording hiển thị sang `"nội dung"` thay vì chỉ `"dự án"`.
- **`_components/MediaMetadataDialog.tsx` *(NEW)*:**
  - Dialog sửa `assetKind`, `title`, `altText`, `caption`, `aiSummary`, `aiTags` (nhập/xóa tag gọn), `aiStatus` *(người dùng Admin/Editor có toàn quyền chuyển sang `"VERIFIED"` — ngược với AI MCP)*, `capturedAt`, `sourceCredit` và thêm/gỡ `scopes` (`PROJECT` / `ARTICLE` / `AREA`).
  - Gọi `updateMediaMetadataAction`, báo lỗi/thành công rõ ràng và đóng/cập nhật thẻ ngay khi lưu xong.

#### 4. Tích hợp Context & Auto-fill Metadata vào Trình Biên Tập Dự Án & Bài Viết
- **`web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectPageEditorClient.tsx`:**
  - Bọc nội dung bằng `<MediaScopeProvider value={{ entityType: "PROJECT", entityId: project.id, label: project.name }}>`.
- **`web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/GalleryFields.tsx`:**
  - Nối `onSelectAsset` trên `MediaPickerInput`: tự điền `alt` từ `asset.altText || asset.title` và `caption` từ `asset.caption` **chỉ khi ô tương ứng đang trống hoặc đang là placeholder mặc định** (không ghi đè chữ biên tập viên đã gõ).
- **`web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/PolicyVersionMetadataSection.tsx`:**
  - Nâng cấp trường `sourceDocumentUrl` sang dùng `MediaPickerInput` (`accept="pdf"`, `assetKind="SALES_DOC"`, `folder="documents"`) để upload PDF CSBH tự động gắn phạm vi Dự án hiện tại.
- **`web/src/app/(admin)/admin/content/[id]/edit/_components/ArticleEditorClient.tsx`:**
  - Bọc nội dung bằng `<MediaScopeProvider value={{ entityType: "ARTICLE", entityId: article.id, label: article.title }}>`.
- **`web/src/app/(admin)/admin/content/[id]/edit/_components/InsertImageDialog.tsx`:**
  - Nối `onSelectAsset` trên `MediaPickerInput`: tự điền `alt` từ `asset.altText || asset.title` và `caption` từ `asset.caption` nếu ô đang trống.

### 2.2. Ngoài phạm vi Pha 2 (Out-of-Scope)
- Không chỉnh sửa `web/prisma/*`, `web/src/server/*`, `web/src/lib/mcp/*`, `web/src/app/api/*`, `web/src/features/media/schemas.ts`, `api.server.ts`, `actions.ts` (đều đã khóa xong ở Pha 1).
- Không sửa bất kỳ file nào thuộc Public UI (`(public)`, CSS, `DESIGN_SYSTEM.md`).
- Không thêm dependency npm mới (`web/pnpm-lock.yaml` giữ nguyên), không migrate `shadcn/ui` sang Base UI.

---

## 3. Ràng buộc dự án BDS áp dụng cho Pha 2

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs`/`node:crypto` trong bất kỳ file component hay `client-compress.ts`; `params`/`searchParams` Next.js 16 luôn `await`.
- [ ] **D1 & Prisma 7:** *(Không áp dụng — Pha 2 không đổi schema/migration).*
- [x] **Bảo mật & RBAC:** Chặn `image/svg+xml` ở cả `MediaUploadDropzone` lẫn `MediaPickerInput`; không dùng `<img>` thô hay `next/image` trên các surface media admin; không gửi dữ liệu PII vào analytics.
- [ ] **UI Editorial v4 & Layout v5 (Public):** *(Không sửa Public UI — giữ nhất quán với style shadcn/Admin hiện hữu, dùng token màu hệ thống, tránh `rounded-full` trên nút bấm/thẻ chữ).*
- [x] **SEO & Editorial Gate:** Không làm gãy `isProjectComplete`, `isPostIndexable`, hay `robots: { index: false }` tại `/admin/*`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** Chế độ **Orchestrator 1 luồng** — chỉ chạy sau khi Pha 1 đạt `PASS`. `Lane 1` sở hữu toàn bộ 17 file Pha 2, sau đó `@verifier` đối chiếu `git diff` và chạy toàn bộ gate nghiệm thu tại Mục 5 & Mục 6.

### Lane 1 — `@orchestrator-executor`
- **OWNS (chỉ được sửa/tạo 17 file sau):**
  - **Client Compression & Media Picker/Context (4):**
    - `web/src/features/media/client-compress.ts`
    - `web/src/features/media/components/MediaScopeContext.tsx` *(NEW)*
    - `web/src/features/media/components/MediaPickerInput.tsx`
    - `web/src/features/media/components/MediaLibraryModal.tsx`
  - **Admin Media Page & Components (6):**
    - `web/src/app/(admin)/admin/media/page.tsx`
    - `web/src/app/(admin)/admin/media/_components/MediaLibraryClient.tsx`
    - `web/src/app/(admin)/admin/media/_components/MediaUploadDropzone.tsx`
    - `web/src/app/(admin)/admin/media/_components/MediaAssetCard.tsx`
    - `web/src/app/(admin)/admin/media/_components/MediaUsageDialog.tsx`
    - `web/src/app/(admin)/admin/media/_components/MediaMetadataDialog.tsx` *(NEW)*
  - **Project & Article Editor Integrations (5):**
    - `web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectPageEditorClient.tsx`
    - `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/GalleryFields.tsx`
    - `web/src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/PolicyVersionMetadataSection.tsx`
    - `web/src/app/(admin)/admin/content/[id]/edit/_components/ArticleEditorClient.tsx`
    - `web/src/app/(admin)/admin/content/[id]/edit/_components/InsertImageDialog.tsx`
  - **Tests & Package Script (2):**
    - `web/scripts/test-media-dam-ui.ts` *(NEW)*
    - `web/package.json` *(chỉ nối `&& tsx --test scripts/test-media-dam-ui.ts` vào `scripts.test`, không thêm dependency)*
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - Toàn bộ file ngoài danh sách 17 file `OWNS` (bao gồm toàn bộ tầng Prisma, Server, API Route và MCP đã chốt ở Pha 1)
  - `web/pnpm-lock.yaml`, `web/cloudflare.config.ts`, `web/src/proxy.ts`, `web/src/lib/rbac.ts`, toàn bộ route `(public)`
  - Tuyệt đối không xóa hoặc sửa bất kỳ assertion nào trong `web/scripts/test-media-pipeline.ts`, `web/scripts/test-media-dam.ts`, `web/scripts/test-internal-mcp-contracts.ts` hay các file test cũ khác.
- **DONE MEANS:**
  - Hoàn tất đầy đủ 4 hạng mục In-Scope Pha 2 bám sát Mục 3.
  - Báo cáo `[done]` kèm `repo-relative paths`, `1-based line numbers` và đầu ra thực tế của toàn bộ lệnh nghiệm thu tại Mục 5.

### Verifier Lane — `@verifier`
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, viết báo cáo vào `specs/2026-12-28-media-dam-admin-ui-and-scope-context/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Kiểm chéo 100% file path và số dòng với `git diff` thực tế.
  - Chạy trọn bộ lệnh Mục 5 và đối chiếu Checklist chống gian lận test ở Mục 6.
  - Chỉ ký `PASS` khi mọi gate xanh hoàn toàn.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung
- **Tìm kiếm trong shell:** Dùng `grep -rn` hoặc `git grep -n` (không dùng `rg`).
- [ ] **Prisma schema đổi:** Không áp dụng (Pha 2 không sửa Prisma).
- [ ] **UI Public đổi (`pnpm layout:check`):** Không áp dụng (Pha 2 không sửa Public UI).
- [x] **Test mới bắt buộc (`web/scripts/test-media-dam-ui.ts`, nối vào `scripts.test`):** Phủ đủ **6 nhóm test case**:
  1. **`client-compress.ts` High-res `CHART_MAP` & Preview 768px:** `FLOOR_PLAN` và `CHART_MAP` cùng áp dụng profile `3600px` / WebP `0.94` / PNG `<= 2.5 MB`; `generateMediaPreviewForUpload` bỏ qua PDF, SVG, GIF và fail-safe trả `null` trên môi trường không có canvas/ImageBitmap (Node.js).
  2. **`MediaPickerInput` & Tương thích 29 caller cũ:** Tự suy luận `assetKind` qua `resolveAssetKindFromFolder` khi không có prop `assetKind`; đọc `useMediaScope()`; gọi `generateMediaPreviewForUpload` và gửi `preview` + `scopes` + `assetKind` khi upload; hỗ trợ callback `onSelectAsset`.
  3. **`MediaScopeProvider` & Editor Wiring:** `ProjectPageEditorClient` bọc `MediaScopeProvider` với `PROJECT`; `ArticleEditorClient` bọc `MediaScopeProvider` với `ARTICLE`; `GalleryFields` và `InsertImageDialog` nối `onSelectAsset` tự điền `alt`/`caption` có điều kiện; `PolicyVersionMetadataSection` dùng `MediaPickerInput` với `accept="pdf"` và `assetKind="SALES_DOC"`.
  4. **Admin Media Library Controls:** `MediaLibraryClient` wire đủ bộ lọc đa chiều (`assetKind`, `aiStatus`, `usage`, `scope`), xử lý thông báo `deduplicated`, nối `batchAssignMediaScopeAction`, `reconcileMediaUsageLinksAction` và `MediaMetadataDialog`; `MediaUploadDropzone` có cảnh báo link công khai cho `LEGAL_DOC`/`SALES_DOC`.
  5. **`MediaUsageDialog` & `MediaMetadataDialog`:** `MediaUsageDialog` điều hướng `ARTICLE` → `/admin/content/{id}/edit` và `PROJECT` → `/admin/projects/{id}/edit`; `MediaMetadataDialog` cho phép Human chọn `VERIFIED` và gọi `updateMediaMetadataAction`.
  6. **Bảo toàn bất biến Media Pipeline:** Xác nhận `MediaAssetCard`, `MediaLibraryModal`, `MediaPickerInput` giữ `<ResponsiveImage>` (không `<img>`/`next/image`), `MediaUploadDropzone` + `MediaLibraryClient` giữ `preserveOriginal` và chặn SVG.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Tuyệt đối không sửa/xóa bất kỳ file test cũ nào (đặc biệt `test-media-pipeline.ts` và `test-media-dam.ts` phải xanh nguyên bản).
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không stub cứng `true` để vượt qua kiểm thử.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file trong `git status --short` đều thuộc danh sách 17 file `OWNS` (hoặc `specs/2026-12-28-media-dam-admin-ui-and-scope-context/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi đường dẫn file, số dòng và log kiểm thử trong `report.md` đều khớp thực tế.

---

## 7. Prompt bàn giao sang Antigravity App (Pha 2)

Chỉ chạy sau khi Pha 1 (`specs/2026-12-28-media-dam-core-and-mcp/spec.md`) đã đạt `PASS` và commit sạch. Copy nguyên khối dưới đây dán vào Antigravity App:

```text
/run-spec specs/2026-12-28-media-dam-admin-ui-and-scope-context/spec.md
Thực thi theo đúng chế độ trong Mục 1 của SPEC (Pha 2/2, kế thừa toàn bộ nền tảng DAM/MCP đã hoàn tất ở Pha 1). Tuân thủ tuyệt đối danh sách 17 file OWNS / MUST NOT TOUCH, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ và ghi đầy đủ kết quả vào specs/2026-12-28-media-dam-admin-ui-and-scope-context/report.md.
```
