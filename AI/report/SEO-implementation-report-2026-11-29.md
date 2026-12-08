# Báo cáo tổng hợp triển khai SEO, AI discoverability và release readiness

**Dự án:** Hanoi Estate — `D:\vscodeProject\BDS\BDS`  
**Ngày báo cáo:** 29/11/2026  
**Phạm vi:** Phase 00–08 trong `AI/plan/SEO`  
**Kết luận:** Nền tảng source code, quality gates, performance/accessibility lab, analytics opt-in và release tooling đã được triển khai. Production deployment, dữ liệu thật, owner/legal approval và external account submission chưa được tự ý thực hiện.

## 1. Những gì đã triển khai

### Baseline, định vị và trust

- Lập inventory URL, baseline kỹ thuật/nội dung và khung KPI.
- Định vị sản phẩm theo pháp lý, dòng tiền và kịch bản rủi ro thay vì claim bán hàng chung chung.
- Thêm/chuẩn hóa About, Methodology, Privacy, Disclaimer và Contact.
- Giữ thông tin chưa xác minh ở trạng thái trung tính; không tạo hotline, profile, testimonial hoặc nguồn giả.
- Lead flow có validation, idempotency request ID, privacy link và trạng thái success/error rõ ràng.

### Crawl, index, canonical và metadata

- Thêm `robots.txt`, sitemap động, canonical, Open Graph, Twitter image và site config tập trung.
- Admin, mock data, project thiếu completeness và article chưa qua editorial gate bị `noindex`.
- Sitemap chỉ chứa canonical project/article đủ điều kiện; không đưa draft/admin/mock/private URL.
- Thêm Organization, Breadcrumb, RealEstateListing và Article JSON-LD có quality gate.
- Structured data dùng dữ kiện visible; không ép chuỗi khoảng giá vào numeric Offer.

### Project quality và data model

- Thêm migration cho legal source/date, price date, yield assumptions, analyst, reviewer, commercial disclosure và image rights.
- Backend chặn publish bằng `PROJECT_INCOMPLETE` khi thiếu dữ kiện bắt buộc.
- Admin editor hiển thị field và danh sách lỗi completeness.
- Public project có fact sheet: giá/ngày giá, pháp lý/nguồn/ngày kiểm tra, sales status, yield assumptions, analyst/reviewer, disclosure và timestamps.
- Project incomplete bị loại sitemap và noindex kể cả khi dữ liệu legacy vẫn đang Published.

### Content và AI discoverability

- Tạo topic map, content brief và editorial template theo Who–How–Why/answer-first.
- Frontmatter hỗ trợ author/profile, reviewer/profile, summary, methodology, sources, updated và indexable.
- Editorial gate yêu cầu nguồn và reviewer cho nhóm nội dung rủi ro cao.
- Ba bài cũ thiếu nguồn/tác giả thật được chuyển `indexable: false`, gỡ byline generic và loại khỏi production hub/sitemap.
- Thêm internal link giữa project, insight, calculator, methodology và contact.

### Performance, accessibility và UX

- Calculator có H1, mục đích, công thức, giả định và ví dụ server-rendered.
- Tám slider có accessible name; kết quả dùng polite live region.
- PDF runtime chỉ tải sau interaction, không tải trong initial page load.
- Mapbox CSS được giới hạn ở Location block; ảnh dưới fold không còn preload không cần thiết.
- Sửa main landmark, heading hierarchy, accessible brand link, contrast và reduced-motion behavior.
- Contact, Insight hub và Calculator đạt Lighthouse Accessibility 100 ở release build local cuối.

### Analytics, monitoring và privacy

- Thêm GA4 integration opt-in; mặc định tắt.
- Chỉ nhận Measurement ID đúng dạng; không lưu ID/token production trong repo.
- Event payload dùng strict property allowlist, bỏ key có dấu hiệu PII và không gửi query string.
- Có page view, Web Vitals, project view, calculator, report download, lead start/submit hooks.
- `submit_lead` chỉ phát sau Server Action/backend success; project/form/download event có session dedup và page view chặn Strict Mode double-fire.
- Thêm dashboard proposal, alert threshold và incident runbook.
- Không tạo GSC/Bing/GA4 property, không submit sitemap và không bật IndexNow khi chưa có owner approval.

### Release và vận hành

- Thêm `npm run seo:release-check` để kiểm tra robots, sitemap quality gate, admin noindex, analytics PII guard, env opt-in và editorial fields.
- Tạo consolidated inventory, preview QA matrix, release sequencing, monitoring 1h/24h/7d/28d và emergency rollback.
- Chuyển server prebuild sang `npm run prisma:generate` để không phụ thuộc `pnpm` có nằm trong PATH.
- Chuẩn hóa 5 file media có line-ending khiến full server lint fail; không thay đổi logic.

## 2. Kết quả performance lab

Lighthouse 13.0.1, Chrome headless, Next production build local, cùng mobile profile:

| Trang | Performance trước → sau | Accessibility trước → sau | LCP trước → sau | TBT trước → sau | CLS sau |
|---|---:|---:|---:|---:|---:|
| Calculator | 56 → 85 | 91 → 100 | 6.980 → 4.159 ms | 782 → 30 ms | 0 |
| Contact | 85 → 83* | 93 → 100 | 4.152 → 4.367 ms | 44 → 39 ms | 0 |
| Insight hub | 84 → 84 | 93 → 100 | 4.217 → 4.311 ms | 46 → 53 ms | 0 |

\* Biến động performance nhỏ của Contact nằm trong nhiễu lab; không có functionality/SEO content bị cắt. Insight hub có SEO score thấp có chủ đích vì chưa có article đủ nguồn nên đang noindex.

Calculator giảm TBT khoảng 96% nhờ trì hoãn PDF runtime. LCP lab vẫn chưa đạt 2,5 giây; cần đo preview/prod waterfall và CrUX trước khi kết luận CWV.

## 3. Automated verification

### Server

- Prisma Client generate: pass.
- Prisma schema validate: pass.
- TypeScript typecheck: pass.
- ESLint toàn server: pass.
- Unit tests: 6 suites, 11 tests pass.
- E2E tests: 1 suite, 3 tests pass.
- NestJS production build: pass.

### Web

- TypeScript typecheck: pass.
- ESLint: pass.
- Next.js production build: pass; 18 static pages generated.
- SEO release checker: pass — 3 content files, analytics opt-in, admin noindex, quality-gated sitemap.
- `git diff --check`: pass; Git chỉ cảnh báo cấu hình sẽ chuyển LF về CRLF cho 5 file media khi chạm lại.

## 4. Trạng thái từng phase

| Phase | Local/source status | Gate còn mở |
|---|---|---|
| 00 Baseline/KPI | Local baseline và công thức KPI có | Production/GSC/GA baseline, target và owner |
| 01 Trust/lead | Code foundation có | Brand/contact/legal verification, visual QA |
| 02 Crawl/index | Source policy có, build pass | Production URL inspection |
| 03 Metadata/entity | Source và build pass | Preview social/schema và owner entity verification |
| 04 Project quality | Migration source, gate, tests/build có | Apply migration, owner policy, external validators |
| 05 Content/AI | Editorial gate/topic map/internal link có | Tác giả/reviewer/source thật và editorial approval |
| 06 Performance/a11y | Before/after lab và fixes có | Field data, project/API preview, budget owner approval |
| 07 Measurement | Opt-in integration và runbook có | Consent/account/property, DebugView, GSC/Bing submission |
| 08 Operations | Tooling/inventory/QA/runbook có | Preview/production smoke, sign-off và release record |

Không phase nào được tuyên bố production Complete khi gate owner/external còn thiếu.

## 5. Việc bắt buộc trước production

1. Owner xác minh brand, người chịu trách nhiệm, contact, legal/privacy/disclaimer và performance budget.
2. Cung cấp tác giả/reviewer/source thật; chỉ đổi article sang indexable sau editorial review.
3. Backup database, apply migration `20261129090000_add_project_quality_fields`, deploy server trước web.
4. Điền đủ project quality fields và publish lại qua completeness gate.
5. Chạy preview QA matrix desktop/mobile, keyboard/screen reader, lead success/failure, PDF, map và schema validators.
6. Deploy web với analytics tắt; smoke robots/sitemap/canonical/lead flow.
7. Sau production verified mới submit sitemap vào Google/Bing.
8. Chỉ bật analytics sau consent/account approval và DebugView chứng minh không PII/double-fire.
9. Theo dõi 1 giờ, 24 giờ, 7 ngày và 28 ngày theo runbook.

## 6. Known limitations và rollback

- Homepage/project local cần API/database preview để đo đầy đủ; baseline Lighthouse homepage không hợp lệ khi API không chạy.
- Chưa có external Schema Markup Validator/Rich Results Test evidence.
- Chưa có dữ liệu CrUX/Search Console/GA4 production.
- Analytics có master switch để tắt ngay mà không ảnh hưởng lead flow.
- Migration chỉ thêm nullable/default fields, hỗ trợ rollout backward-compatible; emergency rollback không drop column.
- Schema sai có thể tắt riêng; content visible vẫn giữ.
- Project/article thiếu evidence phải archive/noindex và loại sitemap.

## 7. Tài liệu bàn giao

- Kế hoạch chính: `AI/plan/SEO/README.md` và Phase 00–08.
- Performance: `evidence/06-performance-accessibility-evidence.md`.
- Analytics: `evidence/07-analytics-event-contract.md`.
- External checklist: `evidence/07-external-submission-checklist.md`.
- Monitoring: `evidence/07-monitoring-runbook.md`.
- Inventory: `evidence/08-change-inventory.md`.
- QA matrix: `evidence/08-preview-qa-matrix.md`.
- Release/rollback: `evidence/08-release-runbook.md`.

Các deletion có sẵn dưới `web/legacy/prisma` không thuộc triển khai này và không bị phục hồi hoặc chỉnh sửa.
