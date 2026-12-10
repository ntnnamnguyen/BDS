# Kế hoạch hoàn thiện hệ thống Admin — Hanoi Estate

## Mục tiêu

Đưa admin từ giao diện quản trị phục vụ development thành hệ thống vận hành production có dữ liệu nhất quán, workflow rõ ràng, không tạo trạng thái “UI báo thành công nhưng backend chưa đúng”, có khả năng truy vết và rollback.

Kế hoạch này chỉ mô tả công việc. Một phase chỉ được đánh dấu `Complete` khi đạt toàn bộ kết quả bắt buộc và có evidence kiểm thử.

## Hiện trạng đã xác nhận

### Điểm đang làm tốt

- Admin API NestJS được bảo vệ bằng server-side API key; key không truyền xuống browser.
- Admin UI production có Basic Auth fail-closed khi cấu hình thiếu/yếu.
- Project editor dùng optimistic locking qua cả `contentVersion` và page `version`.
- Backend có completeness gate trước publish.
- Lead submit có validation và idempotency request ID.
- Media upload có giới hạn logic 15 MB, MIME allowlist và folder validation.
- Admin routes có `noindex, nofollow`.

### Lỗi ưu tiên cao

- Admin cho tạo `HERO`/`RICH_TEXT` nhưng public renderer không hiển thị.
- Media có thể bị xóa khi đang được project sử dụng; upload/delete chưa có compensation khi DB hoặc Cloudinary lỗi.
- Project, Lead và Media chưa có pagination UI đầy đủ.
- `/admin/settings`, nút logout và một số dashboard action chưa có chức năng.
- Chưa có audit log, user identity/RBAC và test bao phủ workflow admin quan trọng.

## Tiến độ triển khai

| Phase | Trạng thái | Bằng chứng |
|---|---|---|
| 00 — Baseline và contract | Complete 2026-11-30 | Workflow, null contract, error catalogue, test matrix trong `evidence/` |
| 01 — Atomic project save | Complete 2026-11-30 | Atomic endpoint, dual version lock, nullable clear, migration và tests |
| 02 — Lifecycle và preview | Complete 2026-11-30 | State machine, action UI, protected preview, draft-only delete |
| 03 — Media integrity và security | Code complete & local QA pass 2026-12-10 | Magic-byte validation, no-SVG, compensation/reconciliation, `MEDIA_IN_USE` guard trong `evidence/03-07-implementation-evidence.md` |
| 04 — Admin UX, navigation & pagination | Code complete & local QA pass 2026-12-10 | Responsive `AdminShell`, dashboard thật, search/filter/pagination Projects/Leads/Media, bỏ dead UI & unrendered blocks |
| 05 — Lead & content operations | Code complete & local QA pass 2026-12-10 | Lead lifecycle policy, `lead_activities`, follow-up, anonymize, `/admin/content` MDX inventory (`05-content-source-decision.md`) |
| 06 — Identity, RBAC & audit | Code complete & local QA pass 2026-12-10 | `admin_users`, `admin_sessions`, `audit_logs`, `/admin/login`, `/admin/users`, `/admin/audit`, RBAC 5 roles (`06-identity-adr.md`) |
| 07 — Automated QA & production release | Local QA pass 2026-12-10 (Pending live DB/staging) | Automated unit/E2E/contract/build pass; chờ PostgreSQL migration rehearsal & staging/production smoke (`AI/report/admin-implementation-report-2026-12-10.md`) |

## Nguyên tắc bắt buộc

1. Không báo success nếu chỉ một phần thay đổi được lưu.
2. Mọi publication transition phải được backend quyết định và kiểm thử.
3. `null`, chuỗi rỗng và “không gửi field” phải có ý nghĩa khác nhau trong contract.
4. Không cho admin tạo loại nội dung public không render được.
5. Không xóa asset đang được sử dụng; external storage failure phải có khả năng retry/reconcile.
6. Authorization phải enforce ở backend/BFF, không dựa vào việc ẩn nút trên UI.
7. Mọi mutation production phải có audit trail tối thiểu: actor, action, entity, timestamp, before/after an toàn.
8. Migration phải backward-compatible và có rollback/feature switch.
9. Trước và sau mỗi phase code phải refresh local code map theo `AGENTS.md`.

## Lộ trình

| Milestone | Phase | Ưu tiên | Kết quả đầu ra chính | Phụ thuộc |
|---|---|---|---|---|
| M0 | 00 — Baseline và contract | P0 | Workflow/state/contract được chốt, có test matrix | Không |
| M1 | 01 — Atomic project save | P0 | Không còn partial save; clear field và concurrency đúng | 00 |
| M1 | 02 — Publication lifecycle và preview | P0 | Transition hợp lệ, preview draft, delete/archive rõ ràng | 01 |
| M2 | 03 — Media integrity và upload security | P0 | Không xóa asset đang dùng; upload/delete có compensation | 00 |
| M3 | 04 — Admin UX, navigation và pagination | P1 | Không dead UI; mọi bản ghi truy cập được; mobile/keyboard dùng được | 01–03 |
| M4 | 05 — Lead/content operations | P1 | Lead có lịch sử/follow-up; quyết định rõ CMS/content admin | 04 |
| M5 | 06 — Identity, RBAC và audit | P1 trước multi-user | User identity, role, session/MFA và audit log | 01–05 |
| M6 | 07 — Automated QA và production release | P0 release gate | E2E/rollback/monitoring pass, có release record | 00–06 |

## Trình tự triển khai đề xuất

### Sprint 1 — Data correctness

- Phase 00, 01 và 02.
- Không triển khai UX mở rộng trước khi atomic save và lifecycle đúng.

### Sprint 2 — Asset safety

- Phase 03.
- Có thể chạy song song discovery Phase 04 nhưng không phát hành delete media mới trước reference guard.

### Sprint 3 — Usability và operations

- Phase 04 và phần lead workflow của Phase 05.
- Content admin chỉ triển khai sau khi chọn DB/CMS rõ ràng.

### Sprint 4 — Production hardening

- Phase 06 và 07.
- Nếu production vẫn chỉ có một admin tạm thời, có thể giữ Basic Auth trong một release ngắn nhưng phải bỏ nút logout giả, giới hạn truy cập ở ingress và ghi exception có owner.

## Definition of Done toàn chương trình

- Project save là một transaction hoặc một command có semantics atomic.
- Không thể tạo publication state không hợp lệ từ UI, action hoặc API.
- Admin có thể xóa dữ liệu nullable có chủ đích.
- Draft/archived preview đúng và không public index.
- Media đang được sử dụng không thể bị xóa ngoài quy trình replace/force có audit.
- Không có menu, button hoặc block type “giả chức năng”.
- Projects/Leads/Media có search, filter và pagination ổn định.
- Mutation quan trọng có identity/RBAC/audit.
- Unit/integration/E2E và accessibility smoke pass.
- Có migration, rollout, rollback và post-release evidence.

## Tài liệu phase

- [00 — Baseline, workflow và API contract](./00-baseline-workflow-contract.md)
- [01 — Atomic project save và concurrency](./01-atomic-project-save-concurrency.md)
- [02 — Publication lifecycle, preview và deletion](./02-publication-lifecycle-preview-deletion.md)
- [03 — Media integrity và upload security](./03-media-integrity-upload-security.md)
- [04 — Admin UX, navigation và pagination](./04-admin-ux-navigation-pagination.md)
- [05 — Lead và content operations](./05-lead-content-operations.md)
- [06 — Identity, RBAC và audit](./06-identity-rbac-audit.md)
- [07 — Automated QA và production release](./07-automated-qa-release.md)

