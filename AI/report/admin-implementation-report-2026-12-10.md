# Báo cáo tổng hợp triển khai hệ thống Admin & Hợp nhất Cloudflare — Hanoi Estate

**Dự án:** Hanoi Estate (`web/` — Unified Next.js 16 + `vinext` trên Cloudflare Workers)  
**Ngày báo cáo:** 2026-12-10  
**Phạm vi:** Hoàn thiện Phase 03–07 trong `AI/plan/admin/` và hợp nhất toàn bộ kiến trúc từ `web/` + `server/` (NestJS/PostgreSQL/Cloudinary) sang một ứng dụng duy nhất trên **Cloudflare Workers + D1 + R2 + Turnstile**.  
**Kết luận:** Toàn bộ domain services, Prisma schema cho D1, lưu trữ media trên R2, bảo vệ form bằng Turnstile, RBAC (`ADMIN` / `EDITOR`), audit logging và CMS bài viết trên D1 đã được hợp nhất vào `web/` và vượt qua các bài kiểm tra tự động local.

## 1. Những gì đã hoàn thiện

- **Hợp nhất hạ tầng Cloudflare (`web/`):** Gỡ bỏ hoàn toàn ứng dụng `server/` (NestJS + PostgreSQL + Cloudinary) và lớp HTTP BFF cũ. Chuyển sang chạy trực tiếp trên Cloudflare Workers qua `vinext` + `@vinext/cloudflare` (`web/cloudflare.config.ts`), dùng Prisma với `@prisma/adapter-d1` (`DB`), lưu trữ tệp qua Cloudflare R2 (`MEDIA_BUCKET` + `/api/media/[...key]`) và chống bot cho form liên hệ bằng Cloudflare Turnstile.
- **Media integrity & upload security (Phase 03 -> R2):** Giới hạn 15 MB, kiểm tra magic bytes (JPEG/PNG/WebP/AVIF/GIF/PDF), chặn MIME spoofing, loại bỏ hoàn toàn SVG ở cả server (`web/src/server/media/media-validation.ts`) và UI, cơ chế compensation + bảng `media_reconciliations` khi lưu D1/R2 lỗi, usage guard `MEDIA_IN_USE` chặn xóa asset đang dùng và xóa hai pha (`DELETING` -> R2 -> DB hoặc `DELETE_FAILED` + retry reconcile).
- **Admin UX, navigation & pagination (Phase 04):** Responsive `AdminShell` có mobile drawer, điều hướng `next/link` có active state, bỏ `/admin/settings` chết và gắn đăng xuất thật (`logoutAction`), dashboard dùng số liệu thật từ `dashboard.service.ts`, tìm kiếm + lọc + `PaginationBar` cho Projects/Leads/Media/MediaPicker, gỡ `HERO` và `RICH_TEXT` khỏi danh sách block tạo mới.
- **Lead & Content CMS trên D1 (Phase 05 -> D1 Articles):** State machine cho Lead (`NEW -> CONTACTED -> FOLLOWING -> CLOSED`, `-> CANCELLED`, tách riêng `reopen` bắt buộc lý do), lịch sử `lead_activities`, ghi chú nội bộ, phân công & lịch hẹn `followUpAt`, ẩn danh PII (`anonymize`). Bài viết chuyên sâu chuyển từ file `.mdx` tĩnh sang bảng `articles` trên D1 (`0002_seed_initial_articles.sql`) kèm trình soạn thảo `/admin/content` + Editorial Gate (`ArticleContentRenderer`, không dùng runtime `eval`).
- **Identity, RBAC & Audit (Phase 06):** Bảng `admin_users`, `admin_sessions`, `audit_logs`; mật khẩu `scrypt`, cookie phiên `HttpOnly` + token SHA-256 có thu hồi và kiểm tra CSRF tại `web/src/proxy.ts`; mô hình RBAC tinh gọn 2 vai trò (`ADMIN`, `EDITOR` — `EDITOR` không có quyền publish, xóa draft, quản lý user, đọc audit hay ẩn danh lead); nhật ký `audit_logs` append-only tự động che PII/secret tại `/admin/audit` và quản lý tài khoản tại `/admin/users`.
- **Automated QA & Release Readiness (Phase 07):** Bộ kiểm thử hợp đồng (`scripts/test-admin-contracts.mjs`), kiểm thử domain services (`scripts/test-domain-services.ts`) và kiểm tra cổng phát hành SEO (`scripts/verify-seo-release.mjs`).

## 2. Việc cần làm khi đưa lên Staging / Production (Cloudflare)

1. Khởi tạo Cloudflare D1 (`hanoi-estate-db`) và R2 bucket (`hanoi-estate-media`), áp dụng các migration SQL trong `web/prisma/migrations/` (`0001_init.sql`, `0002_seed_initial_articles.sql`).
2. Cấu hình secrets/variables trên Cloudflare Workers: `NEXT_PUBLIC_SITE_URL`, `ADMIN_UI_SESSION_SECRET` (≥ 32 ký tự ngẫu nhiên), `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `TURNSTILE_HOSTNAMES`, `R2_PUBLIC_BASE_URL` (nếu dùng custom domain cho R2) và `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN`.
3. Chạy `pnpm deploy` từ `web/`, khởi tạo tài khoản `ADMIN` đầu tiên tại `/admin/login` và thực hiện smoke test (login/logout, RBAC `EDITOR` vs `ADMIN`, upload/delete R2, Turnstile lead submit, atomic project save/publish và `audit_logs`).
