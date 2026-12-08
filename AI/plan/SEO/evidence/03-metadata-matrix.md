# Evidence 03 — Metadata matrix

**Ngày review:** 29/11/2026  
**Quy ước:** Public title được template thêm `| Hanoi Estate` nếu title chưa chứa brand.

| Route/page type | Title intent | Canonical | Social image |
|---|---|---|---|
| `/` | Cố vấn đầu tư BĐS Hà Nội dựa trên dữ liệu | `/` | Brand fallback |
| `/projects` | Dự án Hà Nội được phân tích | `/projects` | Brand fallback |
| `/projects/:slug` | Phân tích + tên dự án hoặc `seoTitle` | Slug chuẩn từ API | Thumbnail thật hoặc fallback |
| `/analysis` | Công cụ phân tích dòng tiền | `/analysis` | Brand fallback |
| `/expert-insights` | Báo cáo và phân tích Hà Nội | `/expert-insights` | Brand fallback |
| `/expert-insights/:slug` | Title tự nhiên từ frontmatter | Slug MDX | Cover thật hoặc fallback |
| `/about` | Người xây dựng Hanoi Estate | `/about` | Brand fallback |
| `/methodology` | Phương pháp thẩm định | `/methodology` | Brand fallback |
| `/contact` | Trao đổi nhu cầu đầu tư | `/contact` | Brand fallback |
| `/privacy` | Chính sách bảo mật | `/privacy` | Brand fallback |
| `/disclaimer` | Miễn trừ trách nhiệm đầu tư | `/disclaimer` | Brand fallback |

## Review result

- Static title intents là duy nhất và mô tả đúng nội dung trang.
- Description không rỗng trên public page type.
- Canonical và `og:url` được sinh từ cùng `path` trong `createPageMetadata()`.
- Helper dùng absolute title khi title đã chứa brand, tránh `Hanoi Estate | Hanoi Estate`.
- Project/insight metadata động không dùng mock trong production; mock detail bị noindex.
- Metadata production vẫn cần audit dữ liệu `seoTitle`, `seoDescription`, excerpt và cover thật sau deploy.
