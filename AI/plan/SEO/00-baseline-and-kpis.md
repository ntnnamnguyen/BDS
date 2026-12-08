# Phase 00 — Baseline và KPI

**Trạng thái:** Partial — local baseline hoàn tất; production/Search Console/Analytics và KPI approval còn thiếu  
**Phụ thuộc:** Không  
**Mục tiêu:** Tạo điểm xuất phát có thể đo lường trước khi sửa SEO, tránh tối ưu theo cảm tính.

## Đầu vào

- Source hiện tại trong `web/` và `server/`.
- Domain production, hosting/CDN và quyền truy cập deployment.
- Google Search Console, GA4 hoặc công cụ analytics hiện có.
- Bing Webmaster Tools nếu đã thiết lập.
- Danh sách dự án/bài viết thực sự được phép xuất bản.

## Phạm vi

- Inventory URL và page type.
- Baseline crawl/index/metadata/schema/performance.
- Baseline nội dung, trust và conversion.
- Chốt KPI 30/60/90 ngày.

## Ngoài phạm vi

- Không sửa metadata, nội dung hoặc giao diện.
- Không submit URL, sitemap hoặc thay đổi tài khoản bên ngoài.
- Không cài dependency mới nếu chưa được duyệt.

## Phương pháp

### Bước 1 — Lập inventory source

1. Refresh local code map.
2. Trích danh sách route public từ `.codex/local-code-map/routes.tsv`.
3. Phân loại: homepage, listing, project detail, calculator, insight listing/detail, contact, legal, admin.
4. Đối chiếu dynamic route với API/content source để biết URL thực tế.
5. Đánh dấu từng URL: indexable, noindex, draft, archived hoặc internal.

**Kết quả bắt buộc:** Có `URL inventory` không trùng lặp, mỗi URL có owner và index policy.

### Bước 2 — Baseline kỹ thuật local

1. Kiểm tra metadata export/generateMetadata của từng page type.
2. Kiểm tra canonical inheritance.
3. Kiểm tra robots, sitemap, manifest, Open Graph, Twitter và favicon.
4. Kiểm tra semantic HTML, số lượng H1, alt/size của ảnh.
5. Kiểm tra JSON-LD khớp visible content.
6. Ghi nhận route admin và URL không được index.

**Kết quả bắt buộc:** Mọi issue có severity, file:line, tác động và phase xử lý.

### Bước 3 — Baseline production

Chỉ thực hiện khi domain truy cập được và chủ sở hữu cấp quyền:

1. Crawl production với công cụ được duyệt.
2. Ghi status code, redirect, canonical, robots, title, description, H1 và indexability.
3. Lấy PageSpeed Insights cho đại diện từng page type trên mobile/desktop.
4. Lấy báo cáo Search Console: Pages, Sitemaps, Core Web Vitals, Performance 3 tháng gần nhất.
5. Lấy analytics: organic sessions, landing pages, conversion và funnel.

**Kết quả bắt buộc:** Baseline phải có timestamp, environment và nguồn dữ liệu; không dùng dữ liệu ước đoán.

### Bước 4 — Baseline nội dung và trust

Chấm từng URL theo thang Pass/Partial/Fail:

- Tác giả thật và bio.
- Nguồn dữ liệu.
- Ngày xuất bản/cập nhật.
- Phương pháp/giả định.
- Tính nguyên bản.
- Độ đầy đủ và khả năng trả lời intent.
- Internal links.
- CTA phù hợp.
- Thông tin doanh nghiệp có thể xác minh.

**Kết quả bắt buộc:** Có content gap matrix theo page type và chủ đề.

### Bước 5 — Chốt KPI

1. Dùng baseline thật để đặt mục tiêu 30/60/90 ngày.
2. Phân biệt leading indicators và lagging indicators.
3. Gán owner, data source, cadence và ngưỡng cảnh báo.
4. Chủ sở hữu phê duyệt KPI trước Phase 01.

## Deliverables

- `AI/plan/SEO/evidence/00-url-inventory.md`
- `AI/plan/SEO/evidence/00-technical-baseline.md`
- `AI/plan/SEO/evidence/00-content-trust-baseline.md`
- `AI/plan/SEO/evidence/00-kpi-baseline.md`

Thư mục `evidence/` chỉ được tạo khi triển khai phase; không tạo dữ liệu giả trong bước lập kế hoạch.

## Lệnh kiểm tra dự kiến

```powershell
powershell -NoProfile -ExecutionPolicy Bypass -File .agents/skills/local-code-map/scripts/Build-CodeMap.ps1 -Root .
rg -n "metadata|generateMetadata|alternates|canonical|openGraph|application/ld\+json" web/src/app web/src/features
rg --files web/src/app | rg "robots|sitemap|manifest|opengraph|twitter"
```

## Gate bắt buộc

- [x] URL inventory bao phủ toàn bộ route public và admin tìm thấy trong source local.
- [ ] Mọi issue có severity và bằng chứng source/live. (Đã có source/local; chưa có production.)
- [x] Baseline không trộn local, preview và production.
- [ ] KPI có công thức, owner, nguồn và mục tiêu đã phê duyệt.
- [x] Không có thay đổi source trong Phase 00; source chỉ thay đổi khi chuyển sang Phase 01.

## Kết quả thực hiện

- [URL inventory](./evidence/00-url-inventory.md)
- [Technical baseline](./evidence/00-technical-baseline.md)
- [Content & trust baseline](./evidence/00-content-trust-baseline.md)
- [KPI baseline](./evidence/00-kpi-baseline.md)

## Điều kiện dừng

Dừng và yêu cầu chủ sở hữu nếu domain production, Search Console hoặc analytics chưa sẵn sàng. Có thể hoàn tất baseline local, nhưng không được đánh dấu toàn phase `Complete` khi thiếu baseline production bắt buộc.

