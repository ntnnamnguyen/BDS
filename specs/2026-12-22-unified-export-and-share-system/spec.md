# SPEC: Đồng nhất Hệ thống Xuất ấn phẩm (PDF · PNG · OG) & Chuẩn hóa ExportShareBar

> **Trạng thái:** `DONE`
> **Ngày tạo:** `2026-12-22`
> **Người lập SPEC (Architect):** Gemini Web (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `/swarm` (2 đợt × 2 worker `Helium` không đụng file + 1 `@verifier` khác model `Neon`/`Carbon`)
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 393px / 480px / 1440px · Light + Dark)`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

| Thứ tự | Điều kiện của SPEC này | Khớp? |
| :---: | :--- | :---: |
| 1 | Các bước lặp lại giống hệt nhau theo danh sách (`/run-workflow`)? | Không |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc (`/boost`)? | Không |
| 3 | **Nhiều file/module tách biệt hoàn toàn, không sửa chung file (`/swarm`)?** | **Có (`/swarm` 2 đợt)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày (`/teamwork`)? | Không |
| 5 | Tính năng nhiều bước phụ thuộc tuần tự (`Orchestrator`)? | Không |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau (`Single Agent`)? | Không |

**Lý do chọn chế độ:** Công việc chạm ~25 file trải khắp 4 nhóm độc lập nhưng có ranh giới phụ thuộc rõ giữa **Đợt 1 (Core Contract & UI Primitives)** và **Đợt 2 (Migrate 4 mẫu PDF & 7 bề mặt Public + Contract Tests)**. Chia thành **2 đợt `/swarm` (mỗi đợt 2 worker `Helium`, 0 file chồng lấn)** giúp chạy song song an toàn, không xung đột artifact build, và dồn toàn bộ `pnpm typecheck / lint / test / build / seo:release-check / layout:check` về duy nhất `@verifier` (khác model) ở cuối.

---

## 2. Mục tiêu & Phạm vi

### 2.1. Vấn đề thực tế trong source & Mục tiêu (In-Scope)

Kiểm tra trực tiếp trên `web/src/` cho thấy 5 điểm lệch chuẩn cần xử lý dứt điểm:

1. **Lệch bảng màu, chuỗi thương hiệu & tiền tố tên file:**
   - Palette Light Mode và tên thương hiệu đang hardcode độc lập ở 6 file (`social-image.tsx`, `summary-card.ts`, `ArticleReportPdf.tsx`, `ComparisonReportPdf.tsx`, `QuoteSheetPdf.tsx`, `InvestmentReport.tsx`).
   - Tên file tải xuống thiếu nhất quán: `ComparisonPdfButton.tsx` L27 dùng `hanoi-estate-so-sanh-...pdf`, trong khi `DownloadPdfButton.tsx` L31 và `ProjectComparisonMatrix.tsx` L233 dùng `the-nam-...`.
2. **Lệch hình học & Typography Editorial v4 trên ấn phẩm:**
   - 4 mẫu PDF (`download-pdf.ts`) vẫn dùng font cũ `PlusJakartaSans` thay vì bộ Editorial v4 (`Newsreader` + `Hanken Grotesk` + `IBM Plex Mono`).
   - `social-image.tsx` còn dùng `borderRadius: 999` (L141) và `borderRadius: 10` (L177), trái quy chuẩn hình học `0px`/`4px` của `DESIGN_SYSTEM.md`.
   - 4 file PDF tự định nghĩa lề trang (`42` / `32` / `36` / `40`), Masthead và Colophon khác nhau.
3. **Nút chia sẻ khóa cứng vào Zalo & phân mảnh thành 2 tầng:**
   - `ZaloShareButton` và `ScenarioShareBar` gắn nhãn cứng `"Copy link Zalo"`, `"Copy Zalo"`, `"Chia sẻ kịch bản qua Zalo"` dù chỉ copy clipboard; không hỗ trợ **Web Share API** trên Mobile và không có **Popover** gọn trên Desktop.
   - `QuoteExportActions.tsx` đang tách 4 nút thành 2 tầng rời (`Lưu ảnh PNG` + `Tải PDF A4`, bên dưới là `Copy link phiếu` + `Copy lời nhắn`); `ProjectComparisonMatrix.tsx` đặt 4 nút lẫn lộn; `PostLayout.tsx` mới chỉ có nút tải PDF, chưa có nút chia sẻ gọn.
4. **Dialog lưu ảnh trên In-App Browser khóa cứng chữ Zalo:**
   - `summary-image-button.tsx` L179 đang ghi cứng *"Nhấn giữ vào ảnh bên dưới để Lưu về máy hoặc Gửi thẳng qua Zalo"*, và chưa hỗ trợ chia sẻ tệp ảnh trực tiếp qua `navigator.canShare({ files })` trên Mobile trình duyệt chuẩn.
5. **Bảo toàn tuyệt đối trải nghiệm chuyển đổi Lead:**
   - Giữ nguyên 100% thông điệp *"Chỉ gửi bảng tính & PDF qua Zalo — không gọi điện"* ở toàn bộ luồng Lead/Liên hệ; chỉ trung lập hóa luồng **Share & Export**.

#### Kết quả kỹ thuật cần đạt

- **Tầng Brand & Export Core:**
  - Tạo `web/src/lib/export/brand-contract.ts` làm **Single Source of Truth** cho:
    - Bảng màu Light Mode in ấn/ảnh/OG (`EXPORT_PALETTE` khớp tuyệt đối `DESIGN_SYSTEM.md`: `#FFFFFF`, `#F5F3EE`, `#ECE9E2`, `#DED9CE`, `#161817`, `#4F4C46`, `#66625B`, `#183930`, `#E8F0ED`, `#C4D6CE`, `#8E6338`, `#6B4723`, cùng trạng thái `safe` / `warn` / `risk`).
    - Thông tin định danh lấy từ `siteConfig` (`name`, `areaServed`, `url`, `domainLabel`), câu miễn trừ chuẩn, và helper đặt tên file thống nhất `buildExportFileName(kind, slug, ext)` (tiền tố duy nhất `the-nam-`, chuẩn hóa slug ASCII an toàn).
    - Hằng số hình học in ấn (`radiusSharp: 0`, `radiusCard: 4`).
  - Nâng cấp font PDF trong `web/public/fonts/` & `web/src/lib/pdf/download-pdf.ts`:
    - Bổ sung static TTF hỗ trợ đầy đủ tiếng Việt (tuyệt đối **không** dùng Variable Font để tránh lỗi Thin-100 trên `pdfkit`) cho:
      - `Newsreader` (tiêu đề — Regular 400 / SemiBold 600 hoặc Medium 500)
      - `Hanken Grotesk` (nội dung & nhãn — Regular 400 / SemiBold 600 / Bold 700)
      - `IBM Plex Mono` (cột số liệu tài chính — Regular 400 / Medium 500)
    - Xuất 3 hằng số `PDF_FONT_HEADING`, `PDF_FONT_BODY`, `PDF_FONT_MONO` và giữ alias `PDF_FONT_FAMILY = PDF_FONT_BODY` để bảo toàn tương thích test (`test-quotes.ts` L294).
    - Nạp font qua `${window.location.origin}/fonts/...` (fetch trình duyệt, không dùng `node:fs`), giữ nguyên `Font.registerHyphenationCallback((word) => [word])`.
  - Tạo `web/src/lib/pdf/PdfDocumentShell.tsx` khung A4 chuẩn cho cả 4 báo cáo PDF:
    - Lề thống nhất (`paddingTop: 32`, `paddingBottom: 48`, `paddingHorizontal: 36`, `backgroundColor: "#FFFFFF"` cố định bất kể Dark Mode).
    - **Masthead đầu trang:** Trái gồm tên thương hiệu (`#183930`) + nhãn loại hồ sơ (`#6B4723`, Sentence case hoặc uppercase nhẹ đồng nhất); Phải gồm ngày xuất + mã hồ sơ (nếu có); vạch ngăn `1.5pt solid #183930`.
    - **Colophon chân trang (`fixed`):** Vạch trên `0.6pt solid #DED9CE`, trái là câu miễn trừ ngắn + domain từ `brand-contract.ts`, phải là số trang `Trang X / Y`.
  - Chuẩn hóa `web/src/lib/seo/social-image.tsx` & `web/src/lib/share/summary-card.ts`:
    - Import `EXPORT_PALETTE`, tên thương hiệu, domain, footer copy từ `brand-contract.ts` (xóa palette hardcode riêng).
    - Sửa `social-image.tsx` L141 (`borderRadius: 999` → `4`) và L177 (`borderRadius: 10` → `4`) để đúng hình học Editorial v4 `0px`/`4px`. Không dùng `node:fs` trong `social-image.tsx` (`workerd` safe).

- **Tầng Share Client & UI Primitives:**
  - Tạo `web/src/lib/export/share-client.ts`:
    - `isInAppBrowser()` (phát hiện Zalo, Facebook, Instagram, TikTok, Line WebView).
    - `shouldUseNativeMobileShare()`: chỉ trả về `true` khi `matchMedia("(pointer: coarse)").matches` **và** `typeof navigator.share === "function"` **và** `!isInAppBrowser()` (tránh bật OS share sheet chậm trên macOS Safari / Windows Edge Desktop và tránh lỗi WebView Zalo/FB).
    - `canShareImageFile(file: File)`: kiểm tra `navigator.canShare?.({ files: [file] }) && !isInAppBrowser()`.
    - `resolveShareUrl(path?: string)`: resolve path tương đối thành URL tuyệt đối, thêm helper `formatDisplayUrl(url)` bỏ `https://` để hiện gọn 1 dòng trong Popover.
    - `executeNativeShare({ title, text, url })`: gọi `navigator.share`, đảm bảo `text` không lặp `url` ở cuối; bắt riêng `AbortError` trả về `{ status: "aborted" }` (im lặng, không hiện toast lỗi).
    - `copyTextWithFallback(text)`: Clipboard API + fallback `textarea` + `execCommand("copy")`.
  - Tạo `web/src/components/ui/popover.tsx` bọc `Popover` từ `radix-ui` (`^1.4.3`, style `radix-nova`, nền `bg-tlc-elevated`, viền `border-tlc-border`, `rounded-[4px]`, bóng nhẹ Editorial, hỗ trợ Dark Mode & phím `Esc`/`Tab`).
  - Tạo `web/src/components/ui/share-button.tsx` (nút chia sẻ trung lập dùng độc lập hoặc bên trong `ExportShareBar`):
    - Hỗ trợ `display?: "button" | "icon"`:
      - `"button"` (mặc định): Icon `Share2` + nhãn ngắn `<= 16` ký tự (mặc định `"Chia sẻ"`).
      - `"icon"`: nút vuông `36×36px` (`h-9 w-9`) chỉ icon `Share2` kèm `Tooltip` + `aria-label="Chia sẻ"`, dùng cho vị trí phụ hẹp (`PostLayout.tsx`, `ProjectHeaderSection.tsx` mobile nếu cần).
    - Hành vi theo môi trường:
      - Mobile trình duyệt chuẩn (`shouldUseNativeMobileShare()`): bấm trigger gọi `executeNativeShare`, nếu lỗi không phải `AbortError` tự mở Popover fallback.
      - Desktop (`pointer: fine`) & Mobile In-App Browser (`isInAppBrowser()`): bấm trigger mở `Popover` (`align="end"`, `sideOffset={6}`, rộng `w-[280px]`):
        1. Dòng xem trước URL rút gọn (1 dòng `truncate`, `border-b border-tlc-border`).
        2. Nút `Sao chép liên kết` (`Link2` → `Check` màu `text-tlc-pine` trong `1.8s` + toast *"Đã sao chép liên kết."*).
        3. Nút `Sao chép tóm tắt kèm link` *(chỉ hiển thị khi truyền `buildSummaryText`)* (`FileText` → `Check` + toast *"Đã sao chép nội dung tóm tắt kèm liên kết."*).
        4. `Separator` + nút `Chia sẻ qua thiết bị...` *(chỉ hiện trên Desktop khi `navigator.share` khả dụng và `!isInAppBrowser()`)*.
      - Sau khi copy thành công bằng chuột, giữ trạng thái `Check` ~`450ms` rồi đóng Popover.
  - Tạo `web/src/components/ui/export-share-bar.tsx`:
    - Hợp nhất tối đa 3 hành động trên 1 khối `ActionBar` + `@container/share`:
      1. `Tải PDF` (`variant="primary"`, `bg-tlc-pine text-tlc-pine-on`, icon `FileDown` / `LoaderCircle`) — hoặc slot `pdfAction` tùy chọn.
      2. `Lưu ảnh` (`variant="outline"`, icon `ImageDown`) — render `SummaryImageButton`.
      3. `Chia sẻ` (`variant="subtle"` khi 3 nút, `variant="outline"` khi 2 nút, icon `Share2`) — render `ShareButton`.
    - Responsive: 3 nút dùng `mobileLayout="grid-2" fullWidthFirst` (`Tải PDF` trọn hàng 1, `Lưu ảnh` + `Chia sẻ` chia đôi hàng 2); 2 nút dùng `mobileLayout="grid-2"` chia đôi 1 hàng; Desktop 1 hàng ngang gọn.
    - Toàn bộ nhãn nút mặc định `<= 16` ký tự (`"Tải PDF"`, `"Lưu ảnh"`, `"Chia sẻ"`).
  - Nâng cấp `web/src/components/ui/summary-image-button.tsx`:
    - Đổi câu dẫn Dialog In-App Browser L179 sang trung lập: *"Nhấn giữ vào ảnh bên dưới để lưu về máy hoặc chia sẻ."*
    - Bổ sung nút `Chia sẻ ảnh` trong Dialog xem trước ảnh khi `canShareImageFile` trả về `true`.

- **Tầng Migrate 4 mẫu PDF & 7 bề mặt Public:**
  - Migrate cả **4 mẫu PDF** sang `PdfDocumentShell` + `brand-contract.ts` + bộ font Editorial v4 (`Newsreader` / `Hanken Grotesk` / `IBM Plex Mono`):
    1. `ArticleReportPdf.tsx`
    2. `ComparisonReportPdf.tsx`
    3. `QuoteSheetPdf.tsx`
    4. `InvestmentReport.tsx`
  - Chuẩn hóa tên file tải xuống qua `buildExportFileName` ở `ComparisonPdfButton.tsx`, `DownloadPdfButton.tsx`, `LazyReportDownloadButton.tsx`, `quote-export.ts`, `ProjectComparisonMatrix.tsx`.
  - Migrate cả **7 bề mặt Public** sang `ExportShareBar` / `ShareButton`:
    1. `QuoteExportActions.tsx` — Gộp 2 tầng 4 nút thành 1 khối `ExportShareBar` (PDF + Ảnh + Chia sẻ).
    2. `ForwardCalculatorPanel.tsx` — Migrate `ScenarioShareBar` sang `ExportShareBar` với heading trung lập `"Chia sẻ kịch bản"`.
    3. `ReverseBudgetPanel.tsx` — Migrate `ScenarioShareBar` sang `ExportShareBar` (Ảnh + Chia sẻ) với heading trung lập `"Chia sẻ bài toán"`, giữ nguyên tầng 2 tách riêng `PrivateContactFormClient`.
    4. `FinancialLabResultsPanel.tsx` — Migrate `ScenarioShareBar` sang `ExportShareBar` (Ảnh + Chia sẻ) với heading trung lập `"Chia sẻ kịch bản"`.
    5. `ProjectComparisonMatrix.tsx` — Thay cụm `ZaloShareButton` + `SummaryImageButton` + `ComparisonPdfButton` bằng `ExportShareBar` (PDF + Ảnh + Chia sẻ) bên cạnh nút `Danh mục`.
    6. `ProjectHeaderSection.tsx` — Thay `<ZaloShareButton label="Copy Zalo" ... />` (L377) bằng `<ShareButton label="Chia sẻ" ... />` gọn, đồng bộ chiều cao `h-9 sm:h-10`.
    7. `PostLayout.tsx` — Kết hợp `DownloadPdfButton` với `ShareButton` (`display="icon"` hoặc nút gọn) trên thanh điều hướng bài viết, không làm tràn hàng breadcrumb ở `393px`.
  - Cập nhật `scenario-share-bar.tsx` và `zalo-share-button.tsx`: giữ file mỏng chuyển tiếp (deprecated alias) hoặc dọn sạch sau khi xác nhận không còn điểm import nào ngoài test tương thích. Giữ nguyên tên hàm `buildFinancialLabZaloSummary` và `buildQuoteZaloMessage` làm alias tương thích ngược (bổ sung alias trung lập `buildFinancialLabShareSummary`, `buildQuoteShareSummary`) để không làm gãy unit test nghiệp vụ trong `test-domain-services.ts` và `test-quotes.ts`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- **KHÔNG chỉnh sửa luồng Lead/Tư vấn Zalo:** Giữ nguyên toàn bộ `ContactChannelSelector.tsx`, `BudgetAlertCard.tsx`, `ContactPageClient.tsx`, `PrivateContactFormClient.tsx`, `leads/actions.ts`, `FooterCtaBanner.tsx`, `/contact`, `/privacy`, `/admin/leads/[id]`.
- **KHÔNG đổi kiến trúc render server:** Không thêm Puppeteer/Playwright/headless Chrome phía server để xuất PDF/PNG; giữ nguyên `@react-pdf/renderer` (client), Canvas 2D (`summary-card.ts`), và `next/og` (`ImageResponse`).
- **KHÔNG cài thêm thư viện ngoài** (`web/package.json` & `web/pnpm-lock.yaml` giữ nguyên — đã có sẵn `radix-ui ^1.4.3`, `lucide-react`, `sonner`, `@react-pdf/renderer`).
- **KHÔNG đổi `hanoiestate.vn`**, không sửa Prisma schema, D1, RBAC, proxy, hay chuyển `shadcn/ui` sang Base UI.

---

## 3. Ràng buộc dự án BDS áp dụng cho SPEC này

- [x] **Runtime Cloudflare Workers (`workerd`):** Không dùng `node:fs` trong `social-image.tsx` hay bất kỳ route/SSR nào; `download-pdf.ts` fetch static TTF từ `window.location.origin`; không import `@/server/` vào Client Component.
- [ ] **D1 & Prisma 7:** Không thay đổi schema hay truy vấn DB.
- [ ] **Bảo mật & RBAC:** Không thay đổi auth, RBAC, Turnstile, upload media.
- [x] **UI Editorial v4 & Layout v5 (Gallery Pine & Bronze · Dual-Theme):** Tuân thủ `DESIGN_SYSTEM.md` §1–§6 + token `--tlc-*`; dùng `text-tlc-pine-on` trên `bg-tlc-pine` (cấm `text-white` cứng); bo góc chỉ `0px`/`4px` (cấm `rounded-full` trên nút/tem chữ kể cả trong `social-image.tsx`); `Copy Minimalism` & Copy Budget (`<= 16` ký tự cho nút ngang `grid-2` ở `393px`); dùng `ActionBar`, `.metric-value`; mọi PDF luôn render nền `#FFFFFF` bất kể Dark Mode.
- [x] **SEO & Editorial Gate:** Bảo toàn `/api/og`, `opengraph-image.tsx`, `twitter-image.tsx`, `robots: { index: false }` trên `/projects/compare`, và không dùng `PDFDownloadLink` trong các nút tải PDF.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** Thực thi theo **2 đợt tuần tự**, mỗi đợt chạy song song **2 worker `Helium`** có `0` file chồng lấn. Worker chỉ chạy check nhẹ cục bộ (`eslint <file>` nếu cần); **cấm chạy `pnpm build` / `pnpm typecheck` song song trên cùng workspace** — dồn toàn bộ chuỗi nghiệm thu cuối cho `@verifier` (model khác `Helium`).

### ĐỢT 1 (Song song — 0 file dùng chung)

#### Lane 1 — `@export-brand-core` (Worker Helium #1)
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/public/fonts/` *(thêm static TTF tiếng Việt cho `Newsreader`, `Hanken Grotesk`, `IBM Plex Mono`)*
  - `web/src/lib/export/brand-contract.ts` *(mới)*
  - `web/src/lib/pdf/download-pdf.ts`
  - `web/src/lib/pdf/PdfDocumentShell.tsx` *(mới)*
  - `web/src/lib/seo/social-image.tsx`
  - `web/src/lib/share/summary-card.ts`
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 2, Lane 3, Lane 4 và mọi file ngoài danh sách `OWNS`.
  - `web/package.json`, `web/pnpm-lock.yaml`.
- **DONE MEANS:**
  - `brand-contract.ts` xuất đầy đủ `EXPORT_PALETTE`, `EXPORT_BRAND`, `EXPORT_RADIUS`, `buildExportFileName(kind, slug, ext)`.
  - `download-pdf.ts` đăng ký đủ static TTF tiếng Việt cho `PDF_FONT_HEADING` (`Newsreader`), `PDF_FONT_BODY` (`Hanken Grotesk`), `PDF_FONT_MONO` (`IBM Plex Mono`), giữ alias `PDF_FONT_FAMILY = PDF_FONT_BODY`, không dùng Variable Font.
  - `PdfDocumentShell.tsx` cung cấp khung A4 thống nhất (Masthead + Colophon có số trang + nền `#FFFFFF` cố định).
  - `social-image.tsx` và `summary-card.ts` dùng chung `EXPORT_PALETTE` & `EXPORT_BRAND`; `social-image.tsx` không còn `borderRadius: 999` hay `borderRadius: 10`, không dùng `node:fs`.
  - Báo cáo `[done]` gửi Coordinator/`@verifier` kèm `repo-relative paths` và `1-based line numbers`.

#### Lane 2 — `@share-ui-primitives` (Worker Helium #2)
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/src/lib/export/share-client.ts` *(mới)*
  - `web/src/components/ui/popover.tsx` *(mới)*
  - `web/src/components/ui/share-button.tsx` *(mới)*
  - `web/src/components/ui/export-share-bar.tsx` *(mới)*
  - `web/src/components/ui/summary-image-button.tsx`
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 1, Lane 3, Lane 4 và mọi file ngoài danh sách `OWNS`.
  - `web/package.json`, `web/pnpm-lock.yaml`.
  - **Không sửa** `scenario-share-bar.tsx` hay `zalo-share-button.tsx` ở Đợt 1 (để Lane 4 xử lý đồng bộ khi migrate).
- **DONE MEANS:**
  - `share-client.ts` xử lý đủ 4 nhánh môi trường (Mobile native share với `pointer: coarse` & `!isInAppBrowser()`, Mobile In-App Browser fallback, Desktop Popover, `AbortError` im lặng, `copyTextWithFallback`, `canShareImageFile`).
  - `popover.tsx` bọc `Popover` từ `radix-ui` theo style `radix-nova` (`rounded-[4px]`, `bg-tlc-elevated`, `border-tlc-border`).
  - `share-button.tsx` hỗ trợ `display="button" | "icon"`, Popover 3 tầng (URL preview 1 dòng, Copy link, Copy tóm tắt kèm link nếu có, nút phụ `Chia sẻ qua thiết bị...` trên Desktop hỗ trợ `navigator.share`), toàn bộ nhãn & toast trung lập (0 chữ `"Zalo"`).
  - `export-share-bar.tsx` bọc `ActionBar` với `@container/share`, tự xử lý layout 2 nút (`grid-2`) và 3 nút (`grid-2` + `fullWidthFirst`), nhãn `<= 16` ký tự, 0 hit `text-white` / `bg-white` / `rounded-full`.
  - `summary-image-button.tsx` bỏ chữ `"Zalo"` trong Dialog In-App Browser và hỗ trợ nút `Chia sẻ ảnh` khi `canShareImageFile` khả dụng.
  - Báo cáo `[done]` kèm `repo-relative paths` và `1-based line numbers`.

---

### ĐỢT 2 (Song song — chỉ chạy sau khi Đợt 1 xong, 0 file dùng chung)

#### Lane 3 — `@pdf-templates` (Worker Helium #3)
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/src/features/insights/mdx/components/ArticleReportPdf.tsx`
  - `web/src/features/projects/components/ComparisonReportPdf.tsx`
  - `web/src/features/quotes/components/QuoteSheetPdf.tsx`
  - `web/src/features/investment/components/InvestmentReport.tsx`
  - `web/src/features/projects/components/ComparisonPdfButton.tsx`
  - `web/src/features/insights/mdx/components/DownloadPdfButton.tsx`
  - `web/src/features/investment/components/LazyReportDownloadButton.tsx`
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 1, Lane 2, Lane 4 và mọi file ngoài danh sách `OWNS`.
  - Không đổi sang `PDFDownloadLink` (bảo toàn dynamic import + `downloadReactPdfDocument`).
- **DONE MEANS:**
  - Cả 4 mẫu PDF bọc bằng `PdfDocumentShell`, dùng `EXPORT_PALETTE` từ `brand-contract.ts`, tiêu đề dùng `PDF_FONT_HEADING`, nội dung dùng `PDF_FONT_BODY`, cột số liệu tài chính chuyên sâu dùng `PDF_FONT_MONO`.
  - `QuoteSheetPdf.tsx` vẫn tham chiếu `PDF_FONT_FAMILY` hoặc hằng từ `download-pdf.ts` và giữ nguyên toàn bộ trường dữ liệu bảng tính/pháp lý.
  - `ComparisonPdfButton.tsx`, `DownloadPdfButton.tsx`, `LazyReportDownloadButton.tsx` đồng bộ tên file qua `buildExportFileName` (hết tiền tố `hanoi-estate-`), đồng bộ nút dùng `LuxuryButton`, giữ nguyên `downloadReactPdfDocument` và analytics event.
  - Báo cáo `[done]` kèm `repo-relative paths` và `1-based line numbers`.

#### Lane 4 — `@public-share-migrate` (Worker Helium #4)
- **OWNS (chỉ được sửa/tạo các file sau):**
  - `web/src/features/quotes/components/QuoteExportActions.tsx`
  - `web/src/features/quotes/quote-export.ts`
  - `web/src/features/investment/components/ForwardCalculatorPanel.tsx`
  - `web/src/features/investment/components/ReverseBudgetPanel.tsx`
  - `web/src/features/investment/share-params.ts`
  - `web/src/features/investment/share-payloads.ts`
  - `web/src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx`
  - `web/src/features/projects/components/ProjectComparisonMatrix.tsx`
  - `web/src/features/projects/components/detail/ProjectHeaderSection.tsx`
  - `web/src/features/insights/components/PostLayout.tsx`
  - `web/src/components/ui/scenario-share-bar.tsx` *(wrapper deprecated mỏng hoặc dọn sạch nếu không còn import)*
  - `web/src/components/ui/zalo-share-button.tsx` *(wrapper deprecated mỏng hoặc dọn sạch nếu không còn import)*
  - `web/scripts/test-admin-contracts.mjs`
  - `web/scripts/test-layout-contracts.mjs`
  - `web/scripts/test-quotes.ts`
  - `web/scripts/test-export-contracts.mjs` *(mới — kiểm tra hợp đồng thống nhất Export/Share)*
- **MUST NOT TOUCH:**
  - Toàn bộ file của Lane 1, Lane 2, Lane 3.
  - Toàn bộ luồng Lead (`features/leads/*`, `FooterCtaBanner.tsx`, `/contact`, `/privacy`, `/admin/*`).
  - `web/scripts/test-domain-services.ts` *(bảo toàn 100% test nghiệp vụ cũ bằng cách giữ alias `buildFinancialLabZaloSummary`)*.
- **DONE MEANS:**
  - Cả 7 bề mặt Public sử dụng `ExportShareBar` / `ShareButton` với nhãn & heading trung lập (0 chữ `"Zalo"` trong luồng Share/Export; không chạm chữ `"Zalo"` ở luồng Lead).
  - `QuoteExportActions.tsx` gộp gọn 2 tầng thành 1 khối `ExportShareBar` (PDF + Ảnh + Chia sẻ), bảo toàn `"use client"`, `downloadReactPdfDocument`, `import("./QuoteSheetPdf")`, `0` hit `text-white` / `bg-white` / `rounded-full` / `@/server/`.
  - `ProjectComparisonMatrix.tsx` đồng bộ tên file PNG qua `buildExportFileName` và dùng `ExportShareBar` / `ShareButton`.
  - `PostLayout.tsx` bổ sung `ShareButton` gọn bên cạnh `DownloadPdfButton`, không tràn ngang trên `393px`.
  - Cập nhật **1-đổi-1 bằng assertion tương đương hoặc chặt hơn** cho các contract test bị thay thế chủ đích trong `test-admin-contracts.mjs`, `test-layout-contracts.mjs`, `test-quotes.ts` (chi tiết ở Mục 5 & 6), và bổ sung `web/scripts/test-export-contracts.mjs`.
  - Báo cáo `[done]` kèm `repo-relative paths` và `1-based line numbers`.

---

### Verifier Lane — `@verifier` (Bắt buộc chạy model KHÁC với worker: Neon hoặc Carbon)
- **OWNS:** Chỉ đọc code/diff, chạy bộ kiểm chứng, viết báo cáo vào `specs/2026-12-22-unified-export-and-share-system/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Đối chiếu 100% file trong `git status --short` với `OWNS` / `MUST NOT TOUCH` (đặc biệt kiểm tra `git diff` không chạm bất kỳ file nào trong `web/src/features/leads/` hay `FooterCtaBanner.tsx`).
  - Chạy trọn bộ lệnh kiểm chứng ở Mục 5 (chỉ chạy 1 lần ở bước cuối) và đối chiếu Checklist ở Mục 6.
  - Nếu có bất kỳ sai lệch hoặc lỗi nào → gửi `reject` trực tiếp cho đúng lane sở hữu file, chỉ ký `PASS` khi mọi gate xanh hoàn toàn.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check && pnpm layout:check
```

### Kiểm tra bổ sung bắt buộc
- **Tìm kiếm trong shell:** Dùng `git grep -n` hoặc `grep -rn` (không dùng `rg`).
- [x] **UI Public đổi (`pnpm layout:check`):** Đạt `60/60 combos passed` (`LAYOUT_INVARIANTS_OK`), 0 overflow ngang, 0 lỗi runtime/hydration trên `393px / 480px / 1440px` × Light & Dark.
- [x] **Test hợp đồng xuất & chia sẻ mới (`web/scripts/test-export-contracts.mjs` — nối vào lệnh kiểm chứng hoặc chạy cùng `node --test scripts/test-export-contracts.mjs`):**
  1. `brand-contract.ts` là nguồn duy nhất: `social-image.tsx`, `summary-card.ts`, `PdfDocumentShell.tsx` và 4 file PDF đều import từ `brand-contract.ts`, không còn `borderRadius: 999` / `borderRadius: 10` trong `social-image.tsx`.
  2. `download-pdf.ts` đăng ký đủ 3 họ font Editorial v4 static TTF (không dùng Variable Font `.ttf`) và toàn bộ file font khai báo đều tồn tại thật trong `web/public/fonts/`.
  3. 4 mẫu PDF (`ArticleReportPdf`, `ComparisonReportPdf`, `QuoteSheetPdf`, `InvestmentReport`) đều dùng `PdfDocumentShell`; 3 nút PDF (`ComparisonPdfButton`, `DownloadPdfButton`, `LazyReportDownloadButton`) không dùng `PDFDownloadLink` và dùng `buildExportFileName` (0 hit `hanoi-estate-`).
  4. `share-client.ts` kiểm tra `(pointer: coarse)` + `!isInAppBrowser()` trước khi gọi `navigator.share` và xử lý im lặng `AbortError`.
  5. 7 bề mặt Public (`QuoteExportActions`, `ForwardCalculatorPanel`, `ReverseBudgetPanel`, `FinancialLabResultsPanel`, `ProjectComparisonMatrix`, `ProjectHeaderSection`, `PostLayout`) đều dùng `ExportShareBar` hoặc `ShareButton`, không còn nhãn/toast `"Zalo"` trong thành phần chia sẻ & `summary-image-button.tsx`.
  6. Regression check: `ContactChannelSelector.tsx`, `BudgetAlertCard.tsx`, `FooterCtaBanner.tsx` vẫn giữ nguyên tùy chọn Zalo ở luồng Lead.
- [x] **Kiểm tra trực quan (khuyến nghị sau khi build xanh):**
  - Xuất thử 1 PDF bất kỳ khi web đang ở Dark Mode → nền trang phải `#FFFFFF`, tiếng Việt có dấu rõ nét không bị mỏng Thin-100, có đủ Masthead + số trang ở Colophon.
  - Bấm nút `Chia sẻ` trên Desktop (Light & Dark) → mở Popover gọn 3 tầng, `Sao chép liên kết` & `Sao chép tóm tắt kèm link` hiện `Check` + toast trung lập.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case, không giảm tổng số lượng test. **Ngoại lệ nâng cấp hợp đồng có chủ đích (được SPEC phê duyệt):** Các assertion cũ đang khóa cứng tên `ScenarioShareBar` / `ZaloShareButton` / `"Copy link Zalo"` / `"Chia sẻ kịch bản qua Zalo"` trong `test-admin-contracts.mjs` (L729–768, L938–952, L1020–1076), `test-layout-contracts.mjs` (L167–202) và `test-quotes.ts` (L288) **chỉ được thay 1-đổi-1 bằng assertion tương đương hoặc chặt hơn** kiểm tra `ExportShareBar` / `ShareButton` / `Popover` / nhãn trung lập `<= 16` ký tự / 0 chữ `"Zalo"` ở luồng Share. Mọi assertion bảo vệ kiến trúc khác (`downloadReactPdfDocument`, cấm `PDFDownloadLink`, `CtaPanel`, `DataTableShell`, `test-domain-services.ts`) phải giữ nguyên 100%.
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay bỏ file khỏi `pnpm test`.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không stub `shouldUseNativeMobileShare` hay `buildExportFileName` bằng giá trị giả.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Toàn bộ file trong `git status --short` phải nằm trong danh sách `OWNS` (hoặc `specs/2026-12-22-unified-export-and-share-system/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi đường dẫn, số dòng và log lệnh trong `report.md` đều đối chiếu được từ file thật và lần chạy thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã kết nối WSL Ubuntu và mở `/home/namnt/CodeSpace/bds/BDS`):

```text
/swarm Đọc và thực thi SPEC tại specs/2026-12-22-unified-export-and-share-system/spec.md theo quy trình của skill run-spec.
Thực thi theo đúng 2 đợt (Đợt 1: Lane 1 @export-brand-core + Lane 2 @share-ui-primitives chạy song song; sau khi xong Đợt 1 mới chạy song song Đợt 2: Lane 3 @pdf-templates + Lane 4 @public-share-migrate) với workers Helium và giữ báo cáo [done] ngắn gọn kèm repo-relative paths + 1-based line numbers.
Tuyệt đối tuân thủ OWNS / MUST NOT TOUCH (không đụng luồng Lead/Zalo tư vấn, không sửa package.json).
Pin @verifier chạy trên model KHÁC với workers (Neon hoặc Carbon), chỉ đọc diff, kiểm tra chống xóa/làm yếu assertion theo Mục 6, chạy duy nhất 1 lần toàn bộ chuỗi kiểm tra trong web/ (pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check && pnpm layout:check và node --test scripts/test-export-contracts.mjs), và chỉ ký PASS sau khi ghi đầy đủ báo cáo vào specs/2026-12-22-unified-export-and-share-system/report.md.
```
