# Phase 01–02 — Implementation evidence

Ngày xác minh: 2026-11-30.

## Đầu ra đã triển khai

- Migration additive `content_version INTEGER NOT NULL DEFAULT 1`.
- Command duy nhất `PUT /api/v1/admin/projects/:id/editor` cập nhật metadata, blocks và publication action trong Prisma interactive transaction `Serializable`.
- Optimistic lock đồng thời `expectedProjectVersion` và `expectedPageVersion`; stale trả `PROJECT_VERSION_CONFLICT` (409).
- Legacy project thiếu page được tạo an toàn ngay trong transaction.
- Nullable metadata clear được từ editor; JSON analysis dùng `Prisma.DbNull`.
- State machine backend: DRAFT→PUBLISHED→ARCHIVED→DRAFT; transition khác bị chặn bằng `PROJECT_TRANSITION_INVALID`.
- Publish quality gate chạy trên candidate state trước mọi write.
- Editor không còn gửi status tự do; action hiển thị theo status.
- Conflict UX giữ draft, cho sao chép draft hoặc tải dữ liệu mới.
- Hard-delete chỉ dành cho DRAFT và yêu cầu nhập đúng slug trên UI.
- Preview `/admin/projects/:id/preview` dùng admin API theo ID và chung `ProjectDetailView` với public page; route dynamic, `revalidate=0`, metadata noindex và proxy gắn `private, no-store`.
- Mock kiểm tra version, completeness, transition và draft-only delete giống backend.
- Cache tags/path gồm admin list/edit/preview, public list/detail và sitemap.

## Migration compatibility và rollback

Forward SQL chỉ thêm một cột có default, không rewrite contract của field cũ. Thứ tự deploy an toàn:

1. Chạy migration.
2. Deploy server có endpoint editor.
3. Deploy web chuyển sang atomic command.
4. Giữ endpoint cũ một release cho client cũ, nhưng Web mới không còn gọi chuỗi multi-request.

Rollback ứng dụng: quay Web về read-only editor hoặc release trước; không bật lại multi-request publish. Rollback schema thủ công chỉ sau khi mọi server mới đã dừng:

```sql
ALTER TABLE "projects" DROP COLUMN "content_version";
```

Không chạy rollback schema nếu cần giữ version để điều tra conflict. Migration chưa được deploy vào database bên ngoài trong phiên triển khai này.

## Kết quả xác minh

| Gate | Kết quả |
|---|---|
| Prisma generate/validate | Pass |
| Server typecheck/lint/build | Pass |
| Server unit | 8 suites, 22 tests pass |
| Server E2E | 1 suite, 4 tests pass; gồm auth và DTO atomic editor |
| Web typecheck/lint | Pass |
| Web production build | Pass; preview route được nhận là dynamic |
| Code map | 196 files, 657 symbols, 718 imports, 37 routes, 9 tests |

Unit coverage trực tiếp gồm transition hợp lệ/không hợp lệ, stale project version, stale page version, nullable clear, legacy page upsert và publish validation không tạo write. Production build lần đầu bị chặn bởi sandbox không tải được Google Fonts; build xác minh lại với network đã pass.
