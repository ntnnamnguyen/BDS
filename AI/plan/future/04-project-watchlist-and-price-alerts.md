# Phase 04 — Hệ thống Theo dõi Biến động Giá & Pháp lý (Watchlist Lead)

**Ưu tiên:** P1 (Kế tiếp)  
**Trạng thái:** Complete  
**Phụ thuộc:** Không

---

## 1. Mục tiêu & Bài toán thị trường

Chu kỳ ra quyết định mua BĐS giá trị lớn thường kéo dài 1–3 tháng. Hiện nay website chỉ có một phễu thu lead duy nhất là form *"Trao đổi / Gửi yêu cầu tư vấn"* (`/contact` và `PrivateContactForm`). Rất nhiều khách hàng đang tìm hiểu sớm **không muốn bị gọi điện sales ngay**, nên họ rời trang mà không để lại dấu vết.

Phase 04 tạo ra phễu thu lead thứ hai có ma sát cực thấp (**Low-friction Watchlist**):
- Khách có thể bấm **"Theo dõi cập nhật Pháp lý & Bảng giá dự án"** ngay trên trang chi tiết dự án hoặc trong `FloorPlanBlock` (theo dõi riêng một Tòa sắp mở bán).
- Chế độ tương tác tôn trọng người dùng: chỉ hỏi **Kênh nhận tin (Email hoặc Zalo/SĐT)** và **Nhóm thông tin muốn nhận**, cam kết không gọi điện làm phiền khi khách chỉ chọn nhận bản tin cập nhật.

---

## 2. Thiết kế dữ liệu & Schema (`web/prisma/schema.prisma`)

Tận dụng bảng `leads` hiện có để tái sử dụng toàn bộ workflow chăm sóc, phân công, lịch sử `lead_activities`, `anonymize` và bảo mật Turnstile:

### 2.1. Mở rộng model `Lead` (migration `0004_lead_intent_watchlist.sql`)
- Thêm enum `LeadIntent`:
  - `CONSULTATION` (mặc định — yêu cầu tư vấn trực tiếp)
  - `WATCHLIST` (theo dõi cập nhật dự án)
  - `FINANCIAL_SCENARIO` (gửi bài toán tài chính từ Phase 01)
  - `PROJECT_COMPARISON` (gửi yêu cầu so sánh từ Phase 03)
- Thêm cột `intent LeadIntent @default(CONSULTATION)` và `watchlistTopics Json? @map("watchlist_topics")` trên bảng `leads`.
- **Lưu ý quan trọng về validation (`createLeadInputSchema`):**
  - Với `intent === "CONSULTATION"`, bắt buộc có `phone`.
  - Với `intent === "WATCHLIST"`, cho phép khách chỉ nhập **Email** *hoặc* **SĐT/Zalo** (chỉ cần ≥ 1 trong 2 hợp lệ), không ép nhập cả lời nhắn dài.

---

## 3. Luồng Frontend & Quản trị Admin

### 3.1. Giao diện Watchlist công khai
- Tạo component `ProjectWatchlistWidget.tsx` đặt tại `web/src/features/leads/components/`:
  - Nhúng gọn vào `ProjectDetailView.tsx` (dưới thanh Dữ kiện thẩm định hoặc cạnh form liên hệ) và hiển thị nhắc nhẹ trong `FloorPlanBlock` đối với tòa đang trạng thái `COMING_SOON`.
  - Chủ đề theo dõi (checkbox chọn nhiều):
    - `PRICE_UPDATE`: Khi có bảng giá / đợt ra hàng mới
    - `LEGAL_MILESTONE`: Khi xác minh thêm văn bản pháp lý mới
    - `CONSTRUCTION_PROGRESS`: Khi cập nhật tiến độ xây dựng định kỳ
  - Kênh nhận: Email hoặc Số Zalo, kèm xác thực **Cloudflare Turnstile** (`TurnstileWidget.tsx`) và link Chính sách bảo mật `/privacy`.
  - Gọi Server Action `subscribeProjectWatchlist()` mới trong `web/src/features/leads/actions.ts` (dùng chung rate-limit / idempotency / Turnstile verify ở server).

### 3.2. Nâng cấp Admin (`/admin/leads` và `/admin`)
- Trên `/admin/leads`: thêm bộ lọc theo `intent` (`Tư vấn trực tiếp` / `Theo dõi dự án (Watchlist)` / `Kịch bản tài chính`) để team không nhầm lẫn gọi điện cho khách chỉ đăng ký nhận bản tin qua email.
- Trên `/admin` (Dashboard): thêm thống kê **Top dự án được theo dõi nhiều nhất (Watchlist demand)** lấy từ D1 — giúp ban biên tập biết thị trường đang quan tâm dự án nào nhất để ưu tiên viết phân tích hoặc cập nhật pháp lý.

---

## 4. File dự kiến tạo mới & chỉnh sửa

- `web/prisma/schema.prisma`
- `web/prisma/migrations/0004_lead_intent_watchlist.sql`
- `web/src/features/leads/schemas.ts`
- `web/src/features/leads/actions.ts`
- `web/src/features/leads/api.server.ts`
- `web/src/features/leads/components/ProjectWatchlistWidget.tsx` (tạo mới)
- `web/src/features/projects/components/ProjectDetailView.tsx`
- `web/src/server/leads/leads.service.ts`
- `web/src/server/dashboard/dashboard.service.ts`
- `web/src/app/(admin)/admin/leads/page.tsx`
- `web/src/app/(admin)/admin/page.tsx`
- `web/scripts/test-domain-services.ts`

---

## 5. Tiêu chí nghiệm thu (Verification Gate)

1. Server Action `subscribeProjectWatchlist` từ chối request thiếu Turnstile token hợp lệ (khi bật Turnstile) và từ chối nếu thiếu cả Email lẫn SĐT.
2. Lead tạo từ Watchlist được lưu vào `leads` với `intent = "WATCHLIST"`, giữ nguyên quyền `anonymize` và `audit_logs` che PII.
3. Trang `/admin/leads` lọc được riêng nhóm Watchlist và `/admin` hiển thị số lượng theo dõi theo dự án chính xác.
4. Pass `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm seo:release-check` và refresh `.codex/local-code-map/`.
