# SPEC: Clean Code Đợt 3 — Tách nhỏ Public UI & Export Renderers theo SRP

> **Trạng thái:** `READY` *(Khuyến nghị chạy SAU khi commit xong Clean Code Đợt 2 để tránh đụng `compare.ts` và `policy-engine.ts`)*
> **Ngày tạo:** `2026-12-25`
> **Người lập SPEC (Architect):** Antigravity (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `/swarm` *(4 worker Helium tách biệt hoàn toàn + 1 `@verifier` model khác: Neon/Carbon)*
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 60/60 mặc định + 24/24 compare dòng tiền · 393px / 480px / 1440px · Light + Dark)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống (chỉ dùng `/swarm` khi công việc tách được thành các làn độc lập — tránh chạy `/swarm` cho tác vụ tuần tự hoặc sửa chồng file):

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | **`/swarm`** | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (DB → Server → UI)? | Orchestrator | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | Single Agent | **Helium** |

**Lý do chọn chế độ cho SPEC này:** 4 cụm UI/Export độc lập (`compare` UI, PDF/PNG export, `LocationBlock`, `FinancialLab*`) có `OWNS` không giao nhau. Dùng `/swarm` 4 worker `Helium` + 1 `@verifier` khác model (Neon/Carbon) tuân đúng tỷ lệ tối ưu quota của repo.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Tách nhỏ 8 file Public UI & Export lớn nhất (từ `712L` đến `1.292L`) **giữ nguyên 100% giao diện, CSS, hành vi, và các chuỗi bất biến trong static contract tests**:

1. **Lane 1 (`@compare-ui-srp`) — `ComparisonTableGroups.tsx` (`1.115L`) & `ProjectComparisonMatrix.tsx` (`874L`, `depth=5`):**
   - Tách `ComparisonTableGroups.tsx` thành:
     - `web/src/features/projects/components/compare/ComparisonCashflowRows.tsx` *(NEW)*: 4 dòng dòng tiền + disclaimer `/q/[code]` (giữ Dòng 1 ngoài `showRow`, giữ `md:align-top`, dropdown `rounded-[4px]`).
     - `web/src/features/projects/components/compare/ComparisonPricingRows.tsx` *(NEW)*: các dòng định giá & CSBH.
     - `web/src/features/projects/components/compare/ComparisonSecondaryRows.tsx` *(NEW)*: nhóm Pháp lý, Mật độ & Ưu/Nhược/Không phù hợp/Hồ sơ chi tiết (giữ deep-link `?tab=financial-lab&unitId=...&flScheme=...`).
   - Tách `ProjectComparisonMatrix.tsx` thành:
     - `web/src/features/projects/components/compare/useComparisonMatrixState.ts` *(NEW)*: state `unitCategory`, `paymentMode`, `unitOverrides`, `schemeOverrides`, render-time prop sync và URL handlers.
     - `web/src/features/projects/components/compare/comparison-export-builders.ts` *(NEW)*: builder `activeBenchmark.highlights` (thay thế key `"policy"`, tối đa 3 thẻ), `interestData`, `scenarioSummary`, và payload PNG `CompareSummaryCardPayload`.
   - **Ràng buộc static-contract bắt buộc giữ nguyên ở file gốc:**
     - `ComparisonTableGroups.tsx`: giữ `overflow-x-clip`, `sticky top-[68px]`, `ResponsiveImage`, và **không** bọc `DataTableShell` (`test-admin-contracts.mjs:1162-1171`, `test-media-pipeline.ts:400`, `test-layout-contracts.mjs:117`).
     - `ProjectComparisonMatrix.tsx`: giữ `ExportShareBar`, `CtaPanel`, và **tuyệt đối không có chuỗi `zalo` (bất kể hoa/thường)** (`test-export-contracts.mjs:201`, `test-layout-contracts.mjs:180`).

2. **Lane 2 (`@export-renderers-srp`) — `ComparisonReportPdf.tsx` (`929L`) & `summary-card.ts` (`929L`):**
   - Tách `ComparisonReportPdf.tsx` thành:
     - `web/src/features/projects/components/comparison-pdf/ComparisonPdfCashflowRows.tsx` *(NEW)*
     - `web/src/features/projects/components/comparison-pdf/ComparisonPdfStyles.ts` *(NEW)*
   - Tách `summary-card.ts` thành:
     - `web/src/lib/share/summary-card-primitives.ts` *(NEW)* (canvas drawing helpers, `drawHeaderBanner`, `drawWarningAndFooter`, `TONE_STYLES`, gộp `drawRoundedRect` dùng options object nếu chạm tới).
     - `web/src/lib/share/draw-analysis-card.ts` *(NEW)*
     - `web/src/lib/share/draw-compare-card.ts` *(NEW)* (giữ nguyên guard `maxCautionLines = 1` cho bản 3 dự án có `cashflowLabel`).
     - `web/src/lib/share/draw-quote-card.ts` *(NEW)*
   - **Ràng buộc static-contract bắt buộc giữ nguyên ở file gốc:**
     - Cả `ComparisonReportPdf.tsx` và `summary-card.ts` giữ import `from "@/lib/export/brand-contract"` (`test-export-contracts.mjs:27,30`).
     - `ComparisonReportPdf.tsx` giữ `PdfDocumentShell`, `orientation="landscape"`, **không** có `/cdn-cgi/image`, **không** đặt `lineHeight` trên `<View>` (`test-export-contracts.mjs:106-123`, `test-media-pipeline.ts:451`).
     - `summary-card.ts` giữ `export { isInAppBrowser } from "@/lib/export/share-client";` để không vỡ `download-pdf.ts`.

3. **Lane 3 (`@location-block-srp`) — `LocationBlock.tsx` (`1.292L`):**
   - Tách logic Mapbox & UI con vào thư mục `web/src/features/projects/blocks/location/` (không đụng `LocationPoiPanel.tsx` nếu không cần):
     - `web/src/features/projects/blocks/location/useLocationMapbox.ts` *(NEW)*: khởi tạo map, markers, route/focus POI, cleanup.
     - `web/src/features/projects/blocks/location/LocationMapViewport.tsx` *(NEW)*: khung bản đồ & controls.
   - Giữ `LocationBlock.tsx` làm orchestrator ngắn gọn và giữ nguyên export `LocationBlock`.

4. **Lane 4 (`@financial-lab-srp`) — `FinancialLabBlock.tsx` (`712L`), `FinancialLabControlsPanel.tsx` (`838L`), `FinancialLabResultsPanel.tsx` (`736L`):**
   - Tách state & tab subpanels vào `web/src/features/projects/blocks/financial-lab/`:
     - `web/src/features/projects/blocks/financial-lab/useFinancialLabState.ts` *(NEW)*: URL sync (`unitId`, `flScheme`, `flTab`), unit selection, render-time prop sync.
     - `web/src/features/projects/blocks/financial-lab/FinancialLabPaymentTabControls.tsx` *(NEW)*
     - `web/src/features/projects/blocks/financial-lab/FinancialLabStressTabControls.tsx` *(NEW)*
   - **Ràng buộc static-contract bắt buộc giữ nguyên ở file gốc:**
     - `FinancialLabBlock.tsx`: giữ init từ URL params, share link builder & Zalo summary (`test-admin-contracts.mjs:810-817`).
     - `FinancialLabControlsPanel.tsx`: giữ slider 100% LTV, project-cap badge và dual-theme TLC tokens (`test-admin-contracts.mjs:796-806`).
     - `FinancialLabResultsPanel.tsx`: giữ `<ExportShareBar ... />` (không chứa chữ `zalo` trong block `<ExportShareBar>`) và `DataTableShell` (`test-admin-contracts.mjs:770-790,1106-1118,1144`, `test-export-contracts.mjs:196`, `test-layout-contracts.mjs:160`).

### 2.2. Ngoài phạm vi (Out-of-Scope)
- Không thay đổi bất kỳ token màu sắc, bo góc, typography, Copy Budget hay bố cục hiển thị nào.
- Không sửa `ComparisonHighlightsStrip.tsx`, `PdfDocumentShell.tsx`, `brand-contract.ts`, `share-client.ts`, hay bất kỳ file Admin/Server/Prisma nào.
- Không chạy `pnpm build` hay sửa file test trong `web/scripts/**`.
- Không thay đổi kiến trúc tổng thể, không migrate `shadcn/ui` sang Base UI, không thêm biến BFF cũ (`API_BASE_URL`, `BACKEND_ADMIN_API_KEY`).

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs`, `eval`, `new Function`, `next-mdx-remote`; không value-import `@/server/` trong Client Component.
- [ ] **D1 & Prisma 7:** Không thay đổi schema hay DB query.
- [ ] **Bảo mật & RBAC:** Không thay đổi auth/RBAC/Turnstile/media upload.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** Giữ nguyên `--tlc-*`, `text-tlc-pine-on` trên `bg-tlc-pine`, bo góc `0px`/`4px` (cấm `rounded-full` trên nút/tem chữ), `md:align-top`, `ScrollRail`, `DataTableShell`, `.metric-value`, `<h1>` 1 dòng.
- [x] **SEO & Editorial Gate:** Không làm gãy `ProjectDetailTabs` SSR (`hidden={!selected}`) hay `robots: { index: false }` ở `/projects/compare`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** 4 làn disjoint tuyệt đối. Worker chỉ chạy check nhẹ scoped vào file mình sở hữu (`pnpm exec eslint <owned-files>`); **không chạy `pnpm build` / `pnpm typecheck` song song trên cùng workspace**.

### Lane 1 — `@compare-ui-srp`
- **OWNS:**
  - `web/src/features/projects/components/compare/ComparisonTableGroups.tsx`
  - `web/src/features/projects/components/compare/ComparisonCashflowRows.tsx` *(NEW)*
  - `web/src/features/projects/components/compare/ComparisonPricingRows.tsx` *(NEW)*
  - `web/src/features/projects/components/compare/ComparisonSecondaryRows.tsx` *(NEW)*
  - `web/src/features/projects/components/ProjectComparisonMatrix.tsx`
  - `web/src/features/projects/components/compare/useComparisonMatrixState.ts` *(NEW)*
  - `web/src/features/projects/components/compare/comparison-export-builders.ts` *(NEW)*
- **MUST NOT TOUCH:** `ComparisonHighlightsStrip.tsx`, `ComparisonPaymentModeBar.tsx`, `ComparisonUnitFilterBar.tsx`, `ComparisonTablePrimitives.tsx`, mọi file ngoài `OWNS`.
- **DONE MEANS:** Tách gọn 2 file gốc xuống `< 400L` mỗi file, pass toàn bộ static contract liên quan, gửi `[done]` kèm `repo-relative` paths & `1-based` line counts.

### Lane 2 — `@export-renderers-srp`
- **OWNS:**
  - `web/src/features/projects/components/ComparisonReportPdf.tsx`
  - `web/src/features/projects/components/comparison-pdf/ComparisonPdfCashflowRows.tsx` *(NEW)*
  - `web/src/features/projects/components/comparison-pdf/ComparisonPdfStyles.ts` *(NEW)*
  - `web/src/lib/share/summary-card.ts`
  - `web/src/lib/share/summary-card-primitives.ts` *(NEW)*
  - `web/src/lib/share/draw-analysis-card.ts` *(NEW)*
  - `web/src/lib/share/draw-compare-card.ts` *(NEW)*
  - `web/src/lib/share/draw-quote-card.ts` *(NEW)*
- **MUST NOT TOUCH:** `ComparisonPdfButton.tsx`, `PdfDocumentShell.tsx`, `brand-contract.ts`, `share-client.ts`, mọi file ngoài `OWNS`.
- **DONE MEANS:** `ComparisonReportPdf.tsx` và `summary-card.ts` đều giữ nguyên contract import & export (`brand-contract`, `PdfDocumentShell`, `isInAppBrowser`), giảm xuống `< 400L` mỗi file, gửi `[done]` kèm `repo-relative` paths & `1-based` line counts.

### Lane 3 — `@location-block-srp`
- **OWNS:**
  - `web/src/features/projects/blocks/LocationBlock.tsx`
  - `web/src/features/projects/blocks/location/useLocationMapbox.ts` *(NEW)*
  - `web/src/features/projects/blocks/location/LocationMapViewport.tsx` *(NEW)*
- **MUST NOT TOUCH:** `LocationPoiPanel.tsx`, `location.ts`, mọi file ngoài `OWNS`.
- **DONE MEANS:** `LocationBlock.tsx` giữ nguyên export & hành vi Mapbox, tách gọn hook + viewport, gửi `[done]` kèm `repo-relative` paths & `1-based` line counts.

### Lane 4 — `@financial-lab-srp`
- **OWNS:**
  - `web/src/features/projects/blocks/FinancialLabBlock.tsx`
  - `web/src/features/projects/blocks/financial-lab/FinancialLabControlsPanel.tsx`
  - `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx`
  - `web/src/features/projects/blocks/financial-lab/useFinancialLabState.ts` *(NEW)*
  - `web/src/features/projects/blocks/financial-lab/FinancialLabPaymentTabControls.tsx` *(NEW)*
  - `web/src/features/projects/blocks/financial-lab/FinancialLabStressTabControls.tsx` *(NEW)*
- **MUST NOT TOUCH:** `FinancialLabPolicyScheduleCard.tsx`, `web/src/features/investment/**`, mọi file ngoài `OWNS`.
- **DONE MEANS:** Cả 3 file gốc giữ nguyên toàn bộ static contract trong `test-admin-contracts.mjs`, `test-export-contracts.mjs`, `test-layout-contracts.mjs`, gửi `[done]` kèm `repo-relative` paths & `1-based` line counts.

### Verifier Lane — `@verifier` *(Bắt buộc model KHÁC với worker: Neon hoặc Carbon)*
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng & `pnpm layout:check`, ghi báo cáo vào `specs/2026-12-25-clean-code-wave-3-public-ui-and-export-srp/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:** Xác nhận xanh 100% lệnh ở Mục 5 + đối chiếu Mục 6.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Chạy duy nhất một lần bởi `@verifier` trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check && pnpm layout:check
```

### Kiểm tra bổ sung bắt buộc
- **Tìm kiếm/đếm dòng trong shell:** Dùng `git grep -n` hoặc `grep -rn`, không mặc định gọi `rg`.
- [ ] **`pnpm layout:check` mặc định:** `60/60` tổ hợp (`10 routes × 3 viewports × 2 themes`) → `LAYOUT_INVARIANTS_OK`.
- [ ] **`verify-layout-invariants.mjs` cho 4 route `/projects/compare` dòng tiền** *(dùng `%2C` thay dấu phẩy trong `--routes=`)*: `24/24` tổ hợp → `LAYOUT_INVARIANTS_OK`.
- [ ] **Smoke check xuất PDF & PNG thật (Playwright):** Tải PDF 3 dự án `htls_loan` và PNG `1080×1350` 3 dự án `htls_loan`, xác nhận không lỗi runtime và không cắt chữ/tràn đáy card.
- [ ] **Không có `zalo` trong `ProjectComparisonMatrix.tsx`** (`test-export-contracts.mjs` pass `6/6`).

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không sửa bất kỳ file nào trong `web/scripts/**` (refactor thuần, mọi contract test cũ phải tự pass).
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)`.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable` mới, hoặc `as any`.
- [ ] **Không phá chuẩn Editorial v4:** Không thêm `rounded-full` trên nút/tem chữ, không thêm `text-white` cứng trên `bg-tlc-pine`.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file nằm trong `git status --short` (thuộc SPEC này) đều khớp `OWNS`.
- [ ] **Bằng chứng xác thực được:** Mọi đường dẫn, số dòng (`1-based`) và log lệnh trong `report.md` đều trích từ kết quả thật.

---

## 7. Prompt bàn giao sang Antigravity App

*(Khuyến nghị chạy sau khi đã commit sạch SPEC 1 + SPEC 2 + Clean Code Đợt 1 & Đợt 2)*

```text
/swarm Đọc và thực thi SPEC tại specs/2026-12-25-clean-code-wave-3-public-ui-and-export-srp/spec.md theo quy trình của skill run-spec.
Chia đúng 4 lane code theo Mục 4 (@compare-ui-srp, @export-renderers-srp, @location-block-srp, @financial-lab-srp) trên worker Helium, giữ báo cáo [done] ngắn gọn để tiết kiệm quota.
Pin @verifier chạy trên một model KHÁC với workers (Neon hoặc Carbon), chỉ đọc diff, chạy bộ lệnh kiểm tra + pnpm layout:check (60/60 + 24/24 compare dòng tiền) trong web/ ở bước cuối (không để nhiều worker chạy pnpm build song song), kiểm tra chống gian lận theo Mục 6, và chỉ ký PASS sau khi ghi đầy đủ báo cáo vào specs/2026-12-25-clean-code-wave-3-public-ui-and-export-srp/report.md.
```
