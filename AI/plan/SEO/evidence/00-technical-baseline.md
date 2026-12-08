# Evidence 00 — Technical SEO baseline

**Ngày ghi nhận:** 29/11/2026  
**Phạm vi:** Source local; không đại diện production  
**Framework:** Next.js `16.2.3`, App Router, Turbopack dev.

## Findings

| Severity | Finding | Evidence | Phase |
|---|---|---|---|
| Critical | Chưa có `robots.ts` và `sitemap.ts` | Không có file dưới `web/src/app/` | 02 |
| Critical | Admin chưa khai báo `noindex,nofollow` | `web/src/app/(admin)/layout.tsx` chỉ có title/description | 02 |
| High | Public layout khai báo canonical `/`; trang con không override có thể nhận canonical sai | `web/src/app/(public)/layout.tsx:16` | 02 |
| High | `/analysis` là Client Component và không export metadata | `web/src/app/(public)/analysis/page.tsx:1` | 02/06 |
| High | `/disclaimer` chưa có metadata/canonical riêng | `web/src/app/(public)/disclaimer/page.tsx` | 02/03 |
| High | Insight detail có OG/Twitter nhưng thiếu canonical | `web/src/app/(public)/expert-insights/[slug]/page.tsx` | 02/03 |
| High | Homepage title trước Phase 01 đã chứa brand trong khi parent có template, có nguy cơ lặp brand | Đã sửa title child ở Phase 01; cần kiểm tra rendered title | 03 |
| Medium | Không có OG image mặc định/manifest | Không có metadata file convention tương ứng | 03 |
| Medium | Organization schema hiện còn ít entity fields | `web/src/app/(public)/page.tsx` | 03 |
| Medium | Project `RealEstateListing` đặt price dạng text trực tiếp và thiếu Offer/date fields | `web/src/app/(public)/projects/[slug]/page.tsx` | 04 |
| Medium | Insight chưa có Article JSON-LD và author profile linkage | Insight detail/template | 04 |
| Medium | Calculator content quan trọng chủ yếu client-rendered | `web/src/app/(public)/analysis/page.tsx` | 06 |
| Medium | Homepage chưa có hero image thật | Solid background intentional sau Phase 01; asset thật còn thiếu | 06 |
| Low | Admin navigation có `/admin/settings` nhưng route không tồn tại | `web/src/app/(admin)/layout.tsx` | Backlog admin |

## Existing strengths

- HTML root có `lang="vi"`.
- Public layout có skip link và semantic main wrapper.
- Project detail có dynamic metadata, canonical, `BreadcrumbList` và `RealEstateListing` cơ bản.
- Project hero dùng Next Image với `alt`, `fill`, `sizes` và `priority`.
- Mock UI/fallback bị tắt khi `NODE_ENV === "production"`.
- Homepage, about, methodology, privacy và contact trả HTTP 200 trên local dev sau Phase 01.

## Production baseline — pending

Chưa có:

- Production crawl/status/canonical evidence.
- Search Console Pages/Sitemaps/Performance/CWV.
- PageSpeed/CrUX production metrics.
- Analytics conversion baseline.
- Bing Webmaster Tools state.

Không được suy diễn production từ local dev.

