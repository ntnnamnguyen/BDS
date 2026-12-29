# SPEC: Internal MCP Media Upload Endpoint & Local Folder Ingestion Helper

> **Trạng thái:** `DONE` *(Audit PASS 2026-12-29 — kiểm toán độc lập commit `b5dcfa6` + `ad20c11`, 0 P0 / 0 P1, `233/233` tests WSL pass, `node --check` OK, `sharp` cách ly sạch khỏi `web/src/`)*
> **Ngày tạo:** `2026-12-28`
> **Ngày cập nhật:** `2026-12-29` *(Vá `aiStatus` cap, chặn `Content-Length` trước `formData()`, thêm `sharp` devDependency nén ảnh + tạo preview WebP, chế độ `--manifest` batch + retry `429`, header `X-MCP-Client-Name`, và chốt `DONE` sau kiểm toán độc lập)*
> **Người lập SPEC (Architect):** Antigravity (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Không`
> **Mức độ ảnh hưởng Admin UI:** `Không (chỉ tái sử dụng helper parseDamUploadOptions trong POST /api/admin/media/upload, giữ 100% tương thích ngược và mọi assertion bảo mật cũ)`
> **Ảnh hưởng Prisma/D1:** `Không (tái sử dụng bảng Media, media_links và uploadMediaFile() hiện có; chỉ thêm cờ tùy chọn allowAutoVerify?: boolean vào UploadMediaOptions)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống (chỉ dùng `/swarm` khi công việc tách được thành các làn độc lập — tránh chạy `/swarm` cho tác vụ tuần tự hoặc sửa chồng file):

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (`media.service.ts` `allowAutoVerify` + `media-upload-form.ts` → refactor Admin upload route + tạo MCP upload route → `internal-resources.ts` → cài `sharp` devDep & tạo `mcp-upload-media.mjs` → `test-internal-mcp-contracts.ts`)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | **Single Agent** | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Các file của SPEC phụ thuộc tuần tự từ shared `FormData` helper + tùy chọn `allowAutoVerify` sang 2 route handler, resource discovery, script CLI nén ảnh/batch và contract test; không đổi schema D1. Chạy 1 luồng **Orchestrator (Neon + Helium)** đảm bảo tái sử dụng chính xác helper, giữ nguyên 100% bảo mật cũ và không xung đột artifact sinh tự động (`web/src/generated/prisma/`, `.vinext/`, `dist/`).

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Hiện tại Internal MCP Server (`/api/mcp/internal`) đã hỗ trợ tạo/sửa `DRAFT` dự án, CSBH, bài viết, POI và 3 tool DAM (`list_media_assets`, `inspect_media_asset`, `update_media_metadata`), nhưng **chưa có cổng upload tệp nhị phân bằng Bearer token**. Cổng duy nhất hiện nay (`POST /api/admin/media/upload`) yêu cầu cookie session Admin + CSRF Same-Origin.

SPEC này mở khóa luồng tự động hóa đăng tải dự án để AI agent (như Antigravity) đọc ảnh & tài liệu trực tiếp từ thư mục máy tính của chủ dự án, **tự động nén ảnh sang WebP + sinh ảnh preview WebP ≤ 768px ở local (khớp quy chuẩn `client-compress.ts`)**, upload đơn lẻ hoặc theo lô (`--manifest`) lên Cloudflare R2 + D1 qua endpoint `multipart/form-data` riêng, nhận URL `/api/media/...` và gắn thẳng vào bản nháp dự án/bài viết mà **không truyền base64 qua JSON-RPC**.

```mermaid
sequenceDiagram
  participant Local as Thư mục ảnh & tài liệu (Máy tính)
  participant Agent as Antigravity Agent
  participant CLI as mcp-upload-media.mjs (sharp + batch)
  participant MCP as /api/mcp/internal (JSON-RPC)
  participant Upload as /api/mcp/internal/media/upload (Multipart)
  participant DAM as uploadMediaFile() -> R2 + D1 + Audit

  Agent->>Local: Đọc tài liệu + xem ảnh để phân loại & viết alt/caption
  Agent->>MCP: create_project_draft (lấy projectId)
  Agent->>CLI: Chạy --manifest (hoặc --file) với metadata + projectId
  CLI->>CLI: sharp: .rotate() + nén WebP (2400/3600px) + tạo preview (768px <=512KB)
  CLI->>Upload: POST multipart/form-data (Bearer + X-MCP-Client-Name + file + preview)
  Upload->>Upload: Rate limit -> Auth Bearer -> RBAC media:write -> Content-Type -> Content-Length (<=16.5MB) -> Chặn SVG & >15MB
  Upload->>DAM: allowAutoVerify: false -> SHA-256 dedupe -> R2 + D1 (aiStatus<=ANALYZED) + Audit Log
  DAM-->>CLI: { success: true, media: { id, url: "/api/media/..." }, deduplicated } (tự chờ Retry-After nếu 429)
  CLI-->>Agent: JSON tổng hợp danh sách media URL
  Agent->>MCP: update_project_draft (gắn URL /api/media/... vào thumbnail & các block)
  Agent->>MCP: check_project_completeness -> trả adminEditUrl cho người duyệt Xuất bản
```

#### 1. Cờ `allowAutoVerify` trong `web/src/server/media/media.service.ts` *(Sửa hẹp)*
- **Chỉ sửa đúng 2 điểm trong `media.service.ts`:**
  1. Bổ sung `allowAutoVerify?: boolean;` vào `UploadMediaOptions` (mặc định `true` để giữ nguyên 100% hành vi của Admin UI).
  2. Khi tính `aiStatus` cho ảnh mới tạo (không phải `raw`/PDF):
     - Nếu `title && altText`: gán `options.allowAutoVerify === false ? MediaAiStatus.ANALYZED : MediaAiStatus.VERIFIED`.
     - Ngược lại: giữ `MediaAiStatus.PENDING`.
- Đảm bảo **không bao giờ tự gán `aiStatus: "VERIFIED"` qua MCP**, đúng nguyên tắc DAM (`internal-resources.ts:261`: chỉ người duyệt mới được chuyển lên `VERIFIED`).

#### 2. Shared DAM FormData Parser — `web/src/server/media/media-upload-form.ts` *(Mới)*
- Tách logic parse & validate `FormData` dùng chung cho cả `POST /api/admin/media/upload` và `POST /api/mcp/internal/media/upload`:
  - Export hằng số `MAX_MCP_MULTIPART_CONTENT_LENGTH_BYTES = MAX_MEDIA_FILE_SIZE_BYTES + MAX_MEDIA_PREVIEW_SIZE_BYTES + 1024 * 1024` (~16.5 MB) dùng để chặn sớm qua header `Content-Length` trước khi gọi `request.formData()`.
  - Export `parseDamUploadOptions(formData: FormData)`: parse và validate `folder`, `assetKind` (8 giá trị enum trong `MEDIA_ASSET_KINDS`), `scopes` (chuỗi JSON parse và validate bằng `mediaScopeInputSchema.array()`, hỗ trợ `PROJECT` / `ARTICLE` / `AREA`), `preview` (`File`, `size > 0`, `<= MAX_MEDIA_PREVIEW_SIZE_BYTES` 512 KB, chặn tuyệt đối `isSvgFile`), và `title`, `altText`, `caption`, `capturedAt`, `sourceCredit` (trim, rỗng → `null`).
  - Export `parseMediaUploadForm(formData: FormData)`: kiểm tra `file` (`File`, `size > 0`, `<= MAX_MEDIA_FILE_SIZE_BYTES` 15 MB, chặn tuyệt đối `isSvgFile`) rồi gọi `parseDamUploadOptions(formData)`.
- Trả về kết quả có kiểu tường minh `{ ok: true; ... }` hoặc `{ ok: false; status: number; code: string; error: string }` để từng route tự gắn security header riêng.

#### 3. Refactor `web/src/app/api/admin/media/upload/route.ts` *(Sửa)*
- Tái sử dụng `parseDamUploadOptions(formData)` từ `web/src/server/media/media-upload-form.ts` để loại bỏ trùng lặp logic parse metadata/scopes/preview.
- **Ranh giới refactor bắt buộc** (để giữ nguyên 100% các chuỗi tĩnh được kiểm tra bởi `web/scripts/test-admin-contracts.mjs` và `web/scripts/test-media-pipeline.ts` mà không sửa file test):
  - **Giữ tường minh trực tiếp trong `route.ts`:**
    - `hasValidSameOrigin(request)` trả HTTP `403`.
    - `isBasicAuthTransitionalMode` + `isValidAdminAuthorization`.
    - `requireAdminPermission("media:write")` chạy **trước** `request.formData()`.
    - Kiểm tra `fileEntry.size > MAX_MEDIA_FILE_SIZE_BYTES` và `isSvgFile(fileEntry)` trực tiếp trong `POST` (không giấu hai guard này vào helper ngoài đối với route Admin).
    - Gọi `uploadAdminMedia(` và `revalidatePath("/admin/media")`.

#### 4. Internal MCP Media Upload Route — `web/src/app/api/mcp/internal/media/upload/route.ts` *(Mới)*
- `export const dynamic = "force-dynamic"`.
- Mọi response đều gắn bộ security header chuẩn giống `/api/mcp/internal/route.ts`:
  - `Cache-Control: private, no-store`
  - `X-Robots-Tag: noindex, nofollow`
  - `X-Content-Type-Options: nosniff`
  - `X-Frame-Options: DENY`
- **Thứ tự bảo vệ bắt buộc trong `POST(request)`:**
  1. `enforceInternalMcpRateLimit(request)` (dùng chung `INTERNAL_MCP_LIMITER`, 60 req / 60s).
  2. `authenticateInternalMcpRequest(request)` (dual-mode `Bearer MCP_INTERNAL_TOKEN` hoặc OAuth 2.1 `hscc_at_*` + Origin guard; đọc `x-mcp-client-name` cho `auth.actor`) — **PHẢI chạy trước `request.formData()`** để chặn upload 15 MB chưa xác thực và không ghi rác D1 `audit_logs`.
  3. Kiểm tra RBAC tường minh: `hasAdminPermission(auth.actor.role, "media:write")` (trả `403` `ADMIN_PERMISSION_REQUIRED` nếu không có quyền; vai trò `EDITOR` đã có sẵn quyền `media:write` trong `web/src/lib/rbac.ts`).
  4. Kiểm tra header `Content-Type` chứa `multipart/form-data` (trả `415` `MCP_UNSUPPORTED_MEDIA_TYPE` nếu sai).
  5. **Kiểm tra sớm header `Content-Length` trước `request.formData()`:** Nếu có `content-length` là số hữu hạn và lớn hơn `MAX_MCP_MULTIPART_CONTENT_LENGTH_BYTES` (~16.5 MB) → trả ngay HTTP `413 MEDIA_FILE_TOO_LARGE`, tránh làm tràn RAM 128 MB của isolate `workerd` khi gặp sales kit PDF nặng.
  6. Đọc `request.formData()`, validate `file` (≤ 15 MB, chặn `isSvgFile`) và các tùy chọn DAM qua `parseMediaUploadForm(formData)` từ `web/src/server/media/media-upload-form.ts`.
  7. Chuyển `file` (và `previewFile` nếu có) sang `Buffer` bằng `Buffer.from(await file.arrayBuffer())` (tương thích `workerd` + `nodejs_compat`, **không** dùng `node:fs`, `node:crypto` hay `sharp`), rồi gọi trực tiếp `uploadMediaFile(rawFile, { ...options, allowAutoVerify: false }, auth.actor)` (tái sử dụng SHA-256 dedupe, lưu R2 phẳng theo ngày, ghi D1 `Media` + `media_links`, ghi `audit_logs`, và giới hạn `aiStatus` tối đa là `ANALYZED`).
  8. Gọi `revalidatePath("/admin/media")` và trả `{ success: true, media, deduplicated }` với HTTP `201` (tạo mới) hoặc `200` (`deduplicated: true`).
- Ánh xạ lỗi nhất quán: `isDatabaseSchemaNotReadyError` → `503 D1_SCHEMA_NOT_READY`; `ApiError` → `error.status` + `error.code`; lỗi ngoài dự kiến → `500 MEDIA_UPLOAD_FAILED` (ghi log qua `logUnexpectedActionError`).
- Export `GET` handler trả `405 Method Not Allowed` kèm `Allow: POST` sau khi qua rate-limit + auth (đồng bộ với `/api/mcp/internal/route.ts`).
- Lưu ý: `/api/mcp/internal/*` đã nằm ngoài `matcher` của `web/src/proxy.ts` và đã được disallow trong `web/src/app/robots.ts`.

#### 5. MCP Resource Discovery — `web/src/lib/mcp/internal-resources.ts` *(Sửa)*
- Bổ sung trường `uploadEndpoint` vào `MEDIA_DAM_TAXONOMY_SPEC` (`hosochungcu://specs/media-dam-taxonomy`), mô tả rõ:
  - Endpoint: `POST /api/mcp/internal/media/upload`
  - Auth: `Authorization: Bearer <MCP_INTERNAL_TOKEN | hscc_at_*>` + khuyến nghị header `X-MCP-Client-Name`
  - `Content-Type`: `multipart/form-data` (trần `Content-Length` ~16.5 MB)
  - Các trường: `file` (bắt buộc, ≤ 15 MB, JPEG/PNG/WEBP/AVIF/GIF/PDF, cấm SVG), `preview` (tùy chọn, ≤ 512 KB raster, cấm SVG), `assetKind` (1 trong 8 loại), `scopes` (mảng JSON `{ entityType, entityId }`), `folder`, `title`, `altText`, `caption`, `capturedAt`, `sourceCredit`
  - Quy tắc `aiStatus`: ảnh upload qua MCP có `title` + `altText` chỉ được gán tối đa `ANALYZED` (không bao giờ tự `VERIFIED`)
  - Cơ chế SHA-256 tự động dedupe (HTTP `200`, `deduplicated: true`, tự gộp `scopes` mới)
  - Gợi ý dùng CLI `web/scripts/mcp-upload-media.mjs` (hỗ trợ nén WebP + tạo preview 768px + `--manifest` batch + retry `429`)
  - Cảnh báo bucket công khai và giới hạn `INTERNAL_MCP_LIMITER` dùng chung (60 req / 60s).

#### 6. Cài `sharp` (`devDependency`) & Script CLI Ingestion — `web/package.json`, `web/pnpm-lock.yaml`, `web/scripts/mcp-upload-media.mjs` *(Mới)*
- Cài `sharp` vào `devDependencies` của `web/package.json` (`cd web && pnpm add -D sharp`). **Tuyệt đối không import `sharp` ở bất kỳ file nào trong `web/src/**`** (chỉ dùng trong `web/scripts/mcp-upload-media.mjs` chạy ở máy local).
- `web/scripts/mcp-upload-media.mjs` (Node ESM chạy mượt trên Windows PowerShell 5.1, WSL Ubuntu và macOS — dùng `fetch`, `FormData`, `Blob`, `node:fs/promises`, `node:path`, `node:util` `parseArgs`, và `sharp`):
  - **Biến môi trường:**
    - `MCP_INTERNAL_TOKEN` (bắt buộc — thoát mã lỗi khác `0` kèm hướng dẫn nếu thiếu; **tuyệt đối không in giá trị token**).
    - `MCP_BASE_URL` (mặc định `http://localhost:3001`).
  - **Header định danh audit:** Luôn gửi `X-MCP-Client-Name` (mặc định `antigravity-media-cli`, ghi đè bằng `--client-name <name>`).
  - **Nén ảnh & tạo preview WebP local (mặc định BẬT, khớp hằng số `web/src/features/media/client-compress.ts`):**
    - Từ chối ngay `.svg` trước khi đọc/gọi mạng; báo lỗi rõ ràng với `.heic`/`.heif` hoặc định dạng không hỗ trợ yêu cầu chuyển sang JPEG/PNG/WebP.
    - Bỏ qua nén & bỏ qua tạo preview đối với `.pdf` và `.gif` (đẩy nguyên bản).
    - Với ảnh raster (`.jpg`, `.jpeg`, `.png`, `.webp`, `.avif`):
      - Luôn chạy `.rotate()` để tự xoay đúng hướng EXIF và tự động loại bỏ EXIF/GPS.
      - **Ảnh chi tiết kỹ thuật** (`assetKind` là `FLOOR_PLAN` hoặc `CHART_MAP`, hoặc `folder` là `floor-plans`): giữ nguyên nếu là `.png` và `<= 2.5 MB`; nếu cần nén thì cạnh dài tối đa `3600px`, `withoutEnlargement: true`, WebP `quality: 94`.
      - **Ảnh thường** (các loại còn lại): cạnh dài tối đa `2400px`, `withoutEnlargement: true`, WebP `quality: 88`.
      - Nếu buffer WebP nén ra **lớn hơn hoặc bằng** file gốc → giữ nguyên file gốc.
      - **Tạo preview WebP tự động** (nếu không truyền `--preview <path>` và không bật `--no-preview`): cạnh dài tối đa `768px`, `withoutEnlargement: true`, WebP `quality: 78`; nếu vẫn `> 512 KB` thì thử lại `quality: 68`; nếu vẫn `> 512 KB` thì bỏ qua preview thay vì gây lỗi upload.
      - Cờ `--preserve-original`: bỏ qua nén file chính (nhưng **vẫn tạo `preview` WebP 768px** trừ khi kèm `--no-preview`).
      - Cờ `--no-preview`: tắt tự động tạo preview.
  - **Chế độ đơn lẻ (`--file <path>`):**
    - Tham số: `--file <path>`, `--preview <path>`, `--asset-kind <kind>`, `--project-id <id>`, `--article-id <id>`, `--area <areaKey>`, `--scopes <json>`, `--folder <name>`, `--title <text>`, `--alt <text>`, `--caption <text>`, `--captured-at <text>`, `--source-credit <text>`, `--preserve-original`, `--no-preview`, `--client-name <name>`, `--max-retries <n>`.
    - In JSON gọn `{ ok, status, deduplicated, compression: { skipped, originalBytes, uploadedBytes, previewBytes }, media: { id, url, publicId, assetKind, aiStatus, scopes } }` ra `stdout` (hoặc JSON lỗi ra `stderr` với exit code khác `0`).
  - **Chế độ hàng loạt (`--manifest <path.json>`):**
    - Cấu trúc manifest JSON:
      ```json
      {
        "defaults": {
          "projectId": "proj_123",
          "sourceCredit": "Chủ đầu tư",
          "preserveOriginal": false,
          "noPreview": false
        },
        "items": [
          {
            "file": "./phoi-canh-tong-the.jpg",
            "assetKind": "RENDER",
            "title": "Phối cảnh tổng thể dự án",
            "alt": "Phối cảnh tổng thể dự án nhìn từ trên cao",
            "caption": "Phối cảnh tổng thể"
          }
        ]
      }
      ```
    - Đường dẫn `file` (và `preview` nếu có) dạng tương đối được phân giải theo thư mục chứa file manifest.
    - Hỗ trợ `--concurrency <1|2>` (mặc định `1`, trần cứng `2` để tránh làm tràn `INTERNAL_MCP_LIMITER`).
    - **Tự động retry khi gặp HTTP `429`:** Đọc header `Retry-After` (số giây, mặc định `60s` nếu thiếu), chờ đủ thời gian rồi thử lại tối đa `--max-retries` lần (mặc định `3`). Mọi log tiến độ/chờ `429` chỉ in ra `stderr` để `stdout` luôn là JSON sạch.
    - In JSON tổng hợp ra `stdout`: `{ ok, total, succeeded, deduplicated, failed, results: [...] }`. Nếu `failed > 0` → thoát với exit code khác `0`.

#### 7. Contract & Unit Tests — `web/scripts/test-internal-mcp-contracts.ts` *(Sửa)*
- Thêm unit test cho `web/src/server/media/media-upload-form.ts`:
  - Parse hợp lệ đủ `file`, `preview`, `assetKind`, `scopes`, `title`, `altText`, `caption`, `capturedAt`, `sourceCredit`.
  - Từ chối `file` rỗng / `> 15 MB` / file `.svg` hoặc MIME `image/svg+xml`.
  - Từ chối `preview` `> 512 KB` hoặc SVG.
  - Từ chối `assetKind` không hợp lệ và `scopes` JSON lỗi schema.
- Thêm kiểm tra tĩnh cho `web/src/server/media/media.service.ts`:
  - Khẳng định `UploadMediaOptions` có `allowAutoVerify?: boolean` và logic `aiStatus` gán `MediaAiStatus.ANALYZED` khi `allowAutoVerify === false`.
- Mở rộng Test 8 (zero-PII & `workerd` compatibility guard):
  - Thêm `"src/app/api/mcp/internal/media/upload/route.ts"` và `"src/server/media/media-upload-form.ts"` vào `allMcpFiles`.
  - Bổ sung `"sharp"` vào `forbiddenTokens` (đảm bảo `sharp` tuyệt đối không lọt vào runtime Worker).
- Thêm test hợp đồng bảo mật riêng cho `src/app/api/mcp/internal/media/upload/route.ts`:
  - Khẳng định thứ tự `enforceInternalMcpRateLimit` → `authenticateInternalMcpRequest` → `hasAdminPermission(auth.actor.role, "media:write")` → kiểm tra `content-length` (`MAX_MCP_MULTIPART_CONTENT_LENGTH_BYTES`) đều nằm **trước** `request.formData()`.
  - Khẳng định có kiểm tra `multipart/form-data` trả `415`, trả `413` khi vượt `Content-Length`, truyền `allowAutoVerify: false` xuống `uploadMediaFile`, và gắn đủ security headers (`noindex, nofollow`, `private, no-store`, `nosniff`, `DENY`).
- Khẳng định resource `hosochungcu://specs/media-dam-taxonomy` công bố `/api/mcp/internal/media/upload`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- **Không** thêm tool upload ảnh base64 vào `/api/mcp/internal` JSON-RPC và **không** nâng `MAX_MCP_BODY_BYTES` lên trên `512 KB`.
- **Không** sửa `web/prisma/schema.prisma`, SQL migrations, `web/src/server/media/media-validation.ts`, `web/src/server/media/r2-storage.ts`, `web/src/proxy.ts`, `web/src/app/robots.ts`, hay bất kỳ component UI Public/Admin nào.
- **Không** sửa hành vi mặc định của `uploadMediaFile()` ngoài việc thêm cờ tùy chọn `allowAutoVerify?: boolean`.
- **Không** mở quyền xóa media (`media:force_delete`), xuất bản (`*:publish`) hay gán `aiStatus: "VERIFIED"` qua MCP.
- **Không** thêm `sharp` vào `dependencies` (chỉ được phép nằm ở `devDependencies` cho script local) và không thay đổi kiến trúc tổng thể.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs`, `node:crypto`, hay `sharp` trong runtime request/SSR (`web/src/**`); chỉ dùng Web APIs (`FormData`, `File`, `Headers`, `Buffer` theo `nodejs_compat`); `node:fs/promises` và `sharp` chỉ được phép trong CLI script local `web/scripts/mcp-upload-media.mjs`.
- [ ] **D1 & Prisma 7:** Không sửa `schema.prisma` hay tạo migration (tái sử dụng nguyên vẹn `Media`, `media_links` và `uploadMediaFile()`).
- [x] **Bảo mật & RBAC:** Xác thực Bearer (`MCP_INTERNAL_TOKEN` / OAuth 2.1) + rate limit + Origin guard + `hasAdminPermission(auth.actor.role, "media:write")` + `Content-Length` pre-check chạy **trước** `request.formData()`; truyền `allowAutoVerify: false` để không tự gán `VERIFIED`; ghi `audit_logs` qua `uploadMediaFile()` với `auth.actor` (kèm `X-MCP-Client-Name`); chặn tuyệt đối `image/svg+xml` ở cả client CLI (`mcp-upload-media.mjs`), shared parser (`media-upload-form.ts`) lẫn server (`media-validation.ts`); không hardcode token.
- [ ] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** Không chỉnh sửa giao diện Public hoặc Admin.
- [x] **SEO & Editorial Gate:** Route mới nằm dưới `/api/mcp/internal/*` (đã bị chặn trong `robots.ts` và luôn trả header `X-Robots-Tag: noindex, nofollow`, `Cache-Control: private, no-store`).

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** 1 làn triển khai duy nhất + 1 `@verifier` chạy model khác. Không ai được ghi file ngoài danh sách `OWNS`.

### Lane 1 — `@mcp-media-upload`
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/package.json` *(chỉ thêm `sharp` vào `devDependencies`)*
  - `web/pnpm-lock.yaml` *(cập nhật từ `pnpm add -D sharp`)*
  - `web/src/server/media/media.service.ts` *(sửa hẹp: chỉ thêm `allowAutoVerify?: boolean` vào `UploadMediaOptions` và áp dụng khi gán `aiStatus`)*
  - `web/src/server/media/media-upload-form.ts` *(tạo mới)*
  - `web/src/app/api/admin/media/upload/route.ts` *(sửa — tái sử dụng `parseDamUploadOptions`, giữ tường minh `isSvgFile(` và `MAX_MEDIA_FILE_SIZE_BYTES` và toàn bộ guard cũ)*
  - `web/src/app/api/mcp/internal/media/upload/route.ts` *(tạo mới)*
  - `web/src/lib/mcp/internal-resources.ts` *(sửa — bổ sung `uploadEndpoint` vào `MEDIA_DAM_TAXONOMY_SPEC`)*
  - `web/scripts/mcp-upload-media.mjs` *(tạo mới — nén WebP + preview 768px qua `sharp`, hỗ trợ `--file` & `--manifest`, retry `429`, gửi `X-MCP-Client-Name`)*
  - `web/scripts/test-internal-mcp-contracts.ts` *(sửa — thêm test mới, không làm yếu test cũ)*
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - Toàn bộ file ngoài danh sách `OWNS`
  - `web/prisma/**`, `web/src/server/media/media-validation.ts`, `web/src/server/media/r2-storage.ts`, `web/src/proxy.ts`, `web/src/app/robots.ts`
  - `web/scripts/test-admin-contracts.mjs`, `web/scripts/test-media-pipeline.ts` *(chỉ đọc để bảo đảm tương thích ngược)*
- **DONE MEANS (điều kiện hoàn thành cụ thể):**
  - `sharp` được cài trong `devDependencies` và không xuất hiện trong bất kỳ file nào thuộc `web/src/**`.
  - `uploadMediaFile()` hỗ trợ `allowAutoVerify?: boolean` (mặc định `true`); route MCP truyền `allowAutoVerify: false` nên không bao giờ tạo media `VERIFIED`.
  - Đã tách shared parser `media-upload-form.ts`; route Admin tái sử dụng `parseDamUploadOptions` và giữ nguyên 100% assertion của `test-admin-contracts.mjs` & `test-media-pipeline.ts`.
  - Route `POST /api/mcp/internal/media/upload` hoạt động đúng thứ tự bảo vệ: `enforceInternalMcpRateLimit` → `authenticateInternalMcpRequest` → `hasAdminPermission(auth.actor.role, "media:write")` → kiểm tra `multipart/form-data` (415) → kiểm tra `Content-Length` ≤ ~16.5 MB (413) → `request.formData()` → validate file & options → `uploadMediaFile(..., { ..., allowAutoVerify: false }, auth.actor)` → `201`/`200` kèm security headers.
  - `GET /api/mcp/internal/media/upload` trả `405` sau rate-limit + auth.
  - `hosochungcu://specs/media-dam-taxonomy` đã công bố đầy đủ hướng dẫn `uploadEndpoint`.
  - Script `web/scripts/mcp-upload-media.mjs` chạy sạch cú pháp `node --check web/scripts/mcp-upload-media.mjs`, nén ảnh + tạo preview WebP bằng `sharp` đúng ngưỡng `client-compress.ts`, hỗ trợ `--manifest` + retry `429` theo `Retry-After`, gửi `X-MCP-Client-Name`, không chứa token cứng, tự chặn `.svg`.
  - Báo cáo `[done]` kèm danh sách `repo-relative paths` và `1-based line numbers`.

### Verifier Lane — `@verifier` (Bắt buộc chạy model KHÁC với worker, ví dụ Neon/Carbon)
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, viết báo cáo vào `specs/2026-12-28-internal-mcp-media-upload/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Kiểm chéo 100% file path và số dòng trong báo cáo `[done]` với `git diff` thực tế.
  - Chạy trọn bộ lệnh nghiệm thu tại Mục 5 và đối chiếu Checklist chống gian lận test tại Mục 6.
  - Nếu có bất kỳ sai lệch nào → gửi `reject` trực tiếp cho `@mcp-media-upload` sửa, chỉ ký `PASS` khi mọi gate xanh hoàn toàn.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

*(Lưu ý trên Windows PowerShell 5.1: dùng `; if ($LASTEXITCODE -ne 0) { exit $LASTEXITCODE }` thay cho `&&`.)*

### Kiểm tra bổ sung bắt buộc
- **Kiểm tra cú pháp script CLI:** `node --check web/scripts/mcp-upload-media.mjs`
- **Kiểm tra cách ly `sharp`:** `git grep -n "sharp" web/src/` phải trả về 0 kết quả.
- **Tìm kiếm/đếm dòng trong shell:** Dùng `git grep -n` hoặc `grep -rn`, **không mặc định gọi `rg`**.
- [ ] **Prisma schema đổi:** Không áp dụng (`schema.prisma` không đổi).
- [ ] **UI Public đổi (`pnpm layout:check`):** Không áp dụng (không sửa UI Public).
- [x] **Test mới bắt buộc trong `web/scripts/test-internal-mcp-contracts.ts`:**
  - Unit tests cho `parseDamUploadOptions` / `parseMediaUploadForm` trong `web/src/server/media/media-upload-form.ts`.
  - Guard kiểm tra `allowAutoVerify` trong `web/src/server/media/media.service.ts` và `allowAutoVerify: false` trong `src/app/api/mcp/internal/media/upload/route.ts`.
  - Static zero-PII & `workerd` compatibility guard bao phủ `src/app/api/mcp/internal/media/upload/route.ts` và `src/server/media/media-upload-form.ts`, kèm cấm `"sharp"`.
  - Static auth/rate-limit/RBAC/`content-length`-before-`formData()` order guard & header guard cho `src/app/api/mcp/internal/media/upload/route.ts`.
  - Resource check khẳng định `hosochungcu://specs/media-dam-taxonomy` chứa `/api/mcp/internal/media/upload`.
- [x] **Lưu ý kiểm thử hiện hữu:** Nếu `web/scripts/test-media-dam-ui.ts` fail sẵn trên Windows do CRLF (`\r\n`) ở file `MediaPickerInput.tsx` (ngoài phạm vi `OWNS`), ghi rõ trong `report.md` và xác nhận tất cả suite liên quan (`test-internal-mcp-contracts.ts`, `test-media-pipeline.ts`, `test-media-dam.ts`, `test-admin-contracts.mjs`) đều pass 100%.

### Kiểm thử thủ công sau khi deploy lên Cloudflare Worker
1. Đặt biến môi trường tạm trong phiên shell: `MCP_BASE_URL=https://hosochungcu-web.mcp-account.workers.dev` và `MCP_INTERNAL_TOKEN=<token>`.
2. Upload ảnh mới: `node web/scripts/mcp-upload-media.mjs --file <anh.jpg> --asset-kind RENDER --project-id <id> --title "..." --alt "..."` → kỳ vọng HTTP `201`, `deduplicated: false`, ảnh tự nén sang WebP + đính kèm preview ≤ 512 KB, trả về `media.url` dạng `/api/media/...` và **`media.aiStatus === "ANALYZED"`** (không phải `VERIFIED`).
3. Upload lại đúng file ảnh đó → kỳ vọng HTTP `200`, `deduplicated: true`.
4. Chạy chế độ batch: `node web/scripts/mcp-upload-media.mjs --manifest <manifest.json>` → kỳ vọng trả JSON tổng hợp `{ ok: true, total, succeeded, deduplicated, failed: 0, results }`.
5. Thử upload file `.svg` → kỳ vọng CLI chặn ngay trước khi gửi mạng; nếu gọi trực tiếp bằng `fetch`/`curl` → kỳ vọng HTTP `400 MEDIA_UNSUPPORTED_TYPE`.
6. Thử gọi không có Bearer token hoặc token sai → kỳ vọng HTTP `401 MCP_UNAUTHORIZED`.
7. Mở `/admin/media` và `/admin/audit` xác nhận ảnh hiển thị đúng phạm vi dự án, `aiStatus = ANALYZED`, có ảnh preview cho `inspect_media_asset`, và bản ghi `audit_logs` gắn đúng actor `antigravity-media-cli`.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` (hoặc reviewer) bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` (đặc biệt trong `test-admin-contracts.mjs`, `test-media-pipeline.ts`, `test-internal-mcp-contracts.ts`).
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không thay `authenticateInternalMcpRequest`, `hasAdminPermission` hay `uploadMediaFile` bằng stub cứng để vượt qua kiểm thử.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file nằm trong `git status --short` do SPEC này tạo ra đều thuộc danh sách `OWNS` (hoặc `specs/2026-12-28-internal-mcp-media-upload/report.md`).
- [ ] **Không lọt `sharp` vào Worker bundle:** `sharp` chỉ nằm ở `devDependencies` và `web/scripts/mcp-upload-media.mjs`, tuyệt đối không import trong `web/src/**`.
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn file và số dòng trong `report.md` đều kiểm chứng được bằng file thật và log lệnh thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App:

### Trường hợp dùng Orchestrator (Khuyến nghị)
```text
/run-spec specs/2026-12-28-internal-mcp-media-upload/spec.md
Thực thi theo đúng chế độ trong Mục 1 của SPEC. Tuân thủ tuyệt đối OWNS / MUST NOT TOUCH, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ (kèm node --check web/scripts/mcp-upload-media.mjs và git grep -n "sharp" web/src/) và ghi đầy đủ kết quả vào specs/2026-12-28-internal-mcp-media-upload/report.md.
```
