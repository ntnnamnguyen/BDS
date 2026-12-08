# Evidence 04 — Structured data và fact sheet

**Ngày triển khai:** 29/11/2026  
**Phạm vi:** Source và local runtime checks; external validator/deploy pending.

## Project detail

- Visible breadcrumb và `BreadcrumbList` dùng cùng đường dẫn Trang chủ → Dự án → tên project.
- Visible fact sheet có giá/ngày giá, pháp lý/nguồn/ngày kiểm tra, sales status, lợi suất/giả định, analyst/reviewer, ngày xuất bản/cập nhật và disclosure.
- `RealEstateListing` chỉ xuất khi project vượt completeness gate.
- Schema dùng canonical, ảnh HTTP(S), address, `datePosted`, `dateModified` và Organization `@id`.
- Đã gỡ `price: "chuỗi khoảng giá"`. Chưa tạo `Offer` vì model hiện chưa có numeric price/currency/availability đủ tin cậy.
- JSON-LD tiếp tục escape ký tự `<` trước khi render.

## Insight detail

- `Article` chỉ xuất khi `indexable: true` và có author, author URL, updated date, summary, methodology và ít nhất một source.
- Nội dung rủi ro cao còn yêu cầu reviewer.
- Article liên kết canonical qua `mainEntityOfPage`, Person author và Organization publisher.
- Schema không thay thế visible byline, updated date, summary, methodology hoặc source list.

## Tests được thêm

- `project-completeness.spec.ts` có fixture đủ gate, thiếu evidence/rights/risk và trường hợp không công bố yield.
- Prisma Client 7.8.0 generate thành công; `prisma validate` xác nhận schema hợp lệ.
- Server `typecheck`, 6 test suites/11 tests, project-module lint và production build đều pass.
- Full server lint còn fail do 5 file `media` có line-ending Prettier tồn tại trước và ngoài phạm vi phase; không có lỗi lint trong module project thay đổi.
- Web `typecheck`, lint và Next.js production build pass; 18 static pages được tạo thành công.
- Schema Markup Validator, Rich Results Test và rendered JSON parse vẫn là release gate sau khi app chạy/deploy.
