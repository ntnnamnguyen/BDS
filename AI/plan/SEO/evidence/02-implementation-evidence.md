# Evidence 02 — Crawl, index và canonical

**Ngày triển khai:** 29/11/2026  
**Trạng thái:** Source complete; runtime/build/deploy verification pending.

Phase 01 vẫn còn owner/legal gates. Source Phase 02 được triển khai theo yêu cầu trực tiếp của chủ sở hữu, nhưng không được xem là cho phép deploy trước khi các gate trước đó hoàn tất.

## Đã triển khai

- `web/src/app/robots.ts`: allow public, disallow `/admin`, khai báo host và sitemap tuyệt đối.
- `web/src/app/sitemap.ts`: static URLs, MDX insights và project `PUBLISHED` từ API thật; không dùng mock fallback.
- `web/src/app/(admin)/layout.tsx`: `noindex`, `nofollow`, `noarchive`, `nocache`.
- `web/src/app/(public)/layout.tsx`: gỡ canonical `/` gây inheritance sai.
- `/analysis`: metadata/canonical qua server layout riêng.
- `/disclaimer`: metadata/canonical riêng.
- Project detail: canonical dùng `project.slug` từ dữ liệu đã validate.
- Insight detail: canonical riêng; mock article nhận `noindex,nofollow`.
- 404 metadata của project/insight nhận `noindex,nofollow`.
- Redirect `/expertInsights/:path*` đã tồn tại dưới dạng permanent trong `next.config.ts`; không thấy redirect trung gian khác.

## Static verification

- Không còn hardcode canonical rải rác; domain chỉ còn tại fallback trong `web/src/config/site.ts`.
- Mọi public page type trong route inventory có metadata/canonical source.
- Admin không xuất hiện trong static sitemap entries.
- `git diff --check` pass tại thời điểm ghi evidence.

## Gate còn mở

- Node/pnpm không có trong `PATH` của agent, vì vậy chưa chạy `typecheck`, `lint`, `build`.
- Local dev server không chạy, vì vậy chưa xác nhận HTTP 200 cho `/robots.txt` và `/sitemap.xml`.
- Chưa có production crawl, URL Inspection hoặc kiểm tra redirect/status live.
- Domain `hanoiestate.vn` vẫn cần owner xác nhận trước deploy.
