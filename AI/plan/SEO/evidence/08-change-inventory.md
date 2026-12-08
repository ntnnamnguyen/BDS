# Evidence 08 — Consolidated change inventory

| Hạng mục | Thay đổi | Rollback | Evidence |
|---|---|---|---|
| Routes | Thêm about, methodology, privacy, robots, sitemap và social images | Gỡ từng route độc lập | Phase 01–03 |
| Index policy | Admin/mock/incomplete project/unverified article noindex; sitemap quality-gated | Tắt filter riêng sau review, không mở index đại trà | Phase 02, 04, 05 |
| Metadata/schema | Canonical/OG/Twitter, Organization, Breadcrumb, Listing, Article có gate | Gỡ schema riêng mà không gỡ visible content | Phase 03–05 |
| Project data | Thêm legal source/date, price date, assumptions, analyst/reviewer/disclosure/image rights | Migration backward-compatible nullable; giữ web noindex nếu API cũ | Phase 04 |
| Content | Ba bài chưa xác minh chuyển noindex; thêm editorial gate/topic map | Giữ noindex hoặc archive | Phase 05 |
| Performance/a11y | PDF on-demand, server context calculator, slider names, landmarks, contrast, scoped Mapbox CSS | Revert từng optimization nếu correctness regression | Phase 06 |
| Analytics | GA4 opt-in, strict allowlist, Web Vitals và funnel events không PII | `NEXT_PUBLIC_ANALYTICS_ENABLED=false` | Phase 07 |
| Operations | Release checker, QA matrix, monitoring/rollback runbook | Không ảnh hưởng runtime nếu gỡ script/docs | Phase 08 |

## Thay đổi cần deployment sequencing

1. Backup/record production version.
2. Deploy migration server trước; migration chỉ thêm nullable/default field.
3. Deploy server và xác nhận health/API/admin publish gate.
4. Deploy web với analytics vẫn tắt.
5. Smoke test, sau đó mới submit sitemap.
6. Analytics chỉ bật ở release riêng sau consent/account approval.
