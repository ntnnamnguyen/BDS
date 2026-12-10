# Phase 03–07 — Implementation & Automated Verification Evidence

**Ngày xác minh:** 2026-12-10  
**Phạm vi:** Triển khai source code và kiểm tra tự động local cho Phase 03, 04, 05, 06 và 07 trong `AI/plan/admin/`.

## 1. Tóm tắt hạng mục đã triển khai

### Phase 03 — Media integrity và upload security
- Schema & migration `20261210100000_media_integrity_and_reconciliation`: bổ sung `mimeType`, `resourceType`, `width`, `height`, `pageCount`, `status` (`ACTIVE | DELETING | DELETE_FAILED`), `deleteError`, `deletedAt` và bảng `media_reconciliations`.
- Multer upload limits tại `AdminMediaController`: giới hạn `fileSize = 15 MB`, `files = 1` kết hợp `MediaUploadExceptionFilter` trả HTTP `413` (`MEDIA_FILE_TOO_LARGE`) hoặc `400` (`MEDIA_INVALID_UPLOAD`).
- Xác minh chữ ký tệp (magic bytes) tại `server/src/modules/media/media-validation.ts`: chỉ cho phép JPEG, PNG, WebP, AVIF, GIF và PDF; chặn zero-byte, MIME spoof (`MEDIA_SIGNATURE_MISMATCH`) và loại bỏ hoàn toàn SVG (`MEDIA_UNSUPPORTED_TYPE`) ở cả backend lẫn UI (`MediaLibraryClient`, `MediaPickerInput`).
- Compensation & usage guard tại `MediaService`:
  - Nếu lưu DB lỗi sau khi upload storage thành công, tự động gọi `storage.delete(...)`; nếu xóa bù lỗi, ghi nhận vào `media_reconciliations`.
  - `GET /api/v1/admin/media/:id/usage` kiểm tra tham chiếu trong `Project.thumbnailUrl` và `ProjectPage.blocks`.
  - Xóa media đang được sử dụng trả HTTP `409` (`MEDIA_IN_USE`) kèm danh sách dự án liên quan; xóa hai pha (`DELETING` -> storage delete -> xóa DB hoặc `DELETE_FAILED` + reconciliation) và hỗ trợ `POST /api/v1/admin/media/:id/reconcile`.

### Phase 04 — Admin UX, navigation và pagination
- Dọn dead UI: gỡ link 404 `/admin/settings` và nút logout giả; chuyển navigation sang `next/link` với `AdminShell` responsive (mobile drawer cho màn hình nhỏ 360px, active `aria-current="page"`).
- Dashboard số liệu thật: thêm `GET /api/v1/admin/dashboard` (`DashboardModule`) trả thống kê project theo trạng thái, lead theo trạng thái & 7 ngày gần nhất, dung lượng media, số tác vụ cần reconcile, dự án/lead gần đây; toàn bộ action dashboard dùng `<Link>` thật.
- Projects list (`/admin/projects`): tìm kiếm theo `name`/`slug`/`location`, lọc theo `publicationStatus`, `salesStatus`, `featured`, `completeness`, phân trang URL qua `PaginationBar`, thay `window.prompt()` bằng Radix `Dialog`, liên kết `PUBLISHED` -> public page và `DRAFT`/`ARCHIVED` -> protected preview, hiển thị badge completeness.
- Leads list & Media library/picker: bổ sung `PaginationBar`, `overflow-x-auto` cho bảng, và phân trang + tìm kiếm trong `MediaPickerInput`.
- Gỡ `HERO` và `RICH_TEXT` khỏi `CREATABLE_BLOCK_TYPES` để không cho tạo block mà public renderer không hiển thị; gắn nhãn cảnh báo trên block legacy nếu tồn tại.

### Phase 05 — Lead và content operations
- Schema & migration `20261210110000_lead_operations_activity_followup`: bổ sung `priority`, `assignedTo`, `followUpAt`, `anonymizedAt` trên `leads` và bảng `lead_activities`.
- Backend state machine `lead-lifecycle.policy.ts`: chuẩn hóa luồng `NEW -> CONTACTED -> FOLLOWING -> CLOSED` và hủy `-> CANCELLED`; từ chối transition nhảy cóc (`LEAD_TRANSITION_INVALID`) hoặc conflict (`LEAD_STATUS_CONFLICT`); tách riêng `POST /api/v1/admin/leads/:id/reopen` bắt buộc lý do ≥ 5 ký tự (`LEAD_REOPEN_REASON_REQUIRED`).
- Ghi nhận `LeadActivity` cho đổi trạng thái, mở lại, ghi chú nội bộ (`POST :id/notes`), lịch hẹn/phân công/ưu tiên (`PATCH :id/follow-up`), và ẩn danh PII (`POST :id/anonymize`).
- Web `/admin/leads` hỗ trợ lọc lịch hẹn (`overdue`, `today`, `upcoming`); `/admin/leads/[id]` hiển thị chi tiết, ghi chú, lịch sử hoạt động, form hẹn gọi lại và thao tác ẩn danh.
- Content operations: giữ MDX trong Git (`05-content-source-decision.md`), thêm `/admin/content` hiển thị trạng thái Editorial Gate của từng file `.mdx` theo `getPostIndexabilityIssues`.

### Phase 06 — Identity, RBAC và audit
- Schema & migration `20261210120000_admin_identity_rbac_audit`: thêm `AdminRole`, `AdminUser`, `AdminSession`, `AuditLog`.
- Auth & RBAC (`server/src/modules/auth/`): mật khẩu băm `scrypt`, session token SHA-256 + thời hạn 12h + thu hồi tức thì, rate limit login (`@Throttle`), `AdminRbacGuard` áp `@RequirePermissions(...)` trên tất cả admin controllers (`Projects`, `Media`, `Leads`, `Dashboard`, `Audit`, `Users`).
- Audit log (`server/src/modules/audit/`): append-only với `redactAuditPayload` che giấu mật khẩu/token/secret/PII, xem và lọc tại `/admin/audit`.
- Web auth & RBAC: `/admin/login` (`noindex, nofollow`), cookie `he_admin_session` (`HttpOnly`, `SameSite=Lax`), `proxy.ts` kiểm tra session & CSRF same-origin, nút **Đăng xuất** thật (`logoutAction`), `/admin/users` quản lý tài khoản/role/khóa/thu hồi session, ẩn/hiện action theo quyền trong `AdminShell` và `ProjectPageEditorClient`.

## 2. Kết quả kiểm tra tự động local (2026-12-10)

| Hạng mục | Kết quả | Chi tiết |
|---|---|---|
| `server` `pnpm prisma:generate` | Pass | Prisma Client 7.8.0 generated |
| `server` `pnpm prisma:validate` | Pass | `schema.prisma` valid |
| `server` `pnpm typecheck` | Pass | `tsc --noEmit` 0 errors |
| `server` `pnpm lint` | Pass | ESLint + Prettier 0 errors, 0 warnings |
| `server` `pnpm test` | Pass | **13 suites, 43 tests pass** (gồm media validation/compensation/usage, lead lifecycle/activity/anonymize, auth/RBAC, audit redaction, atomic editor, completeness, publication policy) |
| `server` `pnpm test:e2e` | Pass | **1 suite, 6 tests pass** (health, 401 admin guard, 403/201 RBAC session token, SVG reject 400 / PNG upload 201, atomic editor DTO, public lead rate limit) |
| `server` `pnpm build` | Pass | `nest build` clean |
| `web` `pnpm typecheck` | Pass | `tsc --noEmit` 0 errors |
| `web` `pnpm lint` | Pass | ESLint 0 errors, 0 warnings |
| `web` `pnpm test` | Pass | **4/4 contract tests pass** (`scripts/test-admin-contracts.mjs`) |
| `web` `pnpm build` | Pass | `next build` clean, tạo đủ route `/admin`, `/admin/login`, `/admin/projects`, `/admin/leads`, `/admin/leads/[id]`, `/admin/media`, `/admin/content`, `/admin/audit`, `/admin/users` |
| `web` `pnpm seo:release-check` | Pass | `SEO_RELEASE_CHECK_OK` |

## 3. Hạng mục còn chờ môi trường staging/production & owner sign-off

1. Chưa có PostgreSQL instance chạy trên máy local trong phiên này nên các migration (`20261129090000`, `20261129160000`, `20261210100000`, `20261210110000`, `20261210120000`) chưa chạy rehearsal trực tiếp lên database staging/production.
2. Chưa chạy browser E2E (Playwright) với full-stack Server + Postgres + Cloudinary thật.
3. Trước khi bật production: cấu hình `ADMIN_AUTH_REQUIRE_USER_SESSION=true`, `ADMIN_UI_SESSION_SECRET`, xoay `ADMIN_API_KEY`, bootstrap tài khoản `ADMIN` đầu tiên qua `/admin/login` hoặc `POST /api/v1/admin/auth/bootstrap`, và thực hiện smoke test theo checklist Phase 07.
