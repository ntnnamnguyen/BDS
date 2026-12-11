# Phase 05 — Lớp Quy hoạch Hạ tầng & Phân tích Hướng nắng/Tiếng ồn

**Ưu tiên:** P2 (Mở rộng)  
**Trạng thái:** Planned  
**Phụ thuộc:** Không (nâng cấp trực tiếp trên `LocationBlock.tsx` và liên kết thông tin với `FloorPlanTower`)

---

## 1. Mục tiêu & Bài toán thị trường

Tại Hà Nội, giá trị tăng trưởng và chất lượng sống của một dự án gắn chặt với **hạ tầng quy hoạch quanh dự án** (Vành đai 3.5, Vành đai 4, các cầu vượt sông Hồng, tuyến Metro) và **vi khí hậu thực tế của từng tòa** (mặt nào hứng nắng Tây gay gắt, mặt nào giáp đường trục ồn, hay khu vực có nguy cơ ngập úng cục bộ).

`LocationBlock.tsx` hiện tại mới hiển thị 1 bản đồ Mapbox với các điểm POI tĩnh, chưa phân tách được cái gì **đang hiện hữu** và cái gì **đang quy hoạch trên giấy**, cũng như chưa liên kết môi trường xung quanh với từng tòa trong `FloorPlanBlock`.

---

## 2. Thiết kế dữ liệu & Schema (`web/src/features/projects/schemas.ts`)

Mở rộng `locationBlockDataSchema` (hoàn toàn optional để tương thích 100% với block `LOCATION` / `LOCATION_MAP` hiện có):

- Trên mỗi POI item trong `poiGroups`:
  - `kind?: "EXISTING" | "PLANNED_INFRASTRUCTURE" | "RISK_FACTOR"`
  - `expectedYear?: string` (VD: `"2027"`, `"2028–2030"` — bắt buộc hiển thị rõ nếu là `PLANNED_INFRASTRUCTURE` để không gây hiểu lầm hạ tầng đã xong)
  - `impactDirection?: "POSITIVE" | "CAUTION"` (ví dụ: Metro = `POSITIVE`, trục đường xe tải / công trường lân cận = `CAUTION`)
- Thêm trường `microclimateNotes?: Array<{ towerCode?: string; title: string; detail: string; severity: "INFO" | "CAUTION" }>` trên `locationBlockDataSchema`:
  - Ghi nhận thực tế: hướng nắng Tây (từ 13h–17h mùa hè), khoảng lùi tới mặt đường lớn (độ ồn), hoặc lưu ý mật độ giao thông giờ cao điểm tại cổng dự án.

---

## 3. Giao diện Public & Admin

### 3.1. Nâng cấp `LocationBlock.tsx` (Mapbox GL)
- Thêm thanh **Bộ lọc lớp thông tin (Layer Filter)** phía trên danh sách POI và bản đồ:
  - `Tất cả`
  - `Tiện ích hiện hữu` (trường học, bệnh viện, công viên, siêu thị đã hoạt động)
  - `Hạ tầng quy hoạch` (hiển thị kèm nhãn năm dự kiến & ghi chú tiến độ thực tế)
  - `Lưu ý môi trường / Tiếng ồn` (điểm cần lưu ý về giao thông hoặc công trình lân cận)
- Phân biệt màu marker trên Mapbox rõ ràng, nhất quán bảng màu Quiet Luxury (Đồng cổ cho tiện ích nổi bật, Xanh/Đen than cho hạ tầng quy hoạch nét đứt hoặc badge năm, Hổ phách cho điểm lưu ý).
- Thêm khối **"Thực tế vi khí hậu & Giao thông quanh các tòa"** hiển thị `microclimateNotes` (nếu có) — giúp khách chọn được trục căn/tòa mát và yên tĩnh hơn khi kết hợp xem `FloorPlanBlock`.

### 3.2. Trình quản trị Admin (`BlockEditorDialog.tsx`)
- Trong `LocationFields`, bổ sung select `Phân loại (Hiện hữu / Quy hoạch tương lai / Điểm lưu ý)` và ô `Mốc năm dự kiến` cho từng POI.
- Thêm danh sách chỉnh sửa `microclimateNotes` (gắn được `towerCode` khớp với `shortCode` của tòa bên `FLOOR_PLAN`).

---

## 4. File dự kiến tạo mới & chỉnh sửa

- `web/src/features/projects/schemas.ts`
- `web/src/features/projects/blocks/LocationBlock.tsx`
- `web/src/app/(admin)/admin/projects/[id]/edit/_components/BlockEditorDialog.tsx`
- `web/src/lib/mocks/project-blocks.ts`
- `web/scripts/test-domain-services.ts`

---

## 5. Tiêu chí nghiệm thu (Verification Gate)

1. Các dự án cũ chỉ có dữ liệu `LOCATION` không chứa `kind` / `microclimateNotes` vẫn render bình thường (mặc định coi POI là `EXISTING`).
2. Các POI đánh dấu `PLANNED_INFRASTRUCTURE` luôn hiển thị nhãn phân biệt rõ **"Quy hoạch dự kiến"** kèm mốc thời gian để đảm bảo minh bạch thông tin (không gây hiểu nhầm thành tiện ích đã bàn giao).
3. Bộ lọc layer trên `LocationBlock.tsx` đồng bộ cả danh sách bên cạnh lẫn marker trên bản đồ Mapbox.
4. Pass `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, `pnpm seo:release-check` và refresh `.codex/local-code-map/`.
