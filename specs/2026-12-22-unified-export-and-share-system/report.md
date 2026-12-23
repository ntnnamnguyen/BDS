# EXECUTION REPORT: Đồng nhất Hệ thống Xuất ấn phẩm (PDF · PNG · OG) & Chuẩn hóa ExportShareBar

> **SPEC nguồn:** `specs/2026-12-22-unified-export-and-share-system/spec.md`
> **Ngày hoàn tất:** `2026-12-22 13:06`
> **Chế độ đã chạy:** `/swarm` (2 đợt × 2 worker `Helium` không chồng lấn file + 1 `@verifier` khác model)
> **Model thực tế đã dùng:**
> - Coordinator / Workers (Lane 1–4): `Helium` (`@export-brand-core`, `@share-ui-primitives`, `@pdf-templates`, `@public-share-migrate`)
> - Verifier (`@verifier`): `Neon` (cross-model adversarial verifier, read-only trên toàn bộ code/test/config)
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Đối chiếu trực tiếp từ `git diff --name-only`, `git diff -U0`, và `git ls-files --others --exclude-standard`. Lưu ý: git index đang giữ sẵn các thay đổi đã `stage` (`M `, `A `) từ các SPEC hoàn tất trước đó — kiểm định dưới đây xác minh 100% file unstaged (`26`) và untracked (`20`) phát sinh trong SPEC này.)*

### Lane 1 — `@export-brand-core` (17 files)

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/public/fonts/Newsreader-Regular.ttf` | `@export-brand-core` | `binary (109,472 B)` | Font static TTF tiếng Việt (`fvar=false`, `cmapFmt=4`, `missingVN=[]`) | `Có` |
| `web/public/fonts/Newsreader-Medium.ttf` | `@export-brand-core` | `binary (111,588 B)` | Font static TTF tiếng Việt (`fvar=false`, `cmapFmt=4`, `missingVN=[]`) | `Có` |
| `web/public/fonts/Newsreader-SemiBold.ttf` | `@export-brand-core` | `binary (111,628 B)` | Font static TTF tiếng Việt (`fvar=false`, `cmapFmt=4`, `missingVN=[]`) | `Có` |
| `web/public/fonts/Newsreader-Bold.ttf` | `@export-brand-core` | `binary (111,520 B)` | Font static TTF tiếng Việt (`fvar=false`, `cmapFmt=4`, `missingVN=[]`) | `Có` |
| `web/public/fonts/HankenGrotesk-Regular.ttf` | `@export-brand-core` | `binary (57,248 B)` | Font static TTF tiếng Việt (`fvar=false`, `cmapFmt=4`, `missingVN=[]`) | `Có` |
| `web/public/fonts/HankenGrotesk-Medium.ttf` | `@export-brand-core` | `binary (57,240 B)` | Font static TTF tiếng Việt (`fvar=false`, `cmapFmt=4`, `missingVN=[]`) | `Có` |
| `web/public/fonts/HankenGrotesk-SemiBold.ttf` | `@export-brand-core` | `binary (57,212 B)` | Font static TTF tiếng Việt (`fvar=false`, `cmapFmt=4`, `missingVN=[]`) | `Có` |
| `web/public/fonts/HankenGrotesk-Bold.ttf` | `@export-brand-core` | `binary (57,144 B)` | Font static TTF tiếng Việt (`fvar=false`, `cmapFmt=4`, `missingVN=[]`) | `Có` |
| `web/public/fonts/IBMPlexMono-Regular.ttf` | `@export-brand-core` | `binary (135,580 B)` | Font static TTF tiếng Việt (`google/fonts`, `fvar=false`, `missingVN=[]`) | `Có` |
| `web/public/fonts/IBMPlexMono-Medium.ttf` | `@export-brand-core` | `binary (136,704 B)` | Font static TTF tiếng Việt (`google/fonts`, `fvar=false`, `missingVN=[]`) | `Có` |
| `web/public/fonts/IBMPlexMono-SemiBold.ttf` | `@export-brand-core` | `binary (140,216 B)` | Font static TTF tiếng Việt (`google/fonts`, `fvar=false`, `missingVN=[]`) | `Có` |
| `web/public/fonts/IBMPlexMono-Bold.ttf` | `@export-brand-core` | `binary (137,784 B)` | Font static TTF tiếng Việt (`google/fonts`, `fvar=false`, `missingVN=[]`) | `Có` |
| `web/src/lib/export/brand-contract.ts` | `@export-brand-core` | `L1-L98` (mới) | SSOT `EXPORT_PALETTE`, `EXPORT_BRAND`, `EXPORT_RADIUS`, `buildExportFileName` | `Có` |
| `web/src/lib/pdf/download-pdf.ts` | `@export-brand-core` | `L9-L12, L17-L20, L33-L101, L129, L142` | Đăng ký 3 họ font Editorial v4 static TTF, giữ alias `PDF_FONT_FAMILY`, trung lập hóa toast in-app browser | `Có` |
| `web/src/lib/pdf/PdfDocumentShell.tsx` | `@export-brand-core` | `L1-L164` (mới) | Khung A4 chuẩn (nền `#FFFFFF` cố định, Masthead `1.5pt solid #183930`, Colophon `fixed` + `Trang X / Y`) | `Có` |
| `web/src/lib/seo/social-image.tsx` | `@export-brand-core` | `L3-L9, L33, L108-L136, L164-L167, L178-L320` | Dùng `EXPORT_PALETTE`/`EXPORT_BRAND`/`EXPORT_RADIUS`; đổi `borderRadius: 999/10` sang `4`; 0 `node:fs` | `Có` |
| `web/src/lib/share/summary-card.ts` | `@export-brand-core` | `L3-L8, L85-L86, L99-L830` | Thay palette/chuỗi hardcode bằng `brand-contract.ts`, chuẩn hóa bo góc `0`/`4`, mở rộng UA regex | `Có` |

### Lane 2 — `@share-ui-primitives` (5 files)

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/lib/export/share-client.ts` | `@share-ui-primitives` | `L1-L171` (mới) | `isInAppBrowser`, `shouldUseNativeMobileShare` (`pointer: coarse` + `!isInAppBrowser()`), `canShareImageFile`, `executeNativeShare` (im lặng `AbortError`), `copyTextWithFallback` | `Có` |
| `web/src/components/ui/popover.tsx` | `@share-ui-primitives` | `L1-L48` (mới) | Bọc `Popover` từ `radix-ui` style `radix-nova` (`rounded-[4px]`, `bg-tlc-elevated`, `border-tlc-border`) | `Có` |
| `web/src/components/ui/share-button.tsx` | `@share-ui-primitives` | `L1-L293` (mới) | `ShareButton` (`display="button" \| "icon"`), native share mobile & Popover 3 tầng trên Desktop/in-app, 0 `"Zalo"` | `Có` |
| `web/src/components/ui/export-share-bar.tsx` | `@share-ui-primitives` | `L1-L154` (mới) | Hợp nhất `Tải PDF` + `Lưu ảnh` + `Chia sẻ` trên `ActionBar` + `@container/share`, nhãn `<= 16` ký tự | `Có` |
| `web/src/components/ui/summary-image-button.tsx` | `@share-ui-primitives` | `L4, L16-L19, L70, L78, L86, L92-L156, L212-L250` | Đổi nhãn/mô tả Dialog trung lập (0 `"Zalo"`), bổ sung nút `Chia sẻ ảnh` khi `canShareImageFile` khả dụng | `Có` |

### Lane 3 — `@pdf-templates` (7 files)

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/insights/mdx/components/ArticleReportPdf.tsx` | `@pdf-templates` | `L1-L141, L171-L249` (tổng 251 dòng) | Bọc `PdfDocumentShell`, dùng `EXPORT_PALETTE` & 3 họ font Editorial v4 | `Có` |
| `web/src/features/projects/components/ComparisonReportPdf.tsx` | `@pdf-templates` | `L1-L108, L127-L250` (tổng 252 dòng) | Bọc `PdfDocumentShell` (A4 portrait), dùng `EXPORT_PALETTE` & `PDF_FONT_HEADING`/`BODY`/`MONO` | `Có` |
| `web/src/features/quotes/components/QuoteSheetPdf.tsx` | `@pdf-templates` | `L1-L245, L281-L505` (tổng 507 dòng) | Bọc `PdfDocumentShell`, giữ `PDF_FONT_FAMILY` + `wrap={false}` + đủ trường pháp lý/bảng tính | `Có` |
| `web/src/features/investment/components/InvestmentReport.tsx` | `@pdf-templates` | `L1-L134, L208-L227` (tổng 229 dòng) | Bọc `PdfDocumentShell`, dùng `EXPORT_PALETTE` & `PDF_FONT_MONO` cho số liệu dòng tiền | `Có` |
| `web/src/features/projects/components/ComparisonPdfButton.tsx` | `@pdf-templates` | `L3-L97` (tổng 99 dòng) | Chuẩn hóa tên file qua `buildExportFileName("comparison", ...)` (hết `hanoi-estate-`), `LuxuryButton`, giữ `downloadReactPdfDocument` | `Có` |
| `web/src/features/insights/mdx/components/DownloadPdfButton.tsx` | `@pdf-templates` | `L6-L99` (tổng 101 dòng) | Chuẩn hóa tên file qua `buildExportFileName("article", ...)`, `LuxuryButton`, giữ `downloadReactPdfDocument` + fallback `window.print()` | `Có` |
| `web/src/features/investment/components/LazyReportDownloadButton.tsx` | `@pdf-templates` | `L14-L53, L86, L91` (tổng 96 dòng) | Chuẩn hóa tên file qua `buildExportFileName("analysis", ...)`, `LuxuryButton`, giữ `downloadReactPdfDocument` | `Có` |

### Lane 4 — `@public-share-migrate` (16 files)

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/features/quotes/components/QuoteExportActions.tsx` | `@public-share-migrate` | `L3-L10, L26-L27, L46-L70` | Gộp 2 tầng 4 nút thành 1 `ExportShareBar` (`Tải PDF` + `Lưu ảnh` + `Chia sẻ`), giữ `downloadReactPdfDocument` & lazy `QuoteSheetPdf` | `Có` |
| `web/src/features/quotes/quote-export.ts` | `@public-share-migrate` | `L2, L90-L98, L117-L119, L129` | Dùng `EXPORT_BRAND.footerLine` & `buildExportFileName("quote", ...)`; thêm `buildQuoteShareSummary` + giữ alias `buildQuoteZaloMessage` | `Có` |
| `web/src/features/investment/components/ForwardCalculatorPanel.tsx` | `@public-share-migrate` | `L6, L13, L32, L638-L649, L664-L684` | Migrate sang `ExportShareBar` (`heading="Chia sẻ kịch bản"`), giữ nguyên luồng Lead/Zalo (`BudgetAlertCard`) | `Có` |
| `web/src/features/investment/components/ReverseBudgetPanel.tsx` | `@public-share-migrate` | `L5, L7, L22, L471-L491` | Migrate sang `ExportShareBar` (`heading="Chia sẻ bài toán"`), giữ tầng 2 `PrivateContactFormClient` & `BudgetAlertCard` | `Có` |
| `web/src/features/investment/share-params.ts` | `@public-share-migrate` | `L253, L268-L270, L704-L705, L781-L783` | Thêm `FinancialLabShareSummaryInput` / `buildFinancialLabShareSummary`, giữ alias `buildFinancialLabZaloSummary` cho `test-domain-services.ts` | `Có` |
| `web/src/features/investment/share-payloads.ts` | `@public-share-migrate` | `L139-L140, L176-L178` | Thêm `buildShareMessage`, giữ alias `buildZaloMessage` | `Có` |
| `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx` | `@public-share-migrate` | `L6-L7, L22, L257-L283` | Migrate sang `ExportShareBar` (`heading="Chia sẻ kịch bản"`, `bordered`, PNG + Share) | `Có` |
| `web/src/features/projects/components/ProjectComparisonMatrix.tsx` | `@public-share-migrate` | `L8, L12, L33, L210-L283` | Thay cụm share cũ bằng `ExportShareBar` (`pdfAction={<ComparisonPdfButton />}` + PNG `buildExportFileName` + Share) bên cạnh `Danh mục`, giữ `CtaPanel` | `Có` |
| `web/src/features/projects/components/detail/ProjectHeaderSection.tsx` | `@public-share-migrate` | `L6, L377-L380` | Thay `ZaloShareButton` bằng `ShareButton` (`label="Chia sẻ"`, `h-9 sm:h-10`) | `Có` |
| `web/src/features/insights/components/PostLayout.tsx` | `@public-share-migrate` | `L8, L51, L56, L76, L82-L90` | Bổ sung `ShareButton` (`display="icon"`, `h-10 w-10`) cạnh `DownloadPdfButton`; ẩn `Trang chủ /` dưới `sm` để chống tràn ở `393px` | `Có` |
| `web/src/components/ui/scenario-share-bar.tsx` | `@public-share-migrate` | `L5-L69` | Wrapper mỏng deprecated chuyển tiếp sang `ExportShareBar` với nhãn/toast trung lập (0 `"Zalo"` trong text hiển thị) | `Có` |
| `web/src/components/ui/zalo-share-button.tsx` | `@public-share-migrate` | `L3-L60` | Wrapper mỏng deprecated chuyển tiếp sang `ShareButton` với nhãn/toast trung lập (0 `"Zalo"` trong text hiển thị) | `Có` |
| `web/scripts/test-admin-contracts.mjs` | `@public-share-migrate` | `L428-L445, L737-L790, L957-L995, L1057-L1138` | Nâng cấp 1-đổi-1 assertion font Editorial v4 (7 TTF) & `ExportShareBar`/`ShareButton` trung lập `<= 16` ký tự | `Có` |
| `web/scripts/test-layout-contracts.mjs` | `@public-share-migrate` | `L167-L173, L192-L207` | Nâng cấp 1-đổi-1 assertion `ExportShareBar`, `heading` trung lập, và nhãn `pdf`/`image`/`share` `<= 16` ký tự | `Có` |
| `web/scripts/test-quotes.ts` | `@public-share-migrate` | `L284-L292, L296-L297, L304-L308` | Nâng cấp 1-đổi-1 assertion `ExportShareBar`, 0 `"Zalo"`, và `PdfDocumentShell` (`EXPORT_PALETTE.card` / `#FFFFFF` + `fixed`) | `Có` |
| `web/scripts/test-export-contracts.mjs` | `@public-share-migrate` | `L1-L252` (mới) | 6 test hợp đồng toàn diện cho SSOT `brand-contract.ts`, static TTF `fvar`, 4 mẫu PDF & 3 nút PDF, `share-client.ts`, 7 bề mặt Public, và regression Lead Zalo | `Có` |

### Verifier & SPEC Docs (2 files)

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `specs/2026-12-22-unified-export-and-share-system/spec.md` | Architect / SPEC | `L1-L288` | Tài liệu SPEC nguồn | `Có` |
| `specs/2026-12-22-unified-export-and-share-system/report.md` | `@verifier` | `toàn bộ file` | Báo cáo nghiệm thu độc lập bởi `@verifier` | `Có` |

- **File ngoài `OWNS` bị chạm:** `Không có` (`46/46` file unstaged + untracked nằm trong danh sách `OWNS` của Lane 1–4 hoặc `specs/2026-12-22-unified-export-and-share-system/`).
- **Kiểm tra `MUST NOT TOUCH` (unstaged + untracked):** `0` hit trên `web/src/features/leads/*`, `FooterCtaBanner.tsx`, `/contact`, `/privacy`, `/admin/*`, `web/package.json`, `web/pnpm-lock.yaml`, và `web/scripts/test-domain-services.ts`.

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

*(Chạy tuần tự một lần duy nhất bởi `@verifier` tại `cwd: c:\vscodespace\BDS\web` trên PowerShell 5.1)*

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `EXIT_TYPECHECK=0` (`prisma generate` 207ms + `cf workers types` + `tsc --noEmit`, 0 errors) |
| `pnpm lint` | `PASS` | `EXIT_LINT=0` (`eslint`, 0 errors, 0 warnings) |
| `pnpm test` | `PASS` | `EXIT_TEST=0` — **89/89 tests passed, 0 failed, 0 skipped**: `test-admin-contracts.mjs` (22/22), `test-domain-services.ts` (44/44), `test-sales-policy-engine.ts` (10/10), `test-quotes.ts` (8/8), `test-layout-contracts.mjs` (5/5) |
| `node --test scripts/test-export-contracts.mjs` | `PASS` | `EXIT_EXPORT_CONTRACTS=0` — **6/6 tests passed, 0 failed, 0 skipped** (118.0ms) |
| `pnpm build` | `PASS` | `EXIT_BUILD=0` (`prisma generate` 218ms + `vite build` 5/5 RSC/SSR/client stages, `Build complete.`, đủ 31 routes kể cả `/api/og`, `/projects/compare`, `/q/:code`) |
| `pnpm seo:release-check` | `PASS` | `EXIT_SEO=0` (`SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated`) |
| `pnpm layout:check` | `PASS` | `EXIT_LAYOUT=0` (`Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)`, `LAYOUT_INVARIANTS_OK`) |
| Binary TTF & Vietnamese cmap audit (`web/public/fonts/`) | `PASS` | 12/12 file TTF mới (`Newsreader`, `HankenGrotesk`, `IBMPlexMono` × 4 weights): `sfnt=00010000`, `57,144–140,216 B`, `hasFvar=false`, `hasCmap=true`, `cmapFmt=4`, `missingVN=[]` (đủ 15 mẫu chữ dấu tiếng Việt `ế, đ, Đ, ư, ơ, ả, ữ, ệ, ộ, ự, ặ, ẳ, ở, ỳ, ỹ`); giữ nguyên 3 file `PlusJakartaSans-*.ttf` |

---

## 3. Kiểm tra UI & Bất biến bố cục (`pnpm layout:check`)

- **Công cụ kiểm chứng:** `web/scripts/verify-layout-invariants.mjs` (Playwright headless Chromium, tự khởi động dev server `http://localhost:3001`).
- **10 trang công khai đã kiểm tra tự động:** `/`, `/projects`, `/projects/starlake-the-prime-k8ct1`, `/projects/starlake-the-prime-k8ct1?tab=financial-lab`, `/projects/starlake-the-prime-k8ct1?tab=floor-plan`, `/projects/compare`, `/analysis`, `/expert-insights`, `/about`, `/contact`.
- **Console errors / hydration errors / 404 assets:** `0` trên toàn bộ `60/60` tổ hợp.

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (tràn ngang, `<h1>`, `.metric-value`, `MetaList`) |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` (10/10) | `PASS` (10/10) | `0` horizontal overflow, `0` lỗi runtime/hydration; `ExportShareBar` (`grid-2` / `fullWidthFirst`) & `ShareButton` khớp bất biến |
| `480px` | `PASS` (10/10) | `PASS` (10/10) | `0` horizontal overflow, `0` lỗi runtime/hydration |
| `1440px` | `PASS` (10/10) | `PASS` (10/10) | `0` horizontal overflow, `0` lỗi runtime/hydration |

*(Lưu ý: `/expert-insights/[slug]` và `/q/[code]` không nằm trong `DEFAULT_ROUTES` của `verify-layout-invariants.mjs`; cả hai đã qua static contract tests, typecheck, lint và build — khuyến nghị kiểm tra trực quan thêm sau khi merge.)*

---

## 4. Kết quả kiểm định chống gian lận test (`@verifier`)

- [x] **Không xóa hay làm yếu assertion/test case cũ:** Tổng số test trong `pnpm test` giữ nguyên 100% (`89/89`) và tăng thêm `6` test mới ở `test-export-contracts.mjs` (`95/95` tổng cộng). Mọi chỉnh sửa trong `test-admin-contracts.mjs`, `test-layout-contracts.mjs`, `test-quotes.ts` đều là nâng cấp 1-đổi-1 tương đương hoặc chặt hơn (kiểm tra `ExportShareBar`, `ShareButton`, nhãn trung lập `<= 16` ký tự, 0 `"Zalo"` ở luồng Share, và 7 file font Editorial v4 thay cho 3 file `PlusJakartaSans`). Toàn bộ assertion bảo vệ kiến trúc (`downloadReactPdfDocument`, cấm `PDFDownloadLink`, `CtaPanel`, `DataTableShell`, `test-domain-services.ts`) giữ nguyên 100%.
- [x] **Không thêm `.skip` / `.todo` / tắt check:** `0` hit `.skip(` / `.todo(` trên toàn bộ file sửa và file mới.
- [x] **Không mock giả logic nghiệp vụ lõi để ép xanh test:** `shouldUseNativeMobileShare`, `canShareImageFile`, `executeNativeShare`, `buildExportFileName` đều là cài đặt thật không stub.
- [x] **Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` trái quy chuẩn:** `0` hit mới trong `git diff` (`eslint-disable-next-line @next/next/no-img-element` tại `summary-image-button.tsx:L222` là dòng có sẵn từ trước, không bị thêm mới).
- [x] **Không vi phạm ràng buộc `workerd` & UI Editorial v4:** `0` hit `node:fs` trong `social-image.tsx` hay client components; `0` hit `text-white` / `bg-white` / `rounded-full` / `"Zalo"` trong 4 thành phần Share UI mới/sửa (`popover.tsx`, `share-button.tsx`, `export-share-bar.tsx`, `summary-image-button.tsx`); `0` hit `hanoi-estate-` và `PDFDownloadLink` trong các nút PDF.
- [x] **Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `git diff -U0` và lệnh thực tế.**

**Ghi chú các vòng reject/sửa lỗi:**
- Không có vòng `REJECT`; toàn bộ 4 lane bàn giao sạch và vượt qua 100% chuỗi kiểm định ở lần chạy đầu tiên.

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

### Sai lệch / điều chỉnh kỹ thuật đã ghi nhận (chấp nhận được, cần Architect lưu ý)

1. **Nguồn file font `IBMPlexMono-*.ttf` (Lane 1):** Đổi nguồn tải 4 file `IBMPlexMono-{Regular,Medium,SemiBold,Bold}.ttf` sang kho chính thức `google/fonts` (`ofl/ibmplexmono/`) thay vì Google Fonts CSS2 v23 (vì bản CSS2 v23 gây `RangeError` trong `fontkit@2.0.4`). Toàn bộ 12 TTF đều đã xác minh static (`fvar=false`) và đủ glyph tiếng Việt.
2. **Khổ giấy `ComparisonReportPdf.tsx` (Lane 3):** Sau khi bọc bằng `PdfDocumentShell.tsx`, `ComparisonReportPdf.tsx` hiện xuất khổ **A4 dọc (portrait)** khớp với thiết kế thống nhất của `PdfDocumentShell` trong `spec.md` §2.1 (trước đây file cũ dùng A4 ngang/landscape).
3. **Breadcrumb Mobile trên `PostLayout.tsx` (Lane 4):** Ẩn nhánh `Trang chủ /` ở breakpoint dưới `sm` (`hidden sm:list-item` tại `L51`, `L56`) để hàng thanh điều hướng bài viết (`Breadcrumb` + `DownloadPdfButton` + `ShareButton` icon `h-10 w-10`) không bị chật/tràn ngang trên `393px`.
4. **Nâng cấp assertion font trong `test-admin-contracts.mjs` (`L428-L445`, Lane 4):** Ngoài các dòng được liệt kê mẫu trong `spec.md` §6 (`L729–768`, `L938–952`, `L1020–1076`), Lane 4 đã nâng cấp thêm assertion font PDF cũ tại `L428-L445` từ 3 file `PlusJakartaSans-*.ttf` lên 7 file static TTF Editorial v4 (`Newsreader` + `HankenGrotesk` + `IBMPlexMono`) để phản ánh đúng thay đổi bắt buộc của Lane 1 (chặt hơn bản cũ).

### Việc cần Architect (Gemini Web) review kỹ trong `git diff`

1. **Khổ dọc vs. khổ ngang của `ComparisonReportPdf.tsx`:** Xác nhận bảng so sánh 3–4 dự án trên A4 portrait có đủ độ rộng cột khi in thực tế hay cần bổ sung prop `orientation?: "portrait" | "landscape"` cho `PdfDocumentShell.tsx` ở một chỉnh sửa nhỏ tiếp theo.
2. **Nối `test-export-contracts.mjs` vào `pnpm test`:** Do `web/package.json` nằm trong `MUST NOT TOUCH` của SPEC này, `web/scripts/test-export-contracts.mjs` hiện được chạy độc lập (`node --test scripts/test-export-contracts.mjs`, 6/6 PASS). Khuyến nghị Architect thêm lệnh này vào script `test` của `web/package.json` ở commit/SPEC kế tiếp để tự động chạy trong CI.
3. **Kiểm tra trực quan (visual smoke test) ngoài Playwright tự động:** Mở thực tế `/expert-insights/[slug]` và `/q/[code]` ở cả Light & Dark Mode để xuất thử PDF A4 (xác nhận nền `#FFFFFF`, tiếng Việt rõ nét không Thin-100, Masthead + `Trang X / Y`), bấm `Chia sẻ` Desktop kiểm tra Popover 3 tầng, và kiểm tra nút `Chia sẻ ảnh` trong Dialog `SummaryImageButton` trên trình duyệt di động.
