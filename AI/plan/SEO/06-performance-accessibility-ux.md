# Phase 06 — Performance, accessibility và UX

**Trạng thái:** In progress — local performance/accessibility implementation và before/after lab hoàn tất; preview/field data và owner budget approval còn thiếu  
**Phụ thuộc:** Phase 05 Complete  
**Mục tiêu:** Tạo trải nghiệm nhanh, dễ đọc, dễ thao tác cho người dùng, crawler và browser agent.

## Phạm vi

- Core Web Vitals và bundle/runtime.
- Image/font/map/chart.
- Semantic HTML, heading, keyboard và form accessibility.
- SSR/text fallback cho calculator và nội dung tương tác.
- Mobile conversion UX.

## Phương pháp

### Bước 1 — Đo trước khi tối ưu

Chọn URL đại diện:

- Homepage.
- Projects listing.
- Project detail nặng nhất.
- Calculator.
- Insight detail.
- Contact.

Thu thập mobile/desktop Lighthouse lab và PageSpeed/CrUX field data nếu có. Ghi LCP, INP, CLS, TTFB và bundle observations.

**Kết quả bắt buộc:** Mỗi thay đổi performance phải liên hệ với bottleneck đã đo, không tối ưu suy đoán.

### Bước 2 — Hero và image pipeline

- Thay hero placeholder bằng asset có quyền sử dụng.
- Dùng đúng `priority`/preload cho LCP duy nhất.
- Khai báo `sizes`, width/height hoặc `fill` với container ổn định.
- Lazy-load ảnh dưới fold.
- WebP/AVIF khi pipeline hỗ trợ.
- Không dùng ảnh stock chung chung cho nội dung cần trust nếu có thể tạo ảnh/chart thật.

### Bước 3 — Map/chart/animation

- Lazy-load Mapbox/charts khi gần viewport hoặc theo interaction.
- Có text/table fallback cho dữ liệu quan trọng.
- Tôn trọng `prefers-reduced-motion`.
- Không để animation trì hoãn CTA/content.
- Theo dõi third-party script cost.

### Bước 4 — Calculator

- Page shell, title, intro, công thức, assumptions và example phải server-render được.
- Client component chỉ đảm nhiệm interaction.
- Kết quả có label/unit và accessible live region phù hợp.
- PDF/download CTA không block main thread khi tải trang.
- Trạng thái mặc định không được ngụy trang thành lời hứa lợi nhuận.

### Bước 5 — Semantic/accessibility

- Một H1 mô tả mục đích mỗi trang.
- H2/H3 theo hierarchy.
- Dùng `main`, `nav`, `article`, `section`, `footer` đúng ngữ nghĩa.
- Skip link target hợp lệ.
- Form có label, error association, focus state và keyboard flow.
- Contrast đạt WCAG AA cho text/controls chính.
- Icon-only links có accessible name.

### Bước 6 — Cache/data fetching

- Xác định freshness cho project/insight.
- Không cache dữ liệu cá nhân/lead.
- Dùng revalidation phù hợp cho content công khai.
- Tránh duplicate fetch trong metadata + page khi framework có memoization phù hợp.

## Mục tiêu kỹ thuật

Mục tiêu cuối dựa trên field data, tối thiểu:

- LCP ≤ 2,5 giây ở percentile chuẩn khi có đủ field data.
- INP ≤ 200 ms.
- CLS ≤ 0,1.
- Không critical accessibility violation trong kiểm tra đại diện.
- Không regression đáng kể về bundle hoặc server response không giải trình.

Lab score chỉ dùng chẩn đoán, không thay field data.

## File dự kiến ảnh hưởng

- Homepage/project/detail blocks.
- `web/src/app/(public)/analysis/page.tsx` và investment components.
- Image/UI/layout components.
- Fonts/global CSS/Next config khi có bằng chứng.

## Kiểm tra

```powershell
cd web
pnpm typecheck
pnpm lint
pnpm build
```

Sau deploy preview:

- Lighthouse mobile/desktop theo URL matrix.
- Keyboard-only smoke test.
- Screen reader/axe smoke test nếu công cụ sẵn có.
- Network waterfall và image dimensions.
- Test JS disabled cho text/fallback quan trọng.

## Gate bắt buộc

- [x] Có before/after metrics cùng thiết bị/network profile.
- [x] Không giảm chức năng hoặc SEO content để đổi lấy score.
- [x] Hero/ảnh đại diện giữ container ổn định, alt/sizes và một LCP priority phù hợp.
- [x] Calculator có server-rendered context, accessible sliders/output và PDF tải theo interaction.
- [x] URL đại diện không còn critical accessibility violation trong Lighthouse; keyboard/screen-reader preview vẫn cần smoke test.
- [x] Build/typecheck/lint pass.
- [ ] Performance budget được ghi và owner phê duyệt.

## Kết quả thực hiện

- [Before/after performance và accessibility](./evidence/06-performance-accessibility-evidence.md)
- [Performance budget đề xuất](./evidence/06-performance-budget.md)

## Rollback

Tách performance refactor theo bottleneck. Nếu dynamic import/cache làm sai dữ liệu hoặc UX, revert thay đổi đó riêng; không giữ optimization gây correctness regression.

