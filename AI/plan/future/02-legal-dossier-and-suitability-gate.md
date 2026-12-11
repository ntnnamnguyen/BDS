# Phase 02 — Hồ sơ Pháp lý 6 cột mốc & Tiêu chí "Không phù hợp với ai"

**Ưu tiên:** P0 (Làm ngay)  
**Trạng thái:** Complete  
**Phụ thuộc:** Không

---

## 1. Mục tiêu & Bài toán thị trường

Trong `ProjectDetailView.tsx` hiện tại, thông tin pháp lý mới chỉ là 1 dòng text (`legalStatus`) kèm 1 liên kết (`legalSourceUrl`), chưa thể hiện được dự án đang ở bước nào trong quy trình pháp lý thực tế theo Luật Đất đai và Luật Kinh doanh Bất động sản. Bên cạnh đó, mục đánh giá cố vấn mới có `pros` và `cons`, chưa có cam kết loại trừ rõ ràng để người mua thấy sự khách quan.

Phase 02 nâng cấp trang chi tiết dự án thành **Hồ sơ Thẩm định Pháp lý & Rủi ro có bằng chứng**:
1. Chuẩn hóa **6 cột mốc pháp lý** bắt buộc cho mỗi dự án bất động sản, kèm trạng thái từng mốc, ngày kiểm tra và tài liệu minh chứng lưu trên Cloudflare R2.
2. Bổ sung trường **"Đối tượng KHÔNG phù hợp với dự án này"** (`notSuitableFor` / `unsuitableFor`) hiển thị song hành cùng nhận định cố vấn.
3. Tích hợp vào `completeness.ts` để đảm bảo chất lượng xuất bản công khai.

---

## 2. Cấu trúc dữ liệu & Migration D1

### 2.1. Bổ sung vào `web/prisma/schema.prisma` (hoặc cấu trúc JSON `analysis` / cột mới trên `projects`)
Khuyến nghị lưu có cấu trúc rõ ràng trong `Project`:
- Thêm cột `legalDossier Json? @map("legal_dossier")` (hoặc mở rộng `analysis Json?`) và migration SQL `web/prisma/migrations/0003_legal_dossier_and_suitability.sql` cho D1.
- Cấu trúc Zod `legalDossierSchema` trong `web/src/features/projects/schemas.ts`:
  - Mảng `milestones` gồm 6 bước chuẩn hóa (có `key` cố định + `label`):
    1. `INVESTMENT_POLICY`: Chấp thuận chủ trương đầu tư
    2. `MASTER_PLAN_1_500`: Phê duyệt quy hoạch chi tiết 1/500
    3. `LAND_ALLOCATION_TAX`: Giao đất / Chuyển mục đích & Hoàn thành nghĩa vụ tài chính
    4. `CONSTRUCTION_PERMIT`: Giấy phép xây dựng
    5. `FUTURE_HOME_ELIGIBILITY`: Văn bản đủ điều kiện bán nhà ở hình thành trong tương lai / Bảo lãnh ngân hàng
    6. `HANDOVER_AND_TITLE`: Nghiệm thu đưa vào sử dụng & Tiến độ cấp Sổ hồng
  - Mỗi milestone gồm:
    - `status`: `"VERIFIED" | "PENDING" | "UNAVAILABLE" | "NOT_APPLICABLE"`
    - `documentNumber?: string` (Số hiệu văn bản nếu công khai, VD: `QĐ 1234/QĐ-UBND`)
    - `issuedAt?: string`
    - `sourceUrl?: string` (URL nguồn chính thống hoặc đường dẫn PDF `/api/media/...` đã che thông tin nhạy cảm trên R2)
    - `note?: string`
- Mở rộng `projectAnalysisSchema` trong `web/src/features/projects/schemas.ts`:
  - Thêm `notSuitableFor: z.array(z.string()).default([])` (VD: *"Nhà đầu tư kỳ vọng lướt sóng ngắn hạn dưới 6 tháng"*, *"Khách hàng phụ thuộc 100% đòn bẩy ngân hàng khi thu nhập hàng tháng không ổn định"*).

---

## 3. Giao diện Public & Admin

### 3.1. Trang chi tiết dự án (`web/src/features/projects/components/ProjectDetailView.tsx`)
- Tách một section rõ ràng **"Hồ sơ Pháp lý theo 6 cột mốc kiểm chứng"**:
  - Hiển thị thanh tóm tắt tiến độ (VD: *4/6 cột mốc đã xác minh văn bản · Kiểm tra lần cuối ngày DD/MM/YYYY*).
  - Bảng / danh sách 6 mốc với huy hiệu trạng thái rõ ràng (`Đã xác minh`, `Đang hoàn thiện`, `Chưa công bố`), số hiệu văn bản và nút xem tài liệu PDF/ảnh nguồn (nếu có).
  - Giữ tương thích ngược: Nếu dự án cũ chưa nhập `legalDossier`, hiển thị fallback gọn sang `legalStatus` + `legalSourceUrl` kèm nhãn *“Đang chuẩn hóa hồ sơ 6 mốc”*.
- Tại khối **"Đánh giá của cố vấn"**:
  - Bổ sung khung nổi bật có viền trầm: **"Dự án này KHÔNG phù hợp nếu anh/chị..."** liệt kê các điểm trong `analysis.notSuitableFor`.

### 3.2. Trình quản trị Admin (`web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectQualityEditor.tsx`)
- Tạo khu vực biên tập **Hồ sơ Pháp lý 6 mốc** trong `ProjectQualityEditor.tsx`: chọn trạng thái từng mốc, nhập số văn bản, ngày ban hành và chọn tài liệu PDF/ảnh từ `MediaPickerInput` (R2 bucket).
- Thêm ô nhập **Danh sách đối tượng không phù hợp (`notSuitableFor`)** ngay dưới mục Ưu/Nhược điểm.
- Cập nhật `media-usage.ts` (đã duyệt đệ quy object/array nên tự động nhận diện link R2 trong `legalDossier`, cần viết test kiểm chứng riêng cho trường hợp này).

### 3.3. Chính sách chất lượng (`completeness.ts` & `publication-policy.ts`)
- Bổ sung kiểm tra: Khi dự án có `legalDossier`, mọi mốc đánh dấu `VERIFIED` bắt buộc phải có `sourceUrl` hoặc `documentNumber` hợp lệ để ngăn đánh dấu xanh hình thức mà không có bằng chứng.

---

## 4. File dự kiến tạo mới & chỉnh sửa

- `web/prisma/schema.prisma`
- `web/prisma/migrations/0003_legal_dossier_and_suitability.sql`
- `web/src/features/projects/schemas.ts`
- `web/src/features/projects/legal-dossier.ts` (helper chuẩn hóa 6 cột mốc & tính điểm hoàn thiện pháp lý)
- `web/src/features/projects/completeness.ts`
- `web/src/features/projects/components/ProjectDetailView.tsx`
- `web/src/app/(admin)/admin/projects/[id]/edit/_components/ProjectQualityEditor.tsx`
- `web/src/server/projects/projects.service.ts`
- `web/src/lib/mocks/projects.ts`
- `web/scripts/test-domain-services.ts`

---

## 5. Tiêu chí nghiệm thu (Verification Gate)

1. Migration SQL chạy sạch trên local D1 (`pnpm d1:init:local`) mà không làm lỗi các bản ghi dự án cũ.
2. Unit test kiểm chứng rule: mốc `VERIFIED` thiếu bằng chứng (`documentNumber` và `sourceUrl`) bị từ chối ở completeness/validation; `findMediaReferencesInContent` phát hiện đúng PDF/ảnh R2 gắn trong `legalDossier` (`MEDIA_IN_USE`).
3. Trên trang public, dự án mẫu hiển thị đầy đủ 6 mốc pháp lý và mục "Không phù hợp với ai".
4. Pass `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm seo:release-check` và refresh `.codex/local-code-map/`.
