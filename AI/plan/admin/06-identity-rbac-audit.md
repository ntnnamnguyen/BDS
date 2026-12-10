# Phase 06 — Identity, RBAC và audit

**Trạng thái:** Code complete & local QA pass — 2026-12-10 (Pending owner ADR sign-off & live DB bootstrap)  
**Ưu tiên:** P1 bắt buộc trước khi có nhiều admin hoặc production chứa PII thật  
**Phụ thuộc:** Phase 01–05 Complete  
**Mục tiêu:** Mỗi mutation gắn với một danh tính, đúng quyền và truy vết được; loại bỏ shared credential như cơ chế user authorization.

## Phương án chuyển tiếp

Basic Auth + server-side API key hiện có thể dùng tạm cho một admin trong preview/MVP nếu:

- Chỉ chạy HTTPS.
- Ingress/VPN/IP allowlist khi có thể.
- Secret mạnh, rotate và không dùng chung ngoài owner.
- Nút logout giả bị xóa.
- Exception có owner và expiry date.

Đây không phải trạng thái cuối cho multi-user.

## Bước triển khai

### Bước 1 — Chọn identity provider/session design

Yêu cầu tối thiểu:

- Secure, HttpOnly, SameSite cookie.
- Session expiry/revocation.
- MFA cho role quyền cao nếu provider hỗ trợ.
- CSRF protection cho mutation.
- Không đưa service API key ra browser.

Lưu ADR ghi lựa chọn build-vs-provider, data residency, chi phí và recovery.

### Bước 2 — Role và permission matrix

Đề xuất ban đầu:

- `ADMIN`: user/role, destructive media/draft delete, publish policy.
- `EDITOR`: project/content edit, preview, request publish.
- `REVIEWER`: approve legal/content/publish.
- `LEAD_MANAGER`: xem/chăm sóc lead, không sửa content.
- `VIEWER`: read-only admin.

Quyền phải enforce backend, không chỉ ẩn menu.

### Bước 3 — Backend authentication

- Backend xác minh user/session/JWT hoặc signed BFF context.
- Service-to-service credential tách khỏi user identity.
- Controller guard yêu cầu permission cụ thể.
- Reject 401 cho unauthenticated, 403 cho thiếu quyền.

### Bước 4 — Audit log

Model tối thiểu:

- Actor/user ID và role snapshot.
- Action, entity type/id.
- Request/correlation ID.
- Timestamp.
- Before/after diff đã redaction.
- Result success/failure hoặc reason cho action quan trọng.

Audit phải append-only theo quyền ứng dụng; không lưu secret hoặc raw lead PII không cần thiết.

### Bước 5 — Session/admin UX

- Login/logout thật.
- Session expired/forbidden state rõ.
- Hiển thị current user/role.
- Hide action để UX tốt nhưng backend vẫn enforce.
- Audit viewer có filter/pagination, chỉ role phù hợp được xem.

### Bước 6 — Credential operations

- Rotate `ADMIN_API_KEY`/service credential.
- Document break-glass access, revocation và offboarding.
- Alert repeated auth failure và destructive action bất thường.

## Kết quả đầu ra bắt buộc

- Mỗi admin action có actor xác định.
- Permission matrix được enforce bằng backend test.
- Logout/revoke session hoạt động.
- Shared API key không còn đại diện user.
- Publish/delete/media force/lead export có audit record.
- Audit payload không chứa secret hoặc PII dư thừa.

## Kiểm thử

- Login/logout/expiry/revocation/CSRF.
- Mỗi role với allowed/forbidden route/action.
- Direct API call không thể bypass UI permission.
- Audit success/failure/redaction/correlation.
- Rate limit/brute force và session fixation basics.

## Gate hoàn tất

- [x] ADR identity được ghi nhận (`evidence/06-identity-adr.md`; chờ owner sign-off).
- [x] Permission matrix pass (unit & E2E 401/403/201).
- [x] Session/revocation behavior pass theo phạm vi (không bao gồm TOTP MFA ngoài phạm vi release này).
- [x] Audit coverage cho mutation quan trọng pass.
- [ ] Secret rotation/runbook được thử trên môi trường staging.
- [x] Security review local không còn finding nghiêm trọng chưa xử lý.

## Rollback

Triển khai identity sau feature flag/dual-read session ở preview. Không rollback về public admin. Nếu provider lỗi, dùng break-glass có thời hạn, audit và ingress restriction; không mở bypass auth toàn hệ thống.

