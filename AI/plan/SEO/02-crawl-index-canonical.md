# Phase 02 — Crawl, index và canonical

**Trạng thái:** In progress — source implementation hoàn tất; runtime/build và production inspection còn thiếu  
**Phụ thuộc:** Phase 01 Complete  
**Mục tiêu:** Đảm bảo crawler chỉ khám phá URL công khai có giá trị và mỗi trang có canonical chính xác.

## Phạm vi

- `robots.ts`.
- `sitemap.ts` động.
- `noindex` cho admin/internal/draft.
- Canonical theo page type.
- Status code, redirect và duplicate URL.

## Phương pháp

### Bước 1 — Định nghĩa index policy

Lập bảng bắt buộc:

| Page type | Index | Sitemap | Lý do |
|---|---:|---:|---|
| Homepage | Yes | Yes | Landing chính |
| Projects listing | Yes | Yes | Hub |
| Published project | Yes | Yes | Nội dung chi tiết |
| Draft/archived project | No | No | Không phải landing hợp lệ |
| Analysis calculator | Yes | Yes | Tool nguyên bản |
| Insights listing/detail | Yes | Yes | Content hub/detail |
| Contact | Tùy KPI | Tùy | Conversion page |
| Privacy/disclaimer | Có thể index | Tùy | Trust/legal |
| Admin | No | No | Internal |

Chủ sở hữu phê duyệt bảng trước khi code.

### Bước 2 — Robots

1. Tạo `web/src/app/robots.ts` bằng MetadataRoute.
2. Cho phép crawl public content.
3. Disallow `/admin/` và URL nội bộ rõ ràng.
4. Khai báo sitemap tuyệt đối.
5. Không dùng robots.txt thay cho `noindex` ở trang admin; áp dụng cả hai lớp.

**Kết quả bắt buộc:** `/robots.txt` trả 200, đúng domain và không vô tình block assets/public pages.

### Bước 3 — Sitemap động

1. Tạo `web/src/app/sitemap.ts`.
2. Bao gồm static public routes.
3. Lấy published projects từ API/data source production.
4. Lấy insight slugs từ content source.
5. Dùng absolute canonical URL.
6. `lastModified` chỉ lấy từ thay đổi nội dung thật (`updatedAt`, frontmatter date/updated).
7. Không đưa admin, draft, archive, query URL hoặc URL lỗi vào sitemap.

**Kết quả bắt buộc:** Mọi URL sitemap trả 200 và tự canonical; không có URL không indexable.

### Bước 4 — Noindex admin và nội bộ

1. Thêm metadata `robots: { index: false, follow: false }` tại admin layout.
2. Xác nhận auth redirect không tạo URL indexable mới.
3. Kiểm tra error/loading pages không phát sinh canonical riêng.

**Kết quả bắt buộc:** HTML `/admin` có `noindex,nofollow`; sitemap không chứa admin.

### Bước 5 — Canonical

1. Gỡ canonical `/` khỏi public layout hoặc chứng minh cơ chế override an toàn.
2. Mỗi page type tự tạo canonical tuyệt đối.
3. Bổ sung canonical cho analysis, disclaimer và insight detail.
4. Canonical project dùng slug chuẩn từ dữ liệu, không dùng input chưa chuẩn hóa nếu có redirect.
5. Chốt chính sách trailing slash, hostname và HTTP→HTTPS.

**Kết quả bắt buộc:** Không trang con nào canonical về homepage trừ homepage.

### Bước 6 — Redirect và status

- Redirect legacy `/expertInsights/*` phải là permanent và không tạo chain.
- 404 project/insight phải trả status 404 thật.
- Không index soft-404 hoặc mock fallback.
- Một URL nội dung chỉ có một phiên bản canonical.

## File dự kiến ảnh hưởng

- `web/src/app/robots.ts`
- `web/src/app/sitemap.ts`
- `web/src/app/(admin)/layout.tsx`
- `web/src/app/(public)/layout.tsx`
- Các page/generateMetadata public.
- API/content helpers nếu cần lấy URL động.

## Kiểm tra

```powershell
cd web
pnpm typecheck
pnpm lint
pnpm build
```

Sau khi chạy app/build:

```text
GET /robots.txt
GET /sitemap.xml
GET /admin
GET /analysis
GET /expert-insights/<slug>
GET /projects/<slug>
```

Mỗi response phải được ghi status, robots meta và canonical vào evidence.

## Gate bắt buộc

- [ ] Robots và sitemap trả 200. (Đã có route; chưa chạy được runtime trong phiên agent.)
- [x] Sitemap source chỉ nhận static URL đã duyệt, MDX và project `PUBLISHED` từ API thật; mock/admin bị loại.
- [x] Admin có `noindex,nofollow` và không nằm trong sitemap source.
- [x] Public layout không còn canonical `/`; mọi page type public đã có canonical riêng.
- [x] Redirect legacy `/expertInsights/:path*` là permanent và không có chain trong source.
- [ ] Build/typecheck/lint pass.
- [ ] Rich/live URL inspection evidence được lưu sau deploy.

## Kết quả thực hiện

- [Index policy và URL coverage](./evidence/02-index-policy.md)
- [Implementation evidence](./evidence/02-implementation-evidence.md)

## Rollback

Giữ sitemap/robots/canonical trong commit riêng. Nếu production phát hiện mất index diện rộng, revert commit này trước, sau đó kiểm tra domain/environment variable và data source; không vá bằng cách mở index toàn bộ.

