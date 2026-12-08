# Evidence 02 — Index policy

**Ngày ghi nhận:** 29/11/2026  
**Môi trường:** Source local; chưa phải production crawl

| Page type | Index | Sitemap | Canonical source |
|---|---:|---:|---|
| Homepage | Yes | Yes | `/` |
| Project listing | Yes | Yes | `/projects` |
| Published project | Yes | Yes | Slug chuẩn từ response API |
| Draft/archived project | No | No | Public API không trả dữ liệu này |
| Analysis calculator | Yes | Yes | `/analysis` |
| Insight listing | Yes | Yes | `/expert-insights` |
| Insight MDX detail | Yes | Yes | Slug file đã validate |
| Contact | Yes | Yes | `/contact`; landing có nội dung và mục đích riêng |
| About/methodology | Yes | Yes | Canonical riêng từng route |
| Privacy/disclaimer | Yes | Yes | Trust/legal content có canonical riêng |
| Admin | No | No | Layout `noindex,nofollow`; robots disallow |
| Development mock project/insight | No | No | Metadata `noindex` và sitemap loại mock project |

## Quy tắc hostname và URL

- Origin lấy từ `NEXT_PUBLIC_SITE_URL`; fallback hiện tại là `https://hanoie  state.vn`.
- Production bắt buộc HTTPS.
- URL cấu hình được chuẩn hóa về origin, không giữ credentials, query, hash hoặc path phụ.
- Canonical dùng URL tuyệt đối sinh từ một helper duy nhất.
- Không dùng trailing slash cho route con; homepage giữ `/`.

## Dynamic source policy

- Public Projects API chỉ trả `publicationStatus = PUBLISHED`; sitemap kiểm tra lại status trước khi thêm.
- Sitemap phân trang tối đa 49.900 project để dành dung lượng cho static và insight URLs trong giới hạn 50.000 URL.
- Khi mock fallback đang bật, sitemap không thêm project mock.
- Khi API project lỗi, sitemap vẫn trả static/insight entries; không thay bằng dữ liệu giả.
- Insight sitemap chỉ lấy `.mdx` đã parse thành công và dùng `date` frontmatter làm `lastModified`.
