# Phase 01 — Atomic project save và concurrency

**Trạng thái:** Complete — 2026-11-30  
**Ưu tiên:** P0  
**Phụ thuộc:** Phase 00 Complete  
**Mục tiêu:** Một lần bấm lưu tạo đúng một kết quả: toàn bộ thay đổi thành công hoặc không có thay đổi nào được commit.

## Vấn đề cần giải quyết

- Page được update trước metadata/publication.
- Publish fail làm page version tăng nhưng client không nhận version mới.
- Metadata chưa có optimistic lock.
- Field rỗng không thể clear.
- Project legacy có thể chưa có `ProjectPage`.

## Thiết kế đề xuất

Tạo command backend duy nhất, ví dụ:

```text
PUT /api/v1/admin/projects/:id/editor
```

Payload gồm:

- `expectedProjectVersion`.
- `expectedPageVersion`.
- Metadata patch có nullable semantics.
- Blocks đầy đủ.
- `requestedPublicationAction`: `NONE | PUBLISH | ARCHIVE | RESTORE_DRAFT`.

Backend dùng Prisma interactive transaction:

1. Đọc/lock logical version hiện tại.
2. Reject 409 nếu project/page version không khớp.
3. Upsert `ProjectPage` nếu project legacy chưa có page.
4. Apply metadata nullable patch và blocks.
5. Chạy completeness trên candidate state nếu publish.
6. Apply transition hợp lệ.
7. Tăng version, ghi audit event và commit.
8. Trả project + page + versions + publication status cuối.

## Bước triển khai

### Bước 1 — Data migration/version

- Thêm `contentVersion Int @default(1)` hoặc trường version tương đương cho `Project`.
- Migration backward-compatible, không đổi dữ liệu public.
- Backfill/default rõ ràng.

### Bước 2 — DTO và service command

- DTO strict, max block count/size và nullable field rõ ràng.
- Không nhận `publicationStatus` tùy ý; nhận action enum.
- Service transaction dùng cùng completeness policy hiện tại.

### Bước 3 — Web API và Server Action

- Thay chuỗi request page → metadata → publish bằng một request.
- Server Action trả structured result: validation issues, conflict hoặc success state.
- Không swallow error code thành message chung khi UI cần xử lý reload/merge.

### Bước 4 — Editor conflict UX

- Khi 409: giữ draft local, hiển thị dữ liệu server mới và lựa chọn reload/copy draft.
- Không tự overwrite.
- Sau success, cập nhật cả project/page version từ response.

### Bước 5 — Clear field UX

- Có nút/ý nghĩa rõ để xóa thumbnail, source, SEO override và optional dates.
- Preview completeness cập nhật ngay sau khi clear.

## Kết quả đầu ra bắt buộc

- Không còn partial state khi metadata, page hoặc publish validation fail.
- Retry sau lỗi không tạo version conflict giả.
- Hai admin sửa đồng thời: người lưu sau nhận 409, không ghi đè im lặng.
- Optional field có thể clear và đọc lại đúng `null`.
- Project không có page được upsert an toàn.

## Kiểm thử

- Unit: nullable normalization và candidate completeness.
- Service integration: transaction rollback ở từng failure point.
- Concurrency: stale project version, stale page version.
- E2E: save success, publish fail, clear fields, reload conflict.
- Verify cache invalidation cho admin list, public list/detail và sitemap.

## File dự kiến ảnh hưởng

- `server/prisma/schema.prisma` và migration mới.
- Project DTO/controller/service/spec.
- `web/src/features/projects/schemas.ts`.
- `web/src/features/projects/api.server.ts`.
- `web/src/features/projects/actions.ts`.
- `ProjectPageEditorClient.tsx`.

## Gate hoàn tất

- [x] Transaction rollback tests pass.
- [x] Conflict tests pass.
- [x] Clear nullable field pass từ UI đến Prisma mapping.
- [x] Mock/backend parity pass.
- [x] Typecheck/lint/test/build pass.
- [x] Migration rollback/compatibility evidence được lưu.

## Rollback

Giữ endpoint cũ trong một release dưới feature flag. Web chỉ chuyển sang command mới sau khi server deploy. Nếu command mới lỗi, tắt flag và quay về editor read-only hoặc endpoint cũ; không cho phép multi-request publish ở production.

