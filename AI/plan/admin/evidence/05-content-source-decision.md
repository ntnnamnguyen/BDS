# Phase 05 — Content Source-of-Truth Decision

**Ngày chốt:** 2026-12-10  
**Trạng thái:** Approved (Short-term architecture)

## Quyết định

Giữ **MDX trong Git (`web/content/*.mdx`)** làm nguồn sự thật duy nhất (single source of truth) cho bài viết chuyên sâu (`expert-insights`), kết hợp **Editorial Inventory read-only** trong Admin tại `/admin/content`.

## Lý do

1. Không tạo hai hệ thống lưu trữ song song giữa Git và PostgreSQL.
2. Không cho phép runtime web production ghi trực tiếp xuống filesystem server.
3. Giữ nguyên quy trình review nguồn dữ liệu, tác giả, reviewer và ngày cập nhật qua Pull Request trước khi bật `indexable: true`.
4. Tránh mở rộng bề mặt rủi ro XSS/sanitization khi chưa có nhu cầu biên tập rich-text động trên CMS.

## Triển khai trong Admin

- Route `/admin/content` đọc danh sách bài viết từ `web/content/*.mdx` qua `getAllPosts()`.
- Chạy `getPostIndexabilityIssues()` cho từng bài và hiển thị trạng thái `Indexable` / `Noindex` cùng danh sách điều kiện còn thiếu.
- Không cung cấp nút bật `indexable` từ UI để tránh vượt qua editorial gate.
