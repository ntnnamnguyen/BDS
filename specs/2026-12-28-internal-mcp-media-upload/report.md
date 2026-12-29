# EXECUTION REPORT: Internal MCP Media Upload Endpoint & Local Folder Ingestion Helper

> **SPEC nguồn:** `specs/2026-12-28-internal-mcp-media-upload/spec.md`
> **Ngày hoàn tất:** `2026-12-28 18:54` *(Kiểm toán độc lập & chốt `DONE`: `2026-12-29`)*
> **Chế độ đã chạy:** `Orchestrator (Neon + Helium)`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Gemini Neon + Execution Model)`
> - Verifier / Auditor (`@verifier`): `Gemini Hands (Kiểm toán chéo 2026-12-29 trên commit b5dcfa6 + ad20c11, chạy kiểm chứng thực tế trên WSL Ubuntu)`
> **Kết luận tổng thể:** `PASS` *(0 P0 / 0 P1 · đã chốt `DONE` trong `spec.md` ngày `2026-12-29`)*

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`, kèm số dòng tính từ 1 đo trực tiếp từ `git diff -U0` và `Get-Content .Count`)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/package.json` | `@mcp-media-upload` | `L73` | Thêm `"sharp": "^0.35.6"` vào `devDependencies` (không nằm trong `dependencies`). | `Có` |
| `web/pnpm-lock.yaml` | `@mcp-media-upload` | `L25-L11874` | Cập nhật lockfile từ `pnpm add -D sharp` (+55/-55 reused). | `Có` |
| `web/src/server/media/media.service.ts` | `@mcp-media-upload` | `L74`, `L540-L542` | Thêm `allowAutoVerify?: boolean` vào `UploadMediaOptions`; khi `allowAutoVerify === false` gán `MediaAiStatus.ANALYZED` thay vì `VERIFIED`. | `Có` |
| `web/src/server/media/media-upload-form.ts` | `@mcp-media-upload` | `197 lines` *(mới)* | Shared `FormData` parser/validator (`MAX_MCP_MULTIPART_CONTENT_LENGTH_BYTES`, `parseDamUploadOptions`, `parseMediaUploadForm`); không import `"server-only"`, `node:fs`, `node:crypto`, hay `sharp`. | `Có` |
| `web/src/app/api/admin/media/upload/route.ts` | `@mcp-media-upload` | `L4`, `L24`, `L26`, `L83`, `L169-L177` | Tái sử dụng `parseDamUploadOptions` từ `media-upload-form.ts`; giữ nguyên tường minh CSRF Same-Origin, Basic Auth, `requireAdminPermission("media:write")` trước `request.formData()`, `isSvgFile(`, `MAX_MEDIA_FILE_SIZE_BYTES`, `uploadAdminMedia(`, `revalidatePath("/admin/media")`. | `Có` |
| `web/src/app/api/mcp/internal/media/upload/route.ts` | `@mcp-media-upload` | `232 lines` *(mới)* | Route `POST` multipart (rate limit → auth → RBAC `media:write` → `multipart/form-data` 415 → `Content-Length` ≤ ~16.5 MB 413 → `formData()` → `parseMediaUploadForm` → `uploadMediaFile` với `allowAutoVerify: false` → `201`/`200` + security headers) và `GET` trả `405`. | `Có` |
| `web/src/lib/mcp/internal-resources.ts` | `@mcp-media-upload` | `L275-L304` | Bổ sung `uploadEndpoint` vào `MEDIA_DAM_TAXONOMY_SPEC` (`hosochungcu://specs/media-dam-taxonomy`). | `Có` |
| `web/scripts/mcp-upload-media.mjs` | `@mcp-media-upload` | `605 lines` (`b5dcfa6`) → `606 lines` (`ad20c11`) *(mới)* | CLI Node ESM nén WebP (2400px/3600px) + tạo preview WebP 768px (≤ 512 KB) qua `sharp` local, hỗ trợ `--file` & `--manifest` (concurrency 1–2), tự retry HTTP `429` theo `Retry-After`, gửi `X-MCP-Client-Name`, tự chặn `.svg`/`.heic`, không hardcode token (`ad20c11` bổ sung `file: path.basename(item.file)` vào JSON output thành công). | `Có` |
| `web/scripts/test-internal-mcp-contracts.ts` | `@mcp-media-upload` | `L37-L41`, `L609-L610`, `L622`, `L880-L1106` | Mở rộng Test 8 (thêm 2 file mới & cấm `"sharp"`), thêm Test 15 (unit test `media-upload-form.ts`) và Test 16 (guard thứ tự bảo mật trong thân `POST`, `allowAutoVerify`, resource discovery, cách ly `sharp` vào `devDependencies`). | `Có` |

- **File ngoài `OWNS` bị chạm:** `Không có` (`git status --short` chỉ gồm 9 file trong `OWNS` và thư mục `specs/2026-12-28-internal-mcp-media-upload/`).

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tại `cwd: web/` — exit code và số lượng thực tế)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `node --check scripts/mcp-upload-media.mjs` | `PASS` | `Exit code 0`, `OK` |
| `git grep -n "sharp" src/` | `PASS` | Chỉ còn 2 comment cũ không phải package: `src/features/media/client-compress.ts:38` (`3600px sharpness`) và `src/lib/export/brand-contract.ts:51` (`0px sharp`). Không có import/tham chiếu package `sharp` trong `web/src/`. |
| `pnpm typecheck` | `PASS` | `Exit code 0` — Prisma generated (7.10.1), `cf workers types` OK, `tsc --noEmit` 0 errors |
| `pnpm lint` | `PASS` | `Exit code 0` — `eslint` 0 errors |
| `pnpm test` | `PASS` *(WSL `2026-12-29`: `233/233`)* | Trên Windows lần chạy đầu (`2026-12-28`) đạt `222/223` do `test-media-dam-ui.ts:72` gặp CRLF (`\r\n`) ngoài `OWNS`. Khi kiểm toán độc lập trên WSL Ubuntu (`2026-12-29`): `test-internal-mcp-contracts.ts` **16/16 PASS**, `test-media-dam-ui.ts` **6/6 PASS**, toàn bộ 18 suites đạt **`TOTAL tests=233 pass=233 fail=0 skipped=0`**. |
| `pnpm build` | `PASS` | `Exit code 0` — `vite build` hoàn tất; route table xác nhận `λ /api/mcp/internal/media/upload`. |
| `pnpm seo:release-check` | `PASS` | `Exit code 0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm prisma:validate` | `N/A` | SPEC không thay đổi `schema.prisma` hay migration D1. |

---

## 3. Kiểm tra UI `/browser` (nếu SPEC có thay đổi UI Public)

- **Trạng thái:** `N/A` — SPEC không chỉnh sửa bất kỳ giao diện Public hoặc Admin nào.

---

## 4. Kết quả kiểm định chống gian lận test (`@verifier`)

- [x] Không xóa hay làm yếu assertion/test case cũ.
- [x] Không thêm `.skip` / `.todo` / tắt check.
- [x] Không mock giả logic nghiệp vụ lõi để ép xanh test.
- [x] Không chèn `@ts-ignore` / `eslint-disable` / `as any` trái quy chuẩn.
- [x] Không lọt package `sharp` vào `web/src/**` hoặc `dependencies` (`sharp` chỉ nằm ở `devDependencies` và `web/scripts/mcp-upload-media.mjs`).
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `git show --stat b5dcfa6` (`10` file = `9` `OWNS` + `report.md`), `git show ad20c11`, và `wc -l`.

**Ghi chú các vòng tự sửa lỗi trong phiên thực thi:**
- Lần 1 `git grep -n "sharp" src/` phát hiện chuỗi mô tả `"bằng sharp local"` mình vừa thêm tại `web/src/lib/mcp/internal-resources.ts:301` — đã đổi sang `"ở local"` để Test 8 (`forbiddenTokens: ["sharp"]`) pass sạch.
- Lần 1 `test-internal-mcp-contracts.ts` Test 16 fail tại assert `contentLengthIdx > contentTypeIdx` do `routeSrc.indexOf("MAX_MCP_MULTIPART_CONTENT_LENGTH_BYTES")` khớp dòng `import` ở đầu file — đã sửa Test 16 cắt từ `export async function POST` (`postBody`) rồi kiểm tra thứ tự thật bên trong handler `POST`; chạy lại pass **16/16**.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có` (kiểm toán độc lập ngày `2026-12-29` xác nhận **0 P0 / 0 P1**, tuân thủ tuyệt đối `OWNS` / `MUST NOT TOUCH`, thứ tự guard bảo mật trước `request.formData()`, trần `allowAutoVerify: false`, và cách ly `sharp` khỏi Worker bundle).
- **2 ghi chú P2 nhỏ trong `web/scripts/mcp-upload-media.mjs` (không chặn `DONE`):**
  1. Ở chế độ `--manifest --concurrency 2`, hai worker chưa dùng chung mốc chờ `sharedPauseUntil` khi gặp HTTP `429` nên worker thứ 2 có thể gửi thêm 1 request trước khi cũng chờ theo `Retry-After` (mặc định `--concurrency 1` không ảnh hưởng).
  2. Khối fallback `429` cuối hàm `uploadSingleItem` (`L381-L387`) là dead code vô hại vì lần thử cuối luôn trả về lỗi JSON thực từ server tại `L353-L361`.
- **Trạng thái kiểm thử:** Đã xác nhận `233/233` tests PASS trên WSL Ubuntu (gồm `test-media-dam-ui.ts` `6/6 PASS`, không còn lỗi CRLF của Windows) và chốt `DONE` trong `spec.md`.
- **Việc cần triển khai / kiểm thử sau deploy (khi sẵn sàng):**
  1. Chạy `pnpm deploy` để đẩy route `/api/mcp/internal/media/upload` lên Cloudflare Worker `hosochungcu-web` (nếu chưa deploy bản mới nhất).
  2. Thực hiện kiểm thử thủ công ở Mục 5 của SPEC (upload đơn lẻ → kiểm tra `aiStatus === "ANALYZED"`, dedupe lần 2 HTTP 200, manifest batch, chặn `.svg`, chặn `401` khi sai token, kiểm tra `/admin/media` và `/admin/audit`).
