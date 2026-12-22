# EXECUTION REPORT: P3 — Tách Financial Lab thành 3 chế độ (Dòng tiền / Stress-test / Chi phí khi ở — Đang hoàn thiện)

> **SPEC nguồn:** `specs/2026-12-21-financial-lab-3-modes/spec.md`
> **Ngày hoàn tất:** `2026-12-21 08:24`
> **Chế độ đã chạy:** `/swarm`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: Workers `Gemini Helium (High)` (`@share-params-placeholder`, `@financial-lab-3-modes-ui`)
> - Verifier (`@verifier`): `Gemini Neon (High)`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Đã đối chiếu trực tiếp với `git status --short`, `git diff -U0` và `wc -l` tại gốc repo `BDS`. Tổng diff: `6 files changed, 918 insertions(+), 637 deletions(-)` + 1 file tạo mới.)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/investment/share-params.ts` *(765 dòng)* | `@share-params-placeholder` | `L228-L229`, `L245`, `L281`, `L356-L371`, `L433-L435`, `L487`, `L601-L604`, `L623`, `L692-L694` | Export `FinancialLabMode = "payment" \| "stress" \| "living"`; thêm `labMode: "flTab"` vào `FINANCIAL_LAB_QUERY_KEYS` và `labMode?: FinancialLabMode` vào `FinancialLabShareScenario`; clamp/parse chỉ giữ khi hợp lệ và omit khi `undefined`; `buildFinancialLabSharePath` chỉ append `flTab` khi `"stress"` hoặc `"living"` | `Có` |
| `web/scripts/test-domain-services.ts` *(3165 dòng)* | `@share-params-placeholder` | `L3086-L3165` *(append-only, `+80/-0`)* | Thêm 1 test case cuối file (`parseFinancialLabSearchParams and buildFinancialLabSharePath handle flTab mode cleanly`) kiểm chứng absent `flTab`, `stress`, `living`, `payment` omitted trên share path, và fallback giá trị không hợp lệ; không sửa/xóa bất kỳ test cũ nào | `Có` |
| `web/src/features/projects/blocks/financial-lab/FinancialLabLivingPlaceholder.tsx` *(tạo mới, 104 dòng)* | `@share-params-placeholder` | `L1-L104` | `'use client'`; export đúng `FinancialLabLivingPlaceholderProps` & `FinancialLabLivingPlaceholder`; nhãn `Đang hoàn thiện`, tiêu đề `Dự tính chi phí khi nhận nhà & vận hành`, `MetaList` ngữ cảnh dự án/căn, 2 nhóm đầu mục, 2 nút `ActionBar` chuyển `payment` / `stress`; 0 `ScenarioShareBar`, 0 `text-white`/`bg-white`/`rounded-full`/`font-mono` | `Có` |
| `web/scripts/verify-layout-invariants.mjs` *(600 dòng)* | `@share-params-placeholder` | `L22` *(+1/-0)* | Bổ sung `"/projects/starlake-the-prime-k8ct1"` vào `DEFAULT_ROUTES` (nâng tổng lên 10 routes = 60 combos) | `Có` |
| `web/src/features/projects/blocks/FinancialLabBlock.tsx` *(579 dòng)* | `@financial-lab-3-modes-ui` | `L8`, `L22`, `L30`, `L35-L44`, `L110-L114`, `L187-L192`, `L344`, `L362`, `L442-L575` | State `activeMode` (khởi tạo từ `initialScenario.labMode ?? "payment"`, đồng bộ `prevUrlLabMode` không dùng `useEffect`) & `includeRentOffset` (`false`); `<ScrollRail role="tablist">` 3 chế độ `rounded-none border-b-2`; `living` render `<FinancialLabLivingPlaceholder />` (ẩn `SplitPane`/`ScenarioShareBar`); `payment`/`stress` render `<SplitPane>` và truyền `labMode: activeMode` vào `buildFinancialLabSharePath` | `Có` |
| `web/src/features/projects/blocks/financial-lab/FinancialLabControlsPanel.tsx` *(700 dòng)* | `@financial-lab-3-modes-ui` | `L40-L42`, `L88-L90`, `L146-L148`, `L278-L286`, `L347-L448`, `L450-L690` | Props `mode`/`includeRentOffset`/`onIncludeRentOffsetChange`; nhóm lõi luôn hiện; `payment` ẩn giá thuê/opex và giữ `CK TT sớm`, `<details>` `Tham số nâng cao`, chọn phương án; `stress` ẩn `CK TT sớm`/`Tham số nâng cao`/chọn phương án và thêm checkbox `Tính thêm dòng tiền cho thuê bù lãi` (mặc định tắt, bật mới hiện `#flab-rent` & `#flab-opex`); bảo toàn `triggerFit="truncate"` (`L693`) và `<ChevronDown>` + `appearance-none pr-9` (`L162`, `L178`, `L512`, `L517`) | `Có` |
| `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx` *(587 dòng)* | `@financial-lab-3-modes-ui` | `L28-L30`, `L46-L48`, `L67`, `L70-L76`, `L221-L223`, `L229-L251`, `L255-L355`, `L357-L563` | Props `mode`/`includeRentOffset`/`onSwitchMode`; `payment` hiển thị `<DataTableShell>` + nút `"Chuyển sang Stress-test lãi suất →"` + `FinancialLabPolicyScheduleCard` + `ScenarioShareBar` + `Lưu ý giả định & Rủi ro`; `stress` hiển thị 4 giai đoạn Stress-test (ẩn dòng tiền thuê ròng và dùng câu cảnh báo thuần trả góp khi `!includeRentOffset`) + `ScenarioShareBar` + `Lưu ý giả định & Rủi ro` | `Có` |

- **File ngoài `OWNS` bị chạm (nếu có):** `Không có` *(toàn bộ 7 file trong `git status --short` đều thuộc `OWNS` của Lane 1 / Lane 2; thư mục `specs/2026-12-21-financial-lab-3-modes/` chứa `spec.md` và `report.md` này).*
- **Đối chiếu báo cáo worker (`#28`, `#29`):** Khớp chính xác file path và dải dòng với `git diff -U0` / `wc -l` *(ghi chú nhỏ: `#28` ghi `share-params.ts` `L356–L370`, dòng `L371` là dòng trống phân cách cuối hunk).*

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tuần tự bởi `@verifier` tại `cwd: web/` sau khi 2 worker hoàn tất)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `Exit code 0` — `prisma generate` (121ms), `cf workers types` (`.cloudflare/types/index.d.ts`), `tsc --noEmit` (0 errors) |
| `pnpm lint` | `PASS` | `Exit code 0` — `eslint` (0 errors, 0 warnings) |
| `pnpm test` | `PASS` | `Exit code 0` — **88/88 tests passed, 0 failed, 0 skipped, 0 todo** (`test-admin-contracts.mjs`: 22/22; `test-domain-services.ts`: **44/44**, +1 test mới cho `flTab`; `test-sales-policy-engine.ts`: 9/9; `test-quotes.ts`: 8/8; `test-layout-contracts.mjs`: 5/5) |
| `pnpm build` | `PASS` | `Exit code 0` — `vinext` / Vite 8 build complete (5 bundle stages: `2.45s`, `2.94s`, `2.90s`, `1.61s`, `2.53s`), full route tree generated |
| `pnpm seo:release-check` | `PASS` | `Exit code 0` — `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `pnpm layout:check` | `PASS` | `Exit code 0` — `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` |
| `pnpm layout:check --routes=/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=payment,/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=stress,/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=living --include-360` | `PASS` | `Exit code 0` — `Summary: 24/24 combos passed (3 routes x 4 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` |
| `pnpm prisma:validate` | `N/A` | Không thay đổi `web/prisma/schema.prisma` theo phạm vi SPEC |

---

## 3. Kiểm tra UI & Bất biến bố cục Playwright (`pnpm layout:check`)

- **Lượt 1 — Bộ 10 route chuẩn (`pnpm layout:check`):** `/`, `/projects`, `/projects/starlake-the-prime-k8ct1`, `/projects/starlake-the-prime-k8ct1?tab=financial-lab`, `/projects/starlake-the-prime-k8ct1?tab=floor-plan`, `/projects/compare`, `/analysis`, `/expert-insights`, `/about`, `/contact` (`60/60` combos PASS).
- **Lượt 2 — Riêng 3 chế độ Financial Lab kèm `360px` (`pnpm layout:check --routes=... --include-360`):**
  - `/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=payment`
  - `/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=stress`
  - `/projects/starlake-the-prime-k8ct1?tab=financial-lab&flTab=living`
  (`24/24` combos PASS).
- **Vi phạm bố cục / tràn ngang / lỗi console ở các combo Playwright:** `0`

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (tràn ngang, `tablist`/`ScrollRail`, `DataTableShell`, `ScenarioShareBar`, Tab 3 Placeholder) |
| :--- | :---: | :---: | :--- |
| `360px` | `PASS` | `PASS` | Kiểm tra trên đủ 3 chế độ `flTab=payment\|stress\|living` (`--include-360`): thanh 3 tab cuộn mượt trong `<ScrollRail>`, nút `PrivateContactFormClient` (`triggerFit="truncate"`) & `ActionBar` không tràn ngang |
| `393px` | `PASS` | `PASS` | Đạt 100% trên cả 10 route chuẩn (gồm route gốc K8CT1) và 3 chế độ Financial Lab |
| `480px` | `PASS` | `PASS` | Đạt 100% trên cả 10 route chuẩn và 3 chế độ Financial Lab |
| `1440px` | `PASS` | `PASS` | Đạt 100% trên cả 10 route chuẩn và 3 chế độ Financial Lab; `SplitPane` 5-7 cho `payment`/`stress`, khung Editorial gọn cho `living` |

---

## 4. Kết quả kiểm định chống gian lận test & Hợp đồng tĩnh (`@verifier`)

- [x] Không xóa hay làm yếu assertion/test case cũ (`web/scripts/test-domain-services.ts` chỉ có duy nhất 1 hunk append `@@ -3085,0 +3086,80 @@`, 0 dòng xóa; số test tăng `87 → 88`).
- [x] Không thêm `.skip` / `.todo` / `if (false)` / tắt check (0 kết quả trên toàn bộ dòng `+` của `git diff -U0`).
- [x] Không mock giả kết quả nghiệp vụ cốt lõi.
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` trái quy chuẩn (0 kết quả trên toàn bộ 7 file).
- [x] Đã đối chiếu trực tiếp file path + số dòng ở Mục 1 với `git diff -U0` và `wc -l`.
- [x] **Xác minh hợp đồng giao diện & tĩnh Mục 4–5:**
  - `FinancialLabMode` (`"payment" | "stress" | "living"`), `FINANCIAL_LAB_QUERY_KEYS.labMode = "flTab"`, và `FinancialLabLivingPlaceholderProps` khớp 100% giữa Lane 1 và Lane 2.
  - `test-layout-contracts.mjs` pass `5/5` (`ScenarioShareBar` + `heading="Chia sẻ kịch bản qua Zalo"` tại `FinancialLabResultsPanel.tsx:231-232`, `DataTableShell` tại `L377-L535`).
  - `FinancialLabLivingPlaceholder.tsx`: 0 `ScenarioShareBar`, 0 `text-white`/`bg-white`/`rounded-full`/`font-mono`.
  - `FinancialLabControlsPanel.tsx`: giữ `triggerFit="truncate"` (`L693`) và `<ChevronDown>` + `appearance-none pr-9` (`L162`, `L178`, `L512`, `L517`).
  - `FinancialLabBlock.tsx`, `FinancialLabControlsPanel.tsx`, `FinancialLabResultsPanel.tsx`: 0 `text-white`/`bg-white`/`rounded-full`.
  - `verify-layout-invariants.mjs`: đã bổ sung `"/projects/starlake-the-prime-k8ct1"` tại `L22` (`DEFAULT_ROUTES` = 10 routes).

**Ghi chú các vòng reject/sửa lỗi (`/swarm`):**
- Không có vòng reject — cả `@share-params-placeholder` (#28) và `@financial-lab-3-modes-ui` (#29) đều đạt chuẩn 100% ngay ở lần kiểm chứng đầu tiên.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có`.
- **Việc cần Gemini Web (Neon) review kỹ trong `git diff`:**
  1. **Nội dung tin nhắn Zalo khi tắt tiền thuê (`FinancialLabBlock.tsx:375-387`):** `buildZaloText` hiện vẫn truyền `stress2MonthlyNet: result.htlsLoan.postGracePlus2.netMonthlyCashflow` từ helper `buildFinancialLabZaloSummary` (ngoài phạm vi `OWNS` của P3). Trong khi đó `FinancialLabResultsPanel.tsx` và ảnh PNG `buildSummaryCardPayload` (`L221-L223`) đã dùng câu cảnh báo thuần trả góp khi `mode === "stress" && !includeRentOffset`. Nếu muốn đồng nhất tuyệt đối lời nhắn Zalo cho khách mua ở (không trừ tiền thuê), có thể bổ sung cờ tùy chọn cho `buildFinancialLabZaloSummary` ở pha tiếp theo.
  2. **Đồng bộ `flTab` khi bấm tab nội bộ (`FinancialLabBlock.tsx:458`):** Bấm chuyển giữa 3 tab cập nhật state `activeMode` và tự động cập nhật URL chia sẻ trong `sharePath` (`L344`), nhưng không gọi `router.replace` lên thanh địa chỉ trình duyệt để tránh re-render RSC toàn trang (đúng hợp đồng SPEC). Nếu người dùng chuyển sang Tab 2 rồi tải lại trang (F5) thay vì dùng nút chia sẻ link, trang sẽ quay về tab mặc định `payment`.
  3. **Lưu giữ giá trị thuê khi bật/tắt `includeRentOffset` (`FinancialLabControlsPanel.tsx:373-448`):** Khi khách bật công tắc, nhập giá thuê, rồi tắt công tắc, giá trị `monthlyRent`/`opexPercent` vẫn được giữ trong state (bật lại không phải nhập lại), đồng thời UI Stress-test (`FinancialLabResultsPanel.tsx:67,70,310`) hoàn toàn bỏ qua tiền thuê khi `includeRentOffset === false`. Cần lưu ý `sharePath` vẫn giữ tham số `rent`/`opex` theo hợp đồng `share-params.ts` cũ.
