# Phase 00 — Null contract v1

## Quy tắc chung

- Field không xuất hiện: giữ nguyên.
- Field gửi `null`: xóa giá trị nullable trong database.
- Chuỗi rỗng ở field nullable: Web chuẩn hóa thành `null`; backend cũng trim và chuẩn hóa thành `null`.
- `name`, `slug`, enum và boolean không nhận `null`.
- Mảng rỗng có nghĩa là chủ động xóa toàn bộ phần tử.
- `analysis: null` xóa JSON; object rỗng không được tự hiểu là null.

## Bảng field editor

| Field | Omit | `null` | Chuỗi rỗng | Ghi chú |
|---|---|---|---|---|
| name, slug | Giữ nguyên | Reject | Reject | Slug theo regex URL segment |
| thumbnailUrl, description | Giữ nguyên | Clear | → null | URL ảnh được quality gate kiểm tra khi publish |
| location, priceRange | Giữ nguyên | Clear | → null | Nullable |
| priceAsOf, legalCheckedAt | Giữ nguyên | Clear | UI → null | ISO datetime hoặc null |
| legalStatus, legalSourceUrl | Giữ nguyên | Clear | → null | Source URL phải HTTP(S) khi có giá trị |
| expectedYield, yieldAssumptions | Giữ nguyên | Clear | → null | Assumptions bắt buộc khi publish |
| analystName, reviewerName | Giữ nguyên | Clear | → null | Bắt buộc khi publish |
| commercialDisclosure | Giữ nguyên | Clear | → null | Bắt buộc khi publish |
| seoTitle, seoDescription | Giữ nguyên | Clear | → null | Optional override |
| imageRightsConfirmed | Giữ nguyên | Reject | N/A | Boolean |
| analysis | Giữ nguyên | Clear JSON | N/A | Object phải đúng schema |
| blocks | N/A | Reject | N/A | Mảng rỗng là xóa toàn bộ blocks |

## Ánh xạ đã triển khai

- Web Zod: `updateProjectMetadataInputSchema` dùng `.nullable().optional()` cho field nullable.
- Nest DTO: `EditorProjectMetadataDto` mô tả nullable trong OpenAPI và validation.
- Prisma: text/date nullable ghi SQL `NULL`; `analysis: null` ánh xạ `Prisma.DbNull`.
- Response đọc lại luôn trả `null`, không trả chuỗi rỗng cho field đã clear.
