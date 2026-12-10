# Phase 06 — Architecture Decision Record: Identity, Session, RBAC & Audit

**Ngày chốt:** 2026-12-10  
**Trạng thái:** Implemented in source (Pending live DB migration & owner credential setup)

## 1. Bối cảnh

Trước Phase 06, Admin UI dùng HTTP Basic Auth dùng chung một cặp username/password và NestJS dùng chung `X-Admin-Api-Key`. Cơ chế này không phân biệt được ai thực hiện mutation, không có RBAC theo vai trò, không thu hồi được session từng người dùng và nút đăng xuất chỉ là giao diện tĩnh.

## 2. Quyết định kiến trúc

Triển khai **Self-contained Database Identity & Session** trên PostgreSQL/Prisma kết hợp **BFF cookie `he_admin_session`**:

1. **Tách biệt Service Key và User Identity:**
   - `X-Admin-Api-Key` xác thực kênh server-to-server giữa Next.js BFF và NestJS (`AdminApiKeyGuard`), không bao giờ gửi xuống trình duyệt.
   - `X-Admin-Session-Token` mang session token của người dùng đã đăng nhập (`AdminRbacGuard`).
   - Biến môi trường `ADMIN_AUTH_REQUIRE_USER_SESSION` mặc định `true` trong `production` (từ chối `401` nếu thiếu user session).
2. **Mật khẩu & Session Token:**
   - Mật khẩu băm bằng `node:crypto` `scryptSync` + 16-byte random salt (`scrypt$<salt>$<hash>`) và so sánh `timingSafeEqual`.
   - Session token ngẫu nhiên 32 byte chỉ lưu dưới dạng `SHA-256` (`tokenHash`) trong bảng `admin_sessions`, thời hạn 12 giờ, có `revokedAt` để thu hồi ngay lập tức khi logout, khóa tài khoản hoặc đổi role.
   - Trình duyệt chỉ giữ cookie `HttpOnly`, `SameSite=Lax`, `Secure` (production) tại `/`.
3. **RBAC 5 vai trò (`AdminRole`):**
   - `ADMIN`: toàn quyền bao gồm `users:manage`, `projects:delete_draft`, `media:force_delete`.
   - `EDITOR`: tạo/sửa project, upload/xóa media không sử dụng; không có `projects:publish` hay `projects:delete_draft`.
   - `REVIEWER`: đọc project/media/audit và thực hiện `projects:publish` (publish/archive/restore).
   - `LEAD_MANAGER`: xem/chăm sóc/reopen/ẩn danh lead; không truy cập project/media mutation.
   - `VIEWER`: chỉ đọc dashboard, project, media, lead.
4. **Append-only Audit Log (`audit_logs`):**
   - Ghi nhận actor, action, entityType/id, success/reason và before/after diff.
   - Tự động redact các khóa nhạy cảm (`password`, `passwordHash`, `token`, `apiKey`, `phone`, `email`, `message`, `fullName`, `interestData`).
5. **Chuyển tiếp & Break-glass:**
   - Hỗ trợ bootstrap tài khoản `ADMIN` đầu tiên qua `POST /api/v1/admin/auth/bootstrap` (tự khóa ngay khi có ít nhất 1 user trong DB).
   - Giữ tùy chọn chuyển tiếp `ADMIN_AUTH_MODE=basic` trên Web và `ADMIN_AUTH_REQUIRE_USER_SESSION=false` trên Server chỉ cho môi trường dev/test hoặc break-glass có kiểm soát.

## 3. Khôi phục sự cố (Recovery & Offboarding)

- Khóa tài khoản hoặc hạ quyền trong `/admin/users` sẽ tự động revoke toàn bộ `admin_sessions` đang hoạt động.
- Nút **Thu hồi session** cho phép vô hiệu hóa tức thì tất cả phiên của một tài khoản.
- Khi cần xoay `ADMIN_API_KEY`, cập nhật đồng thời env của Server và Web BFF rồi restart.
