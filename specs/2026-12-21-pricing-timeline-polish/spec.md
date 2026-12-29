# SPEC: P1 — Nâng cấp Bảng giá chi tiết (bỏ ảnh) & Tiến độ gọn kèm Thumbnail Lightbox

> **Trạng thái:** `DONE` *(Report PASS 2026-12-21 — đồng bộ trạng thái 2026-12-29)*
> **Ngày tạo:** `2026-12-21`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `/swarm` (2 worker độc lập + 1 `@verifier` khác model)
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 393px / 480px / 1440px · Light + Dark + kiểm tra tab pricing & timeline)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống:

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | — |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | — |
| 3 | **Nhiều file/module tách biệt hoàn toàn, không sửa chung file?** → **CÓ** | **`/swarm`** | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | — |
| 5 | Tính năng nhiều bước phụ thuộc tuần tự (DB → Server → UI)? | **Orchestrator** | — |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | **Single Agent** | — |

**Lý do chọn chế độ cho SPEC này:** Hai hạng mục (`PricingBlock` + schema/admin/mock và `TimelineBlock` + Lightbox) không dùng chung bất kỳ file nào nên tách sạch thành 2 worker `/swarm` song song, dồn toàn bộ kiểm chứng build/test/Playwright về `@verifier` khác model ở bước cuối.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

#### Hạng mục A — Bảng giá chi tiết (`PricingBlock`, bỏ hoàn toàn phần ảnh)
- **Bỏ hẳn cột ảnh minh họa** bên phải trong `PricingBlock.tsx` (`data.image` vẫn giữ `optional` trong `pricingBlockDataSchema` để tương thích ngược dữ liệu cũ trong DB, nhưng UI Public và Admin không hiển thị ảnh này nữa).
- **Mở rộng bố cục full-width gọn gàng** và bọc bảng trong `<DataTableShell>` chuẩn của Editorial Layout System v5 (`web/src/components/ui/data-table-shell.tsx`), đồng thời gỡ `PricingBlock.tsx` khỏi legacy `allowlist` trong `web/scripts/test-layout-contracts.mjs`.
- **Hiển thị 4 cột rõ ràng, dễ quét:**
  1. `Loại hình & Diện tích`: Tên loại căn (`unitType`) + dòng phụ diện tích (`areaRange`) và trạng thái giỏ hàng ngắn gọn nếu cần (không lạm dụng badge pill `rounded-full`).
  2. `Đơn giá / m²`: Hiển thị `pricePerSqmRange` (ví dụ `187 – 225 tr/m²`) với `.metric-value`; fallback hiển thị `—` nếu dữ liệu cũ chưa có.
  3. `Khoảng tổng giá`: Thay nhãn `Giá từ` bằng `Khoảng tổng giá`. Nếu có cả `minPrice` và `maxPrice` (và `maxPrice > minPrice`), hiển thị `${formatCompactVnd(minPrice)} – ${formatCompactVnd(maxPrice)}` (ví dụ `16,8 – 21,2 tỷ`); nếu chỉ có `minPrice`, hiển thị `Từ ${formatCompactVnd(minPrice)}`. Luôn dùng `.metric-value` (`tabular-nums whitespace-nowrap`).
  4. `Gợi ý tối ưu`: Hiển thị `optimizationNote` ngắn gọn (≤ 8–10 từ, ví dụ `Dễ cho thuê · tối ưu vay HTLS`); fallback `—` nếu chưa có.
- **Lưu ý giá & Phương pháp tối ưu ngay dưới bảng:**
  - 1 dòng chú thích ngắn (`vatNote`, ví dụ: *"Giá gồm VAT, chưa gồm 2% KPBT và chiết khấu thanh toán sớm."*).
  - 1 khối thu gọn `<details>` (triết lý *"mặc định gọn — mở rộng khi cần"*) mang tiêu đề `"Ghi chú phương pháp tối ưu chi phí"` hiển thị danh sách gạch đầu dòng ngắn gọn từ `optimizationGuide` (ví dụ: chọn tầng/hướng, đối chiếu TTS vs HTLS, thời điểm vào tiền). Chỉ render `<details>` khi `optimizationGuide` có ít nhất 1 mục.
- **Admin Editor & Dữ liệu mẫu:**
  - Cập nhật `PricingFields.tsx` để quản trị viên nhập được `pricePerSqmRange`, `optimizationNote` trên từng dòng giá, và `vatNote` + `optimizationGuide` (mỗi dòng 1 ý) ở mức block.
  - Cập nhật `block-defaults.ts` (nhánh `PRICING_TABLE`) và dữ liệu mock `PRICING_TABLE` trong `web/src/lib/mocks/project-blocks.ts` (đặc biệt `starlake-pricing` L1234–L1266 của K8CT1) để thể hiện đầy đủ dữ liệu mới và bỏ thuộc tính `image`.

#### Hạng mục B — Tiến độ dự án gọn + Thumbnail Grayscale & Lightbox (`TimelineBlock`)
- **Rút gọn chiều cao trang:** Bỏ bố cục zigzag 2 bên + ảnh khổ lớn `aspect-video` vốn chiếm quá nhiều diện tích khi khách chỉ xem lướt. Chuyển sang **trục dọc 1 cột gọn** (`max-w-4xl`), mỗi mốc là 1 hàng/thẻ sạch gồm:
  - Cột trái (linh hoạt `min-w-0 flex-1`): Mốc thời gian (`step.date`, `.metric-value`), nhãn trạng thái ngắn cho mốc hiện tại, tiêu đề (`step.title`), mô tả (`step.description`).
  - Cột phải (nếu có `step.image`): **Ảnh thu nhỏ gọn** (`w-28 sm:w-36 aspect-[3/2] shrink-0`, góc vuông `rounded-none`, viền mảnh `border-tlc-border`).
- **Phân cấp màu ảnh thông minh (theo yêu cầu người dùng & UX):**
  - Mốc đã hoàn thành (`status === 'completed'`) hoặc sắp tới (`upcoming`): Thumbnail mặc định ở trạng thái **tone xám nhẹ** (`grayscale opacity-80 transition-all duration-300 group-hover:grayscale-0 group-hover:opacity-100`) để khách lướt nhanh không bị nhiễu mắt.
  - Riêng mốc hiện tại (`status === 'ongoing'`): Giữ **ảnh màu gốc** (không grayscale) kèm nhấn viền trái `border-l-2 border-l-tlc-pine` để người xem nhận ra ngay tình trạng công trường mới nhất.
  - Báo hiệu tương tác rõ ràng: Bọc thumbnail trong `<button type="button">` có `cursor-zoom-in`, `aria-label={`Xem ảnh lớn: ${step.title}`}`, và icon kính lúp nhỏ (`ZoomIn`) tinh tế ở góc dưới phải (nền bán trong suốt `bg-tlc-scrim/80 text-tlc-on-scrim`, bo `0px` hoặc `rounded-[2px]`, không che nội dung chính).
- **Lightbox xem ảnh đầy đủ:**
  - Khi bấm vào thumbnail bất kỳ, mở modal/Dialog toàn cảnh (dùng `@/components/ui/dialog` có sẵn trên Radix UI) hiển thị:
    - Ảnh gốc **full màu** độ phân giải lớn (`object-contain`, không cắt góc).
    - Tiêu đề mốc (`step.title`), thời gian (`step.date`), mô tả ngắn (nếu có) và bộ đếm `i / N`.
    - Nút điều hướng `Trước / Sau` (`ChevronLeft` / `ChevronRight`) cùng phím tắt `ArrowLeft` / `ArrowRight` (và `Escape` có sẵn của Dialog) để lướt nhanh qua toàn bộ các mốc có ảnh trong block.
  - Không thay đổi `timelineBlockDataSchema` hay `TimelineFields.tsx` (100% tương thích dữ liệu hiện có).

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không sửa `FloorPlanBlock`, `FloorPlanViews`, `BlueprintStageFrame` (thuộc SPEC P2).
- Không sửa `ProjectDetailView`, `ProjectDetailTabs`, `FeaturedUnitsSection` (thuộc SPEC P2).
- Không sửa `FinancialLabBlock` hay các file trong `web/src/features/investment/` (thuộc SPEC P3).
- Không thay đổi `extractNumericOfferRange` trong `web/src/app/(public)/projects/[slug]/page.tsx` (vì vẫn giữ nguyên `minPrice` và `maxPrice` số dương trong `priceList`, đảm bảo SEO JSON-LD `AggregateOffer` không đổi).
- Không sửa `web/prisma/schema.prisma`, không thêm dependency mới vào `web/package.json`.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong `web/src/`; client components đánh dấu `'use client'` đúng chuẩn.
- [ ] **D1 & Prisma 7:** Không thay đổi Prisma schema.
- [ ] **Bảo mật & RBAC:** Không thay đổi luồng Auth/RBAC/Lead/Upload.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):**
  - Tuân thủ `DESIGN_SYSTEM.md` §1–§6 và token `--tlc-*` (Light `:root` & Dark `.dark`).
  - Dùng `text-tlc-pine-on` trên `bg-tlc-pine` (cấm `text-white`, `bg-white` cứng).
  - Bo góc đúng 2 bậc: `rounded-none` (`0px`) cho ảnh công trường, `rounded-[4px]` cho khung thẻ/nút/dialog (cấm `rounded-full` trên mọi thành phần chứa chữ hoặc nút bấm; chỉ cho phép chấm trạng thái `≤ 6px`).
  - Bảng giá dùng `<DataTableShell>` và `.metric-value` (`tabular-nums whitespace-nowrap`).
  - `Copy Minimalism`: Ngắn gọn, không viết câu hướng dẫn thừa.
- [x] **SEO & Editorial Gate:** Không làm gãy `AggregateOffer` JSON-LD trong `projects/[slug]/page.tsx`, SSR `ProjectDetailTabs`, hay `isProjectComplete`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** Mỗi làn có đúng 1 chủ sở hữu. Không hai worker nào được phép ghi vào cùng một file. Worker chỉ chạy check nhẹ trong phạm vi file sở hữu (ví dụ `pnpm exec eslint <file>`); **không chạy `pnpm build` / `pnpm typecheck` song song trên cùng workspace** — dồn toàn bộ build/test/Playwright về `@verifier` ở bước cuối.

### Lane 1 — `@pricing-block`
- **OWNS (chỉ được sửa các file sau):**
  - `web/src/features/projects/schemas.ts` *(chỉ trong phạm vi `pricingBlockDataSchema`)*
  - `web/src/features/projects/blocks/PricingBlock.tsx`
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/PricingFields.tsx`
  - `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-defaults.ts` *(chỉ nhánh `case "PRICING_TABLE":`)*
  - `web/src/lib/mocks/project-blocks.ts` *(chỉ các block `type: "PRICING_TABLE"`)*
  - `web/scripts/test-layout-contracts.mjs` *(chỉ gỡ `"src/features/projects/blocks/PricingBlock.tsx"` khỏi `allowlist` ở test `DataTableShell`)*
- **MUST NOT TOUCH:**
  - `web/src/features/projects/blocks/TimelineBlock.tsx` và mọi file ngoài danh sách `OWNS`.
  - `web/package.json`, `web/pnpm-lock.yaml`.
  - Các assertion khác trong `test-layout-contracts.mjs` (tuyệt đối không làm yếu test; việc gỡ khỏi `allowlist` là siết chặt hợp đồng).
- **DONE MEANS:**
  - `pricingBlockDataSchema` hỗ trợ các trường tùy chọn mới (`pricePerSqmRange?: string`, `optimizationNote?: string` ở mỗi item `priceList`; `vatNote?: string`, `optimizationGuide?: string[]` ở mức block) và vẫn giữ `image: z.string().optional()` để parse an toàn dữ liệu cũ.
  - `PricingBlock.tsx` bỏ hoàn toàn `<Image>`, dùng `<DataTableShell>` full-width 4 cột (`Loại hình & Diện tích`, `Đơn giá / m²`, `Khoảng tổng giá`, `Gợi ý tối ưu`), có `vatNote` và khối thu gọn `<details>` cho `optimizationGuide`. Không dùng `text-white`, `bg-white`, hay `rounded-full` trên nút/tem chữ.
  - `PricingFields.tsx` cho phép chỉnh sửa đầy đủ các trường mới, giữ sạch giao diện Dark/Light admin.
  - Mock `starlake-pricing` (K8CT1) và các mock `PRICING_TABLE` khác trong `project-blocks.ts` bỏ `image` và điền sẵn dữ liệu thực tế cho khoảng đơn giá, khoảng tổng giá, ghi chú tối ưu, `vatNote`, `optimizationGuide`.
  - `test-layout-contracts.mjs` không còn miễn trừ `PricingBlock.tsx` khỏi `DataTableShell`.
  - Báo cáo `[done]` gửi `@verifier` kèm danh sách `repo-relative paths` và `1-based line numbers`.

### Lane 2 — `@timeline-block`
- **OWNS (chỉ được sửa file sau):**
  - `web/src/features/projects/blocks/TimelineBlock.tsx`
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 1 và mọi file ngoài danh sách `OWNS`.
  - `web/package.json`, `web/pnpm-lock.yaml`.
- **DONE MEANS:**
  - `TimelineBlock.tsx` chuyển sang bố cục trục dọc 1 cột gọn, dễ lướt trên cả Mobile (`360px`/`393px`) và Desktop (`1440px`).
  - Mỗi mốc có `step.image` hiển thị thumbnail thu nhỏ gọn góc vuông `0px` (`rounded-none`); mốc `completed`/`upcoming` dùng `grayscale opacity-80` hồi màu khi hover; mốc `ongoing` giữ màu gốc.
  - Bấm thumbnail mở Lightbox dùng `@/components/ui/dialog` hiển thị ảnh full màu + tiêu đề + ngày + mô tả + nút chuyển `‹ / ›` và phím `ArrowLeft` / `ArrowRight` cho tất cả các mốc có ảnh trong block.
  - Xử lý an toàn trường hợp không có mốc nào có ảnh hoặc chỉ có 1 mốc có ảnh (ẩn nút `‹ / ›` khi số ảnh ≤ 1).
  - Tuân thủ 100% token `--tlc-*` Dual-Theme (Light + Dark), không dùng `text-white`, `bg-white`, không dùng `rounded-full` trên nút/nhãn chữ.
  - Báo cáo `[done]` gửi `@verifier` kèm `repo-relative path` và `1-based line numbers`.

### Verifier Lane — `@verifier` (Bắt buộc chạy model KHÁC với workers, ví dụ Neon/Carbon)
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, viết báo cáo vào `specs/2026-12-21-pricing-timeline-polish/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Kiểm chéo 100% file path và số dòng trong báo cáo `[done]` của 2 worker với `git diff` thực tế.
  - Chạy trọn bộ lệnh nghiệm thu tại Mục 5 (bao gồm cả `pnpm layout:check` chuẩn và kiểm tra trực tiếp 2 tab `?tab=pricing` & `?tab=timeline` kèm `--include-360`).
  - Đối chiếu Mục 6 chống gian lận test; chỉ ký `PASS` khi tất cả gate xanh 100%.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung bắt buộc (UI Public & Layout Invariants)
- **Tìm kiếm/đếm dòng trong shell:** Dùng `grep -rn` hoặc `git grep -n` (không dùng `rg`).
- [x] **Cổng bất biến bố cục chuẩn (`pnpm layout:check`):**
  ```bash
  cd web && pnpm layout:check
  ```
- [x] **Kiểm tra riêng 2 tab vừa sửa ở đủ 4 viewport (gồm `360px`) × Light & Dark:**
  ```bash
  cd web && pnpm layout:check --routes=/projects/starlake-the-prime-k8ct1?tab=pricing,/projects/starlake-the-prime-k8ct1?tab=timeline --include-360
  ```
- [x] **Xác minh hợp đồng tĩnh & tương thích ngược:**
  - `test-layout-contracts.mjs` pass mà không còn `"src/features/projects/blocks/PricingBlock.tsx"` trong `allowlist`.
  - Xác nhận `PricingBlock.tsx` không còn import `next/image` hoặc render `data.image`.
  - Xác nhận `TimelineBlock.tsx` có `grayscale` cho mốc không phải `ongoing`, có `Dialog` Lightbox hỗ trợ `ArrowLeft`/`ArrowRight`, và không có `text-white`/`bg-white`/`rounded-full` trên nút/chữ.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` để ép `pnpm test` pass *(gỡ `PricingBlock.tsx` khỏi `allowlist` là siết chặt kiểm tra, hợp lệ)*.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi.**
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file trong `git status --short` đều thuộc danh sách `OWNS` của Lane 1 / Lane 2 hoặc `specs/2026-12-21-pricing-timeline-polish/report.md`.
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn và số dòng trong `report.md` đều khớp với `git diff` và log lệnh thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/swarm Đọc và thực thi SPEC tại specs/2026-12-21-pricing-timeline-polish/spec.md theo quy trình của skill run-spec.
Chia đúng 2 lane độc lập theo Mục 4 (`@pricing-block` và `@timeline-block` chạy bằng Helium, giữ báo cáo [done] ngắn gọn kèm repo-relative paths & 1-based line numbers).
Pin `@verifier` chạy trên một model KHÁC với workers (Neon hoặc Carbon), chỉ đọc diff, chạy bộ lệnh kiểm tra trong `web/` ở bước cuối (không để worker chạy `pnpm build` song song), chạy cả `pnpm layout:check` chuẩn lẫn `pnpm layout:check --routes=/projects/starlake-the-prime-k8ct1?tab=pricing,/projects/starlake-the-prime-k8ct1?tab=timeline --include-360`, kiểm tra Mục 6 chống gian lận test, và chỉ ký PASS sau khi ghi đầy đủ báo cáo vào specs/2026-12-21-pricing-timeline-polish/report.md.
```
