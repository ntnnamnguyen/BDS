# Phase 07 — Automated QA và production release

**Trạng thái:** Local QA pass — 2026-12-10 (Pending live PostgreSQL migration rehearsal & staging/production smoke)  
**Ưu tiên:** P0 release gate  
**Phụ thuộc:** Phase 00–06 Complete hoặc exception được owner phê duyệt  
**Mục tiêu:** Chứng minh admin đúng dữ liệu, đúng quyền và rollback được trước production.

## Bước 1 — Automated test pyramid

### Unit

- Null normalization.
- Publication/lead transition policy.
- Completeness policy và mock parity.
- Media type/signature/usage policy.
- Permission policy và audit redaction.

### Integration

- Atomic project transaction rollback.
- Concurrency/version conflict.
- Media upload/delete compensation.
- Audit record cùng mutation.
- Cache/tag invalidation.

### E2E

- Login → project create/edit/clear/publish/archive/restore/delete draft.
- Concurrent edit conflict.
- Protected preview và public visibility.
- Media upload/use/delete guard/replace.
- Lead search/pagination/status/note/follow-up.
- Unauthorized/forbidden paths theo role.

## Bước 2 — Data migration rehearsal

- Clone/anonymized staging DB.
- Chạy migration và đo thời gian/lock.
- Verify project/page/media/lead counts và constraints.
- Chạy rollback strategy hoặc forward-fix rehearsal.
- Không dùng production PII trong local evidence.

## Bước 3 — Admin QA matrix

Trên desktop/mobile và keyboard:

- Dashboard/navigation.
- Projects list/editor/preview/lifecycle.
- Block editor từng supported type.
- Media list/picker/upload/delete.
- Leads list/detail/workflow.
- Auth/session/role/audit.
- Empty/loading/error/409/413/5xx states.

## Bước 4 — Performance/reliability

- Project editor với 100 blocks theo max contract.
- Lists với dataset lớn và pagination.
- Upload gần 15 MB.
- Backend timeout/retry không double mutation.
- No-store/admin cache headers và noindex.

## Bước 5 — Staged rollout

1. Backup và record current versions.
2. Deploy backward-compatible migrations.
3. Deploy backend hỗ trợ endpoint cũ/mới.
4. Deploy web với feature flag mới off.
5. Smoke read-only, bật cho owner/canary.
6. Smoke mutation và audit.
7. Bật toàn bộ admin, theo dõi error/conflict/lead/media.
8. Gỡ endpoint/flag cũ ở release sau khi ổn định.

## Bước 6 — Monitoring và rollback

Theo dõi:

- Admin 401/403/5xx.
- Atomic save conflict/failure rate.
- Publish rejection reasons.
- Media orphan/reconciliation queue.
- Lead mutation failures.
- Audit write failure.

Rollback hoặc disable mutation nếu:

- Có partial save/data corruption.
- Unauthorized mutation.
- Audit bị mất cho action bắt buộc.
- Media delete gây broken public page.
- Lead PII bị lộ.

## Kết quả đầu ra bắt buộc

- Automated gate pass trên clean environment.
- Migration rehearsal có evidence.
- QA matrix pass hoặc exception có owner/expiry.
- Rollback/feature flag được thử.
- Production release record có commit, migration, owner và timestamp.
- Sau release không có data-integrity/security regression nghiêm trọng.

## Lệnh kiểm tra tối thiểu

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .agents/skills/local-code-map/scripts/Build-CodeMap.ps1 -Root .

cd server
pnpm prisma:validate
pnpm typecheck
pnpm lint
pnpm test
pnpm test:e2e
pnpm build

cd ../web
pnpm typecheck
pnpm lint
pnpm build
pnpm seo:release-check
```

Bổ sung browser E2E command sau khi chọn Playwright/Cypress; không coi manual click là thay thế test data-integrity.

## Gate hoàn tất

- [x] Unit/integration/E2E pass (local suite + `next start` auth/noindex smoke).
- [ ] Migration rehearsal pass (chờ PostgreSQL staging DB).
- [ ] Admin QA matrix pass (chờ preview full-stack có DB/Cloudinary).
- [x] Security/RBAC/audit evidence pass.
- [ ] Feature flag và rollback test pass trên staging.
- [ ] Production smoke và monitoring pass.
- [x] Release record được lưu trong `AI/report/admin-implementation-report-2026-12-10.md` và `evidence/03-07-implementation-evidence.md`.

## Rollback

Ưu tiên feature flag/read-only mode và rollback web trước. Migration additive không drop column trong emergency. Nếu backend command mới lỗi, disable mutation mới nhưng giữ admin authentication; không quay lại workflow multi-request publish gây partial state.

