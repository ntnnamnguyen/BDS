# Phase 00 — Test matrix v1

| Workflow | Success | Validation/transition | Concurrency | Authorization | Phase |
|---|---|---|---|---|---|
| Create project | Draft + empty page | name/slug invalid, duplicate slug | N/A | admin key | 01/07 |
| Atomic editor save | Metadata + blocks + 2 versions tăng | invalid DTO rollback | stale project/page → 409 | admin key | 01 |
| Clear nullable | Đọc lại đúng null | required field null reject | stale → 409 | admin key | 01 |
| Publish | Candidate complete → public | incomplete/invalid transition rollback | stale → 409 | admin key | 01/02 |
| Archive | Public biến mất | Draft/Archived archive reject | stale → 409 | admin key | 02 |
| Restore draft | Archived → Draft | state khác reject | stale → 409 | admin key | 02 |
| Delete draft | Bản ghi/page bị xóa | Published/Archived → 409 | state đổi giữa lúc thao tác → 409 | admin key | 02 |
| Protected preview | Mọi status render cùng public renderer | 404 | N/A | Basic Auth + admin key | 02 |
| Upload media | Object + DB row | type/size/magic reject | duplicate/idempotency | admin key | 03 |
| Media external failure | N/A | DB/storage compensation | retry/reconcile | admin key | 03 |
| Lead transition | Mỗi cạnh hợp lệ | cạnh sai reject | stale status conflict | RBAC | 05/06 |

## Bằng chứng tối thiểu trước release

- Unit: transition table, nullable normalization, candidate completeness.
- Service: no-write trước validation; transaction rollback; stale project và page.
- Controller/E2E: 400/401/404/409; preview noindex/no-store.
- Web: save/publish/archive/restore/delete; conflict giữ draft; mock parity.
- Regression: public route 404 sau archive, xuất hiện lại sau publish; sitemap thay đổi tương ứng.
