# EXECUTION REPORT: Mở rộng So sánh Dòng tiền theo Căn hộ & Phương án Thanh toán (`/projects/compare`)

> **SPEC nguồn:** `specs/2026-12-25-compare-cashflow-payment-scenarios/spec.md`
> **Ngày hoàn tất:** `2026-12-25 19:05`
> **Chế độ đã chạy:** `Orchestrator` (Neon planner + Helium executor)
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Gemini Neon High plan + execution model)`
> - Verifier (`@verifier`): `N/A — tự kiểm định trong phiên đơn luồng theo Mục 1; chờ Gemini Web (Neon) review cuối trên git diff`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Mọi đường dẫn dùng dạng tương đối từ gốc repo `BDS`, kèm số dòng tính từ 1 xác thực bằng `git diff -U0` và đếm dòng PowerShell)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/projects/compare-cashflow.ts` *(NEW)* | `@orchestrator` | `L1-L794` (794 dòng) | Module thuần tái sử dụng 100% engine từ SPEC 1: `ComparePaymentMode`, `ProjectComparisonCashflowResult` (giữ `presentValueCost` ẩn ở GĐ1), normalizers (`normalizeComparePaymentMode`, `normalizeCompareUnitOverrides`, `normalizeCompareSchemeOverrides`, `sanitizeCompareOverridesForSlugs`), `selectSchemeForMode` (tie-breaker tường minh), `evaluateComparisonItemCashflow` (ưu tiên `ACTIVE_POLICY` → `FINANCIAL_LAB` → `NONE`, `opex = 10%`, không fallback `defaultMonthlyRent` khi căn không có giá thuê), `computeCashflowWinners` (strict winner, `bestEquitySlug = null` ở `early_payment`, `bestMonthlyPaymentSlug = null` ngoài `htls_loan`), `buildCompareSummaryCashflowLine` | `Có` |
| `web/src/features/projects/components/compare/ComparisonPaymentModeBar.tsx` *(NEW)* | `@orchestrator` | `L1-L56` (56 dòng) | Thanh chọn phương án thanh toán độc lập ngay dưới `ComparisonUnitFilterBar`, dùng `<ScrollRail>`, nút `rounded-[4px]`, active `bg-tlc-pine text-tlc-pine-on`, bấm lại nút đang chọn để tắt về `"none"` (Quyết định 1A) | `Có` |
| `web/src/features/projects/compare.ts` | `@orchestrator` | `L2-L9`, `L17`, `L66`, `L129`, `L501-L548`, `L563-L579`, `L585-L600`, `L623-L628`, `L711-L743`, `L909-L916`, `L938-L950`, `L972`, `L1010` | Thêm `selectableUnits` (sắp xếp `isFeatured` trước, giá tăng dần; `buildSelectableUnitLabel` tránh lặp `(86 m²)` khi `title` đã chứa diện tích) và `cashflowPolicySource` serializable (`structuredClone`); mở rộng `buildCompareProjectsHref` giữ tương thích ngược, tự dọn override stale slug và ẩn `pay`/`units`/`schemes` khi `unit="all"` hoặc `pay="none"` | `Có` |
| `web/src/app/(public)/projects/compare/page.tsx` | `@orchestrator` | `L14-L19`, `L39-L41`, `L53-L57`, `L72-L105`, `L141-L145`, `L182-L184` | `await searchParams` nhận `pay`, `units`, `schemes`; chỉ gắn `payLabel` vào metadata/OG khi `hasComparisonPair && unitCategory !== "all" && payMode !== "none"`; giữ `robots: { index: false, follow: true, nocache: true }`; truyền initial props xuống `ProjectComparisonMatrix` | `Có` |
| `web/src/features/projects/components/compare/ComparisonTableGroups.tsx` | `@orchestrator` | `L12-L20`, `L43-L50`, `L62-L74`, `L242-L562`, `L1064-L1088` | Thêm 3–4 dòng dòng tiền + 1 dòng miễn trừ `/q/[code]` trong nhóm `1. Định giá & Chính sách bán hàng` (Dòng 1 `Căn & gói đang mô phỏng` luôn hiển thị ngoài `showRow`, dropdown đổi mã căn / gói CSBH khi `>= 2`; Tầng 1 số liệu `.metric-value font-mono`, Tầng 2 badge/ghi chú nằm dưới; `md:align-top`); sửa deep-link thành `?tab=financial-lab&unitId=...&flScheme=...` với nhãn `Mở lịch đóng tiền chi tiết →`; giữ `overflow-x-clip` & `sticky top-[68px]` | `Có` |
| `web/src/features/projects/components/ProjectComparisonMatrix.tsx` | `@orchestrator` | `L30-L42`, `L49`, `L69-L71`, `L95-L97`, `L119-L151`, `L205-L377`, `L463-L553`, `L633-L639`, `L757-L830` | Quản lý state `paymentMode`/`unitOverrides`/`schemeOverrides` đồng bộ render-time chuẩn React 19; cập nhật `activeBenchmark.highlights` (thay thế key `"policy"`, tối đa 3 thẻ, không chạm `ComparisonHighlightsStrip.tsx`); đồng bộ URL, `shareConfig`, PNG `cashflowLabel`, `ComparisonPdfButton`, `PrivateContactFormClient` (`interestData` + `scenarioSummary`); `0` chuỗi `zalo` trong toàn file | `Có` |
| `web/src/features/projects/components/ComparisonPdfButton.tsx` | `@orchestrator` | `L18-L22`, `L33-L35`, `L48-L50`, `L62-L68`, `L82-L84` | Truyền `paymentMode`, `cashflowBySlug`, `cashflowWinners` sang `ComparisonReportPdf` và gắn hậu tố `paymentMode` vào tên file PDF khi bật | `Có` |
| `web/src/features/projects/components/ComparisonReportPdf.tsx` | `@orchestrator` | `L8-L16`, `L271-L273`, `L288-L327`, `L440-L618` | Giữ nguyên bố cục khi `paymentMode === "none"`; khi bật, gộp `payModeLabel` vào `titleText` 1 lần, thêm 3–4 dòng `wrap={false}` dòng tiền trong nhóm Định giá (không đặt `lineHeight` trên `<View>`, cỡ chữ `8.5–18pt`, ẩn PV, cập nhật `disclaimer` `/q/[code]`) | `Có` |
| `web/src/lib/share/summary-card.ts` | `@orchestrator` | `L34`, `L552`, `L616-L656`, `L684` | Thêm trường optional `cashflowLabel?: string` trên `CompareSummaryCardProject`; vẽ 1 dòng gọn trong card và ép `maxCautionLines = 1` khi `projectCount >= 3` hoặc `cardHeight < 265` để chống tràn đáy card `1080×1350` | `Có` |
| `web/scripts/test-domain-services.ts` | `@orchestrator` | `L3587-L3985` | Chỉ append 2 test case mới bao phủ đủ 6 nhóm kiểm thử ở SPEC §5; không sửa/xóa/làm yếu test cũ | `Có` |

- **File ngoài `OWNS` bị chạm (nếu có):** `Không có` *(các file của SPEC 1 vẫn nằm sạch trong working tree chưa commit theo đúng yêu cầu; toàn bộ file mới/sửa của SPEC 2 đều thuộc `OWNS`)*
- **Tổng diff cuối cùng SPEC 2 trên 8 file tracked:** `8 files changed, 1549 insertions(+), 74 deletions(-)` + 2 file mới (`compare-cashflow.ts` 794 dòng, `ComparisonPaymentModeBar.tsx` 56 dòng).

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tuần tự tại `cwd: web/` — exit code và số liệu lấy trực tiếp từ log `task-149.log` sau lần polish nhãn cuối cùng, cùng `task-125.log` và `task-134.log` cho `layout:check` và xuất PDF/PNG)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `EXIT=0` (`Generated Prisma Client (7.10.1) to .\src\generated\prisma in 166ms`, `.cloudflare\types\index.d.ts`, `tsc --noEmit` 0 errors) |
| `pnpm lint` | `PASS` | `EXIT=0` (`eslint` 0 errors) |
| `pnpm test` | `PASS` | `EXIT=0` — **127/127 tests passed, 0 failed, 0 cancelled, 0 skipped, 0 todo** qua 10 suite: `test-admin-contracts` (`22/22`), **`test-domain-services` (`46/46`, gồm 2 test mới SPEC 2)**, `test-sales-policy-engine` (`15/15`), `test-quotes` (`8/8`), `test-layout-contracts` (`5/5`), `test-export-contracts` (`6/6`), `test-media-pipeline` (`8/8`), `test-d1-readiness` (`5/5`), `test-error-diagnostics` (`7/7`), `test-image-presentation` (`5/5`) |
| `pnpm build` | `PASS` | `EXIT=0` (`vite build` hoàn tất 5 bundles, bundle cuối `5.10s`, `Build complete.`) |
| `pnpm seo:release-check` | `PASS` | `EXIT=0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` *(10 route mặc định)* | `PASS` | `EXIT=0` — `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` |
| `verify-layout-invariants.mjs` *(4 route compare dòng tiền)* | `PASS` | `EXIT=0` — `Summary: 24/24 combos passed (4 routes x 3 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` (`early_payment`, `installment`, `htls_loan`, trộn chung cư `starlake-the-prime-k8ct1` + biệt thự `biet-thu-ciputra-khu-k-t`) |
| `pnpm prisma:validate` | `N/A` | Không thay đổi `web/prisma/schema.prisma` và không tạo SQL migration |

**Ghi chú các lần sửa trong quá trình thực thi:**
1. Lần `typecheck` đầu (`task-113`): 2 lỗi kiểu nhỏ (`raw.split` khi type guard `!raw` trên `readonly string[]` tại `compare-cashflow.ts:182` và thiếu `selectable` trong type predicate `pricedUnits` tại `compare.ts:907`). Đã sửa và pass sạch.
2. Lần `layout:check` compare-cashflow đầu (`task-125`): truyền dấu phẩy nguyên thủy trong `--routes=` khiến script tách sai URL `?slugs=a,b` thành `/heritage-west-lake...` (404). Chạy lại với `%2C` (`task-134`) đạt **24/24 PASS**.
3. Kiểm tra trực quan PDF phát hiện nhãn căn mẫu lặp `(86 m²)` khi `title` đã chứa `86 m²` → đã cập nhật `buildSelectableUnitLabel` trong `compare.ts` và chạy lại toàn bộ 5 cổng nghiệm thu (`task-149`, tất cả `EXIT=0`).

---

## 3. Kiểm tra UI `layout:check`, Deep-Link & Trực quan PDF/PNG

- **Các route `/projects/compare` mock thật đã kiểm tra:**
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=early_payment`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=installment`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cheritage-west-lake&unit=2pn&pay=htls_loan`
  - `/projects/compare?slugs=starlake-the-prime-k8ct1%2Cbiet-thu-ciputra-khu-k-t&unit=2pn&pay=htls_loan`
- **Deep-link kiểm chứng bằng Playwright (`task-134`):**
  - Link xuất ra: `/projects/starlake-the-prime-k8ct1?tab=financial-lab&unitId=starlake-k8a-2pn&flScheme=htls_loan`
  - Kết quả điều hướng: `DEEP_LINK_LANDED: http://localhost:3001/projects/starlake-the-prime-k8ct1?tab=financial-lab&unitId=starlake-k8a-2pn&flScheme=htls_loan`, `HAS_FINANCIAL_LAB_TAB: true`.
- **Console errors / HTTP 404:** `0` trên toàn bộ 60 tổ hợp mặc định + 24 tổ hợp compare dòng tiền.

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (tràn ngang, `<h1>`, `.metric-value`, `MetaList`) |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` | `PASS` | `60/60` mặc định + `24/24` compare dòng tiền: không tràn ngang, `ScrollRail` hoạt động mượt, `rounded-[4px]` đồng nhất |
| `480px` | `PASS` | `PASS` | Không chồng nút/lệch chiều cao, bảng có `overflow-x-clip` & `sticky top-[68px]` |
| `1440px` | `PASS` | `PASS` | Ảnh chụp `compare-2proj-htls-1440-light.png` xác nhận nhãn `Mở lịch đóng tiền chi tiết →`, thanh `ExportShareBar` và `CtaPanel` thẳng trục |

**Kiểm tra trực quan file xuất thật (đọc trực tiếp bằng `read_file` từ thư mục scratch):**
- **PDF `compare-2proj-pay-none.pdf`** (`2 trang`, A4 ngang): Bố cục giữ nguyên bản cũ, 1 thẻ highlight `Đơn giá 2PN mềm nhất`, không mất dấu tiếng Việt, phân trang gọn.
- **PDF `compare-2proj-htls.pdf`** (`3 trang`, A4 ngang): Tiêu đề `So sánh 2 dự án lựa chọn · Phân khúc 2PN · Vay HTLS`, 2 thẻ highlight (`Đơn giá 2PN mềm nhất`, `Trả góp nhẹ nhất`), 4 dòng dòng tiền sắc nét, Tầng 1 số liệu / Tầng 2 badge thẳng hàng, disclaimer `/q/[code]` ở footer.
- **PDF `compare-3proj-htls.pdf`** (`3 trang`, A4 ngang): 3 cột vừa vặn, 3 thẻ highlight nằm trọn 1 hàng ngang, không hở khoảng trắng bất thường, chữ `8.5–18pt` sắc nét.
- **PNG `compare-3proj-htls.png`** (`1080×1350`): Cả 3 card dự án đều hiển thị dòng `cashflowLabel` (`HĐMB 2,67 tỷ · HTLS 0% 24th · Sau ưu đãi ~119 tr/th`, `HĐMB 1,72 tỷ · HTLS 0% 24th · Sau ưu đãi ~83 tr/th`, `HĐMB 1,83 tỷ · Sau ưu đãi ~85 tr/th`) và **đúng 1 dòng** `ĐIỂM CẦN LƯU Ý`, khoảng cách tới khung `LƯU Ý RỦI RO & KHUYẾN NGHỊ` thông thoáng, **không tràn đáy card hay đè chữ**.

---

## 4. Kết quả kiểm định chống gian lận test (`Anti-Test-Gaming Gate`)

- [x] Không xóa hay làm yếu assertion/test case cũ (chỉ append 2 test mới vào cuối `web/scripts/test-domain-services.ts`).
- [x] Không thêm `.skip` / `.todo` / `if (false)` / tắt check (`CLEAN: 0 forbidden patterns in added diff lines.`).
- [x] Không mock giả logic nghiệp vụ lõi để ép xanh test (test chạy trực tiếp `evaluateComparisonItemCashflow`, `computeCashflowWinners`, `buildCompareProjectsHref`, normalizers).
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` trái quy chuẩn (`0` kết quả trên toàn bộ diff SPEC 2 và 2 file mới).
- [x] Không chứa chuỗi `zalo` (mọi kiểu hoa/thường) trong `web/src/features/projects/components/ProjectComparisonMatrix.tsx` (`CLEAN: 0 zalo references in ProjectComparisonMatrix.tsx.`, `test-export-contracts` `6/6 PASS`).
- [x] Không chứa `node:fs`, `eval(`, `new Function`, `next-mdx-remote`, `rounded-full`, `text-white` trong 2 file mới (`compare-cashflow.ts`, `ComparisonPaymentModeBar.tsx`).
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `git diff -U0` và `git status --short`.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`. Cả 2 quyết định Mục 2.4 (`1A` mặc định `pay="none"` + bấm lại nút để tắt; ẩn `presentValueCost` khỏi UI/PNG/PDF ở Giai đoạn 1) đều được tuân thủ chặt chẽ.
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  1. `web/src/features/projects/compare-cashflow.ts`: logic `selectSchemeForMode` cho 3 mode (đặc biệt `htls_loan` fallback `CUSTOM` có `htlsMonths > 0`) và `buildCompareSummaryCashflowLine`.
  2. `web/src/features/projects/components/ProjectComparisonMatrix.tsx`: đồng bộ state `unitOverrides` / `schemeOverrides` khi chuyển đổi loại căn, phương án hoặc thay thế dự án.
  3. `web/src/lib/share/summary-card.ts` (`L616-L656`): tọa độ dọc `isCompactCashflowCard` cho bản PNG 3 dự án có `cashflowLabel`.

---

## 6. Kết quả Audit độc lập & Bổ sung hậu kiểm (Gemini Web · Neon)

- **Trạng thái ký duyệt:** `PASS` → Đã đổi `spec.md` sang `DONE`.
- **3 điểm đã vá bổ sung trong vòng audit:**
  1. **Sửa bug thông báo PDF khi cột dự án không có loại căn (`ProjectComparisonMatrix.tsx` `L212–L225` & `ComparisonReportPdf.tsx` `L490–L602`):** Bỏ qua gọi `evaluateComparisonItemCashflow` khi `item.activeUnitBreakdown` rỗng và tách nhánh kiểm tra `!item.activeUnitBreakdown` trước trên PDF để luôn hiển thị nhất quán `"Không có loại căn <unitCategoryLabel>"` thay vì `"Chưa có dữ liệu giá theo căn"`.
  2. **Dọn `schemeOverrides[slug]` khi đổi mã căn (`ProjectComparisonMatrix.tsx` `L354–L371`):** Xóa khóa `slug` khỏi `schemeOverrides` khi người dùng chọn mã căn khác ở cột đó, tránh để lại query `schemes=` không còn tương thích subtype trên URL.
  3. **Cân bằng zebra striping `rowAlt` trên PDF (`ComparisonReportPdf.tsx` `L300–L303`, `L630–L890`):** Thêm biến `startRestWithAlt` để khi ở mode `early_payment` hoặc `installment` (không có Dòng 4 `Áp lực trả góp`) các dòng bảng phía dưới không bị trùng 2 hàng nền xám liên tiếp.
- **Tái kiểm chứng toàn bộ pipeline (`web/`):** `pnpm typecheck`, `pnpm lint`, `pnpm test` (10/10 suite, `127/127` tests pass), `pnpm build` (`Build complete.`), và `pnpm seo:release-check` (`SEO_RELEASE_CHECK_OK`) đều `EXIT=0`.
