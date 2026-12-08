# Phase 00 — Baseline, workflow và API contract

**Trạng thái:** Complete — 2026-11-30  
**Ưu tiên:** P0  
**Phụ thuộc:** Không  
**Mục tiêu:** Chốt hành vi đúng trước khi refactor để frontend, Server Action và backend dùng cùng một contract.

## Phạm vi

- Project editor/save/publication/delete.
- Media upload/usage/delete.
- Lead status lifecycle.
- Admin authentication và mutation boundary.
- Mock behavior so với backend thật.

## Bước triển khai

### Bước 1 — Lập workflow matrix

Ghi rõ cho từng thao tác:

- Actor được phép.
- Trạng thái đầu/cuối.
- Validation bắt buộc.
- Dữ liệu thay đổi.
- Cache/tag cần invalidate.
- Audit event.
- Rollback khi request phụ thất bại.

Tối thiểu phải có: create project, edit metadata/page, publish, archive, restore draft, hard-delete draft, upload/delete media, update lead status.

**Kết quả bắt buộc:** Một workflow matrix được owner/product xác nhận; không còn transition mơ hồ.

### Bước 2 — Chốt null semantics

Với từng field metadata, xác định:

- Field không xuất hiện: giữ nguyên.
- Field `null`: xóa dữ liệu.
- Chuỗi rỗng: reject hoặc normalize thành `null` theo contract.
- Mảng rỗng: xóa danh sách có chủ đích.

**Kết quả bắt buộc:** Zod, DTO, OpenAPI và Prisma mapping có cùng semantics.

### Bước 3 — Chốt state machine

Đề xuất:

- `DRAFT → PUBLISHED`: chỉ khi completeness pass.
- `PUBLISHED → ARCHIVED`: gỡ khỏi public và sitemap.
- `ARCHIVED → DRAFT`: restore để biên tập lại.
- `DRAFT → deleted`: hard delete sau typed confirmation.
- Không hard-delete Published/Archived.

Lead lifecycle đề xuất:

- `NEW → CONTACTED → FOLLOWING → CLOSED`.
- `NEW/CONTACTED/FOLLOWING → CANCELLED`.
- Reopen chỉ qua action riêng và có lý do/audit.

**Kết quả bắt buộc:** Backend reject transition ngoài state machine bằng error code ổn định.

### Bước 4 — Chốt source of truth và mock parity

- Backend là nguồn sự thật cho validation, transition và authorization.
- Frontend validation chỉ hỗ trợ UX.
- Mock phải chạy cùng pure policy function hoặc fixture contract; không bypass completeness.

**Kết quả bắt buộc:** Cùng input phải cho cùng kết quả ở mock và backend, trừ external storage.

### Bước 5 — Tạo test matrix trước implementation

Bao phủ tối thiểu:

- Success path.
- Validation failure không tạo partial state.
- Concurrent edit trả 409.
- Clear nullable field.
- Invalid publication/lead transition.
- External media failure.
- Unauthorized/forbidden mutation.

## Kết quả đầu ra bắt buộc

- Workflow matrix bao phủ mọi mutation admin hiện có và dự kiến thêm.
- Null semantics thống nhất giữa Web, OpenAPI/DTO và Prisma.
- Publication/lead state machine không còn transition mơ hồ.
- Error code catalogue đủ để UI phân biệt validation, conflict, forbidden và backend failure.
- Test matrix ánh xạ từng workflow với success, failure, concurrency và authorization case.

## Deliverables

- `AI/plan/admin/evidence/00-workflow-matrix.md`.
- `AI/plan/admin/evidence/00-null-contract.md`.
- `AI/plan/admin/evidence/00-test-matrix.md`.
- Error code catalogue cho UI mapping.

## Gate hoàn tất

- [x] Workflow matrix được duyệt.
- [x] Null semantics được duyệt.
- [x] Publication và lead state machine được duyệt.
- [x] Mock parity rule được ghi.
- [x] Test matrix liên kết tới từng phase sau.

## Rollback

Phase này chủ yếu là tài liệu/contract. Nếu quyết định thay đổi, cập nhật version của contract và ghi migration impact trước khi sửa code.

