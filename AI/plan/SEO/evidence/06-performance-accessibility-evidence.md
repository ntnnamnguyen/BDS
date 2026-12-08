# Evidence 06 — Performance và accessibility

**Ngày đo:** 29/11/2026  
**Môi trường:** Next.js production build local, Chrome headless, Lighthouse 13.0.1, mobile preset mặc định.  
**Lưu ý:** Đây là lab data trên cùng máy/profile, không thay thế CrUX/field data production.

## Before/after

| Trang | Stage | Performance | Accessibility | SEO | LCP | TBT | CLS |
|---|---:|---:|---:|---:|---:|---:|---:|
| `/analysis` | Before | 56 | 91 | 92 | 6.980 ms | 782 ms | 0,002 |
| `/analysis` | After | 85 | 100 | 100 | 4.159 ms | 30 ms | 0 |
| `/contact` | Before | 85 | 93 | 92 | 4.152 ms | 44 ms | 0 |
| `/contact` | After | 83 | 100 | 100 | 4.367 ms | 39 ms | 0 |
| `/expert-insights` | Before | 84 | 93 | 58 | 4.217 ms | 46 ms | 0 |
| `/expert-insights` | After | 84 | 100 | 66* | 4.311 ms | 53 ms | 0 |

\* SEO score của insight hub thấp có chủ đích vì chưa có bài vượt editorial gate nên route đang `noindex`.

Raw reports được lưu cùng thư mục dưới tên `06-lighthouse-before-*.json` và `06-lighthouse-after-*.json`.

## Bottleneck và thay đổi

- PDF runtime trước đây được dynamic import nhưng component vẫn render ngay, gây tải `@react-pdf/renderer` trong initial interaction window. Nay chỉ tải sau khi người dùng chọn “Chuẩn bị báo cáo PDF”.
- Calculator có server-rendered H1, mục đích, công thức, giả định và ví dụ; interaction được giữ trong client page.
- Tám slider có accessible name; vùng kết quả dùng `aria-live="polite"`.
- Contact và insight hub có `<main>`; heading footer được đưa về hierarchy hợp lệ.
- Màu text body/bronze được tăng contrast; nội dung trên nền tối dùng màu sáng riêng.
- Mapbox CSS chỉ được import cùng Location block thay vì root layout.
- Ảnh dưới fold trong Sales Policy không còn preload/priority; LCP project hero vẫn giữ priority và kích thước ổn định.
- `prefers-reduced-motion` tiếp tục vô hiệu hóa animation/transition không thiết yếu.

## Giới hạn

- Homepage local trả 500 khi API project không chạy nên không có before/after đáng tin cậy.
- Project detail/map cần preview có API và dữ liệu project hoàn chỉnh.
- LCP lab vẫn trên 2,5 giây; phải đo preview/prod waterfall và CrUX trước khi tuyên bố đạt CWV.
- Owner chưa duyệt performance budget.
