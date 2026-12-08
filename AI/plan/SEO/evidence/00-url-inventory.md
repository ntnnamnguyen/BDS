# Evidence 00 — URL inventory

**Ngày ghi nhận:** 29/11/2026  
**Môi trường:** Source local + local dev server  
**Git HEAD:** `4991b6d93c82bde2b129905e159e6ae8840f5ba5` với working tree chưa commit  
**Nguồn:** `.codex/local-code-map/routes.tsv`, App Router source và content/mock fixtures.

## Public static routes

| Route | Page type | Index policy đề xuất | Owner |
|---|---|---|---|
| `/` | Homepage | Index | Website owner — cần gán tên |
| `/projects` | Project listing | Index | Project/content owner — cần gán tên |
| `/analysis` | Calculator | Index sau khi có metadata/text context | Product/content owner — cần gán tên |
| `/expert-insights` | Insight hub | Index | Editorial owner — cần gán tên |
| `/contact` | Lead conversion | Index | Website owner — cần gán tên |
| `/disclaimer` | Legal/trust | Index hoặc giữ discoverable; quyết định ở Phase 02 | Website/legal owner |
| `/about` | Profile/trust | Index sau owner verification | Nguyễn Thế Nam — cần xác nhận |
| `/methodology` | Methodology/trust | Index sau owner verification | Editorial owner — cần gán tên |
| `/privacy` | Privacy/trust | Index hoặc giữ discoverable; cần legal review | Data/legal owner — cần gán tên |

## Dynamic public routes

| Route template | Source | Index policy |
|---|---|---|
| `/projects/:slug` | Public Projects API | Chỉ project `PUBLISHED` đạt completeness gate |
| `/expert-insights/:slug` | `web/content/*.mdx` | Chỉ bài có author/source/date và được duyệt |

Development fixtures hiện có ba project `PUBLISHED`: `heritage-west-lake`, `grand-marina-hanoi`, `the-metropole-thanh-xuan`. Đây không phải bằng chứng production. `grand-marina-hanoi` thiếu mô tả, giá, pháp lý và lợi suất trong fixture.

Insight slugs local:

- `gia-can-ho-tay-ho-2026`
- `phong-thuy-nha-o-2026`
- `quy-hoach-vong-dai-4`

## Internal/admin routes

| Route | Policy bắt buộc | Ghi chú |
|---|---|---|
| `/admin` | `noindex,nofollow`; không sitemap | Internal |
| `/admin/projects` | `noindex,nofollow`; không sitemap | Internal |
| `/admin/projects/:id/edit` | `noindex,nofollow`; không sitemap | Internal |
| `/admin/media` | `noindex,nofollow`; không sitemap | Internal |
| `/admin/leads` | `noindex,nofollow`; không sitemap | Chứa PII |
| `/admin/settings` | Không có route trong source | Admin nav đang trỏ tới route chưa tồn tại |

## Coverage result

- Local code map sau Phase 01: 171 file, 34 route, 563 symbol.
- Inventory production chưa hoàn tất vì chưa có crawl/Search Console/API production evidence.
- Phase 02 phải biến policy này thành robots/sitemap/canonical/noindex thực tế.

