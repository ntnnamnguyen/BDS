# Phase 08 — Release gates và vận hành

**Trạng thái:** In progress — local release tooling, inventory, QA matrix và rollback runbook hoàn tất; preview/production/external sign-off chưa thực hiện  
**Phụ thuộc:** Phase 00–07 Complete  
**Mục tiêu:** Phát hành SEO thay đổi có kiểm soát, xác minh production và duy trì chất lượng lâu dài.

## Phạm vi

- Pre-release QA.
- Preview/staged rollout.
- Production verification.
- 24 giờ/7 ngày/28 ngày monitoring.
- Content/data maintenance ownership.

## Phương pháp

### Bước 1 — Consolidated change inventory

Liệt kê:

- Route mới/đổi/xóa.
- Redirect/canonical/index policy.
- Metadata/schema.
- Data model/API migration.
- Content/claim thay đổi.
- Analytics/external integration.
- Performance/accessibility change.

Mỗi item có owner, rollback và evidence phase.

### Bước 2 — Pre-release automated gate

Chạy theo phạm vi thực tế:

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .agents/skills/local-code-map/scripts/Build-CodeMap.ps1 -Root .

cd server
pnpm prisma:validate
pnpm typecheck
pnpm lint
pnpm test
pnpm test:e2e

cd ../web
pnpm typecheck
pnpm lint
pnpm build
```

Nếu bỏ check nào phải ghi lý do, rủi ro và approver.

### Bước 3 — Preview QA matrix

Kiểm tra desktop/mobile cho:

- Homepage.
- Project listing/detail đủ và thiếu optional data.
- Calculator + PDF.
- Insight listing/detail.
- Profile/methodology/privacy/contact.
- Admin noindex/auth.
- 404/error/loading states.

Trên mỗi URL:

- Status/redirect.
- Title/description/canonical/robots.
- H1/semantic/accessibility.
- OG image.
- JSON-LD.
- Internal links/CTA.
- Console/network errors.

### Bước 4 — Content/legal sign-off

Owner ký duyệt:

- Brand/contact/profile.
- Claim pháp lý/tài chính.
- Sources và update dates.
- Privacy/consent/disclaimer.
- Case study/testimonial rights.
- Published project completeness.

Không release nếu sign-off còn pending.

### Bước 5 — Rollout

1. Backup/record current production version.
2. Deploy ngoài giờ traffic cao nếu thay đổi lớn.
3. Migration backward-compatible trước web nếu có.
4. Smoke test route và lead flow.
5. Submit sitemap/IndexNow sau khi production verified, không trước.
6. Ghi release timestamp và commit SHA.

### Bước 6 — Post-release verification

#### Trong 1 giờ

- Homepage/public routes 200.
- Robots/sitemap 200.
- Admin noindex.
- Canonical/schema đúng.
- Lead submit và calculator hoạt động.
- Không 5xx/JS error tăng.

#### Sau 24 giờ

- Sitemap processed.
- URL inspection representative.
- Analytics events/conversions.
- Error/log/uptime.

#### Sau 7 ngày

- Index coverage/canonical/structured data.
- CWV lab/field early signals.
- Organic landing anomalies.
- Lead quality feedback.

#### Sau 28 ngày

- So với baseline Phase 00.
- Review KPI, content winners/losers và backlog.
- Không kết luận SEO chỉ từ biến động ngắn hạn nếu dữ liệu chưa đủ.

## Lịch vận hành

### Hàng tuần

- 404/5xx, lead errors, sitemap/index alert.
- Dự án có thay đổi giá/pháp lý.
- Content vừa xuất bản và internal link.

### Hàng tháng

- Search performance và conversion funnel.
- Project/content freshness.
- CWV và structured data.
- Competitor/SERP review thủ công theo intent chính.

### Hàng quý

- Content prune/merge/update.
- Trust/profile/methodology review.
- Privacy/data retention review.
- Schema/Google/Bing guideline changes.
- KPI và roadmap quý tiếp theo.

## Gate bắt buộc

### Release gate

- [ ] Tất cả phase 00–07 Complete và có evidence.
- [x] Automated local checks pass; production approver và release record vẫn cần trước deploy.
- [ ] Preview QA matrix pass.
- [ ] Content/legal/privacy sign-off hoàn tất.
- [ ] Rollback đã thử hoặc chứng minh khả thi.
- [ ] Production smoke test pass.
- [ ] Search Console/analytics monitoring hoạt động.
- [ ] Owner vận hành và lịch review được chỉ định.

## Điều kiện rollback khẩn cấp

Rollback hoặc disable feature nếu xảy ra:

- Public pages bị noindex/block crawl ngoài kế hoạch.
- Canonical diện rộng trỏ sai.
- Sitemap phát tán private/draft/admin URL.
- PII leak vào analytics/log.
- Lead flow hỏng.
- 5xx hoặc performance regression nghiêm trọng.
- Schema/visible content chứa claim sai có rủi ro tài chính/pháp lý.

## Bằng chứng cuối

- Release record: commit, timestamp, deploy URL/version.
- QA matrix.
- Search Console/Bing/analytics evidence.
- Before/after metrics.
- Known limitations.
- Backlog và owner.

## Kết quả thực hiện

- [Consolidated change inventory](./evidence/08-change-inventory.md)
- [Preview QA matrix](./evidence/08-preview-qa-matrix.md)
- [Release và rollback runbook](./evidence/08-release-runbook.md)

