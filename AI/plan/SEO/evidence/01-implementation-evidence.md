# Evidence 01 — Positioning, trust và lead foundation

**Ngày triển khai:** 29/11/2026  
**Trạng thái:** Code foundation hoàn tất; owner/legal verification và visual QA pending.

## Thay đổi đã thực hiện

### Homepage

- H1 mới mô tả dịch vụ: “Cố vấn đầu tư bất động sản Hà Nội dựa trên dữ liệu”.
- Subheading nêu pháp lý, dòng tiền và kịch bản rủi ro.
- CTA không còn claim “độc quyền”.
- Thêm block phương pháp ba trụ cột và link tới methodology.
- Gỡ comment/TODO hero placeholder; giữ nền trung tính cho tới khi có asset thật.

### Trust routes

- `/about`: chỉ dùng tên và định vị đã tồn tại trong source; không thêm năm kinh nghiệm/chứng chỉ/thành tích giả.
- `/methodology`: khung 5 bước, policy nguồn/giả định/sửa lỗi.
- `/privacy`: mô tả form fields, mục đích, chia sẻ, lưu trữ, quyền và giới hạn an toàn.

### Contact/lead

- Gỡ social link `#`, hotline và email mẫu.
- Thay bằng quy trình tiếp nhận 3 bước không hứa thời gian phản hồi.
- Gỡ claim “bảo mật tuyệt đối”.
- Contact form và private contact dialog liên kết `/privacy`.
- Đổi CTA “Gửi yêu cầu bảo mật” thành “Gửi yêu cầu tư vấn”.

### Navigation/footer

- Thêm `/methodology` và `/contact` vào public nav.
- Thêm `/about`, `/methodology`, `/privacy` vào footer.
- Gỡ copy “căn hộ ngoại giao không công khai” và “Hotline đang cập nhật”.

## Files

- `web/src/app/(public)/page.tsx`
- `web/src/app/(public)/contact/page.tsx`
- `web/src/app/(public)/about/page.tsx`
- `web/src/app/(public)/methodology/page.tsx`
- `web/src/app/(public)/privacy/page.tsx`
- `web/src/components/layout/footer.tsx`
- `web/src/config/navigation.ts`
- `web/src/features/leads/components/ContactPageClient.tsx`
- `web/src/features/leads/components/PrivateContactFormClient.tsx`

## Verification

- Local dev HTTP 200: `/`, `/about`, `/methodology`, `/privacy`, `/contact`.
- Next dev compiled routes without logged compile error.
- Local code map refreshed: 171 files, 563 symbols, 625 imports, 34 routes, 6 tests.
- Mock UI/fallback remains disabled in production via `isUiMockModeEnabled()`.
- `pnpm typecheck`/`pnpm lint` chưa chạy được vì node/pnpm không có trong PATH của agent session; đây là gate còn mở.

## Chưa hoàn tất

- Owner verification của tên/profile/brand/contact.
- Legal/data review privacy wording và retention process.
- Ảnh profile/hero/project thật có quyền sử dụng.
- Screenshot desktop/mobile và keyboard/accessibility QA.
- Social/hotline/email chỉ được thêm khi có dữ liệu thật.
- Sample report/case study chỉ được thêm khi có quyền và nguồn.

