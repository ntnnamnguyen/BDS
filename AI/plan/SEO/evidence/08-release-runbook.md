# Evidence 08 — Release và rollback runbook

## Pre-release

1. Ghi commit SHA, deploy URL, database backup/version và release owner.
2. Chạy code map, Prisma validate, server typecheck/lint/test/e2e/build.
3. Chạy web typecheck/lint/build và `npm run seo:release-check`.
4. Chạy QA matrix trên preview desktop/mobile.
5. Thu owner sign-off cho brand/contact, legal/financial claims, privacy/consent và project completeness.

## Rollout

1. Apply migration backward-compatible.
2. Deploy server; smoke `/health`, `/health/ready`, public project API và admin publish.
3. Deploy web với analytics disabled.
4. Smoke public routes, robots, sitemap, lead success/failure và calculator/PDF.
5. Record timestamp/SHA; submit sitemap chỉ sau khi smoke pass.
6. Bật analytics ở release riêng nếu DebugView/consent/account đã được duyệt.

## Monitoring

- **1 giờ:** routes/robots/sitemap 200, admin noindex/auth, canonical/schema, lead/calculator, 5xx/JS errors.
- **24 giờ:** sitemap processing, representative URL inspection, analytics events và uptime.
- **7 ngày:** coverage/canonical/structured data/CWV, organic anomaly và lead quality.
- **28 ngày:** so Phase 00 baseline, content winners/losers, backlog và threshold alert.

## Emergency rollback

Rollback web/server hoặc disable integration ngay khi có crawl block diện rộng, canonical sai, private URL trong sitemap, PII analytics, lead flow hỏng, 5xx/performance regression nghiêm trọng hoặc claim pháp lý/tài chính sai.

- Analytics: đặt `NEXT_PUBLIC_ANALYTICS_ENABLED=false` và redeploy.
- Schema sai: tắt JSON-LD riêng, giữ visible content.
- Project thiếu dữ liệu: archive/noindex và loại sitemap.
- Migration: vì field mới nullable/default, web/server cũ không phụ thuộc field; không drop column trong emergency.

## Release record template

- Commit SHA:
- Preview URL:
- Production URL/version:
- Migration version:
- Release owner:
- Content/legal/privacy approvers:
- Started/completed timestamp:
- Automated gate result:
- QA matrix link:
- Search Console/Bing submission evidence:
- Analytics DebugView evidence:
- Known limitations:
- Rollback decision/result:
