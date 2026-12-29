# AGENTS.md — Quy tắc chung cho dự án Hồ Sơ Chung Cư

Dự án chạy hợp nhất trên một ứng dụng duy nhất tại `web/` (**Next.js 16 App Router + React 19** chạy qua **`vinext` + Vite 8** trên **Cloudflare Workers (`workerd`)**, dùng **Cloudflare D1 + Prisma 7**, **Cloudflare R2** và **Cloudflare Turnstile**). Quy tắc kỹ thuật chi tiết của `web/` nằm ở `web/AGENTS.md`; quy trình Git ở `GITHUB.md`.

## 1. Kiến trúc & Phân lớp bắt buộc

- **Một repo gốc (`BDS`)**: Không tạo Git repo con trong `web/`.
- **Phân lớp trong `web/src/`**:
  - `src/app/`: Route công khai `(public)`, quản trị `(admin)` / `(admin-auth)`, và API Route Handlers (`/api/health`, `/api/media/[...key]`).
  - `src/features/`: UI theo miền nghiệp vụ, Zod schemas (`zod` v4), Server Actions và data adapters mỏng.
  - `src/server/`: Domain services, policies, Prisma D1 (`src/server/db/prisma.ts`), R2 storage, Turnstile, audit log.
  - `src/lib/`: RBAC (`rbac.ts`), session/access helpers, SEO (`json-ld.ts`, `metadata.ts`), analytics PII guard, mock fallback config.
  - `src/proxy.ts`: Next.js 16 proxy (thay `middleware.ts`) kiểm tra Same-Origin CSRF và phiên đăng nhập `/admin/*`.

## 2. Nguyên tắc làm việc & Tiết kiệm token

- Luôn tìm vị trí bằng công cụ tìm kiếm (`batch_search`/`grep -rn` hoặc `git grep -n`, không mặc định gọi `rg` khi chưa cài trên `PATH`) trước khi đọc file; chỉ đọc đúng dải dòng cần thiết.
- Không đọc toàn bộ file lớn hoặc thư mục `AI/` trừ khi tác vụ yêu cầu. Trả lời ngắn gọn, đi thẳng vào giải pháp và code.
- Không bịa file/API/biến môi trường; kiểm tra trực tiếp trên source hiện tại trước khi kết luận.
- **Quy ước SPEC (`specs/`)**: Các tác vụ vừa/lớn bàn giao từ Architect sang Antigravity lưu tại `specs/<YYYY-MM-DD-ten-task>/spec.md` và báo cáo nghiệm thu tại `report.md` (xem `specs/README.md` và `specs/_template/`). Bắt buộc tuân thủ `OWNS` / `MUST NOT TOUCH`, không xóa/skip assertion test; khi chạy `/swarm`, mặc định **2–4 worker code** (tối đa **4–6** cho read-only audit hoặc migrate độc lập khi đủ quota, bám tỷ lệ 1 `@verifier` / 2–4 worker để tối ưu quota và tránh xung đột file). Không chạy nhiều `pnpm build` song song trên cùng workspace (tránh ghi đè artifact `src/generated/prisma/`, `.vinext/`, `dist/`); dồn bộ build/release-check toàn cục cho bước kiểm chứng cuối bởi `@verifier` (khác model với worker).

## 3. Bảo mật, Phân quyền & Dữ liệu

- **Không hardcode secret/API key**; không commit `.env` / `.env.local` hay giá trị thật trong `web/.env.example`.
- **RBAC 2 vai trò (`ADMIN` / `EDITOR` trong `src/lib/rbac.ts`)**: Mọi Server Action / thao tác quản trị đều phải kiểm tra session + quyền và ghi `audit_logs` (che dữ liệu nhạy cảm qua `audit-redaction.ts`). `EDITOR` tuyệt đối không có quyền `*:publish`, `projects:delete_draft`, `media:force_delete`, `leads:anonymize`, `audit:read`, `users:manage`.
- **Form công khai**: Mọi luồng gửi lead/đăng ký (`submitContact`, `subscribeProjectWatchlist`) phải validate bằng Zod ở server và xác minh **Cloudflare Turnstile** (đúng `expectedAction`, ví dụ `"watchlist"`).
- **Media upload**: Tuyệt đối chặn `image/svg+xml` ở cả UI (`MediaLibraryClient`, `MediaPickerInput`) lẫn server (`media-validation.ts`).
- **Analytics & Mock**: Analytics mặc định tắt (`NEXT_PUBLIC_ANALYTICS_ENABLED=false`), chỉ gửi event trong allowlist và không chứa PII (`src/lib/analytics/events.ts`). Mock fallback chỉ chạy khi dev/D1 trống và luôn tự tắt ở production.

## 4. Thiết kế UI (Gallery Pine & Bronze — Editorial v4 · Dual-Theme)

- **Nguồn sự thật duy nhất**: `DESIGN_SYSTEM.md` (quy chuẩn Editorial v4) + `web/src/app/brand-tokens.css` ánh xạ sang 28 token ngữ nghĩa `--tlc-*` trong `web/src/app/globals.css` (đồng bộ Light-First `:root` & Dark `.dark` / `[data-theme="dark"]`, kèm OG Zalo `social-image.tsx`, ảnh PNG `summary-card.ts` và 3 mẫu PDF A4).
- **Bảng màu & Typography**:
  - **Light-First mặc định (Gallery Warm Alabaster)**: canvas `#F5F3EE`, surface `#ECE9E2`, elevated card `#FFFFFF`, border `#DED9CE`, text `#161817` / `#4F4C46` / `#66625B`, Brand Pine `#183930` (trục thẩm định/số liệu/CTA; text on Pine `#FFFFFF`), Architectural Bronze `#8E6338` / text `#6B4723` (trục trải nghiệm không gian/điểm nhấn), trạng thái tài chính trầm `#1D6E42` / `#A15C18` / `#A62639`.
  - **Dark Mode (`.dark` — Gallery Obsidian)**: canvas `#101211` (trung tính sâu, khớp bản đồ Mapbox `dark-v11`; không dùng đen thuần `#000000` và không nhuộm xanh toàn nền), surface `#171A19`, elevated card `#1E2220`, border dịu `#242927` (`border-strong` `#363D3B`), text `#F3F2EE` / `#A5AAA7` / `#848A87`, Jade Pine `#63A68D` (text on Pine `text-tlc-pine-on` `#0D1412`, tuyệt đối không đặt chữ trắng trên nền Jade Pine), Champagne Bronze `#D4AE76`, trạng thái `#57C488` / `#E2A84B` / `#E67384`.
  - **Typography & Nhịp biên tập**: `Newsreader` (`--font-heading`, dùng nét thanh `400`/`500` cho tiêu đề và `italic` cho dòng dẫn, ngày khảo sát, pull-quote) + `Hanken Grotesk` (`--font-hanken-grotesk`, chữ thường Sentence case cho toàn bộ UI/nhãn/nút/ghim giá, kèm `.metric-value` `tabular-nums` cho số liệu) + `IBM Plex Mono` (`--font-ibm-plex-mono`, **chỉ dùng cho cột số liệu tài chính chuyên sâu** như Financial Lab/bảng so sánh, không dùng cho nhãn điều hướng hay badge tiếng Việt).
  - **Hình học & Bo góc 2 bậc (`0px` / `4px`)**: `0px` (`rounded-none`) cho ảnh dự án sạch không dán tem góc, khung bản đồ, tab gạch chân, pull-quote và thanh pháp lý mảnh `2px`; `4px` (`rounded-[4px]` / `--radius: 0.25rem`) cho nút bấm, input/select đồng bộ chevron, thẻ lọc Nhu cầu (không chấm vuông kỹ thuật), card hồ sơ, ghim giá & điều khiển bản đồ, dialog/popover. **Cấm `rounded-full` trên mọi thành phần chứa chữ hoặc nút bấm** (chỉ cho phép chấm trạng thái `≤ 6px` và đầu kéo `Slider`).
- **Tránh tuyệt đối**: giao diện AI rập khuôn, pill bo tròn đại trà, cảm giác terminal/máy móc lạm dụng font Mono IN HOA, dán nhiều tem chồng lên góc ảnh `ProjectCard`, gradient tím-xanh, màu chữ `text-white` cứng trên nền `bg-tlc-pine` (phải dùng `text-tlc-pine-on`), hoặc PDF/In ấn dùng nền tối (PDF luôn render Light Mode nền `#FFFFFF` cố định).
- **Nguyên tắc ngôn từ & mật độ chữ (Copy Minimalism — Bắt buộc mọi màn hình Public)**:
  - Giao diện phải **thoáng, dễ quét, không giải thích dài dòng**; người mua chung cư tự hiểu thao tác cơ bản nên tuyệt đối không viết câu hướng dẫn hiển nhiên (*"Nhập X và Y để tính Z..."*) hay lặp lại ý đã rõ ở tiêu đề/nhãn.
  - Hạn chế tối đa nhãn dẫn (`eyebrow/kicker`) thừa trên giao diện công khai (mặc định ẩn trên Mobile); chú thích phụ nếu thật sự cần thì nén gọn tối đa 1 dòng ngắn (≤ 12 từ) hoặc gộp trực tiếp vào nhãn (ví dụ `Trả góp / tháng (≤ 40% thu nhập)`).
  - Áp dụng triết lý **"mặc định gọn — mở rộng khi cần"**: ẩn mô tả phụ dài trên Mobile (`hidden sm:block`) và đưa giả định/diễn giải sâu vào khối thu gọn (`<details>`, tab, accordion) thay vì rải chữ khắp màn hình.
- **Quy tắc bố cục bắt buộc (Intrinsic Web Design — Mọi màn hình Public)**:
  - **Không trộn vai trò trong `flex-wrap`**: Không đặt chung nhóm tương tác (chip/tab/nút) với thông tin trạng thái hoặc bộ đếm trong cùng một hàng `flex-wrap`; tách thành hàng/tầng riêng trên Mobile.
  - **Không gõ cứng dấu `·` trong `flex-wrap`**: Bắt buộc dùng `<MetaList>` từ `@/components/ui/layout-primitives` để ẩn dấu `·` trên Mobile (chỉ hiển thị từ `sm:`/`md:` trở lên) và tránh treo dấu chấm cuối dòng.
  - **Dải chip & cụm nút hành động**: Dải chip/tab/bộ lọc trên Mobile bắt buộc dùng `<ScrollRail>` (hoặc lưới `grid-cols-*` đều cột); cụm 2–4 nút hành động dùng `<ActionBar>` (kèm `actionsLayout` trên `SectionHeading`).
  - **Cặp nhãn & số liệu**: Mọi hàng `Nhãn + Số liệu/Giá tiền` phải đặt `min-w-0` ở nhãn (hoặc dùng `<MetricRow>`) và `.metric-value` (`tabular-nums whitespace-nowrap shrink-0`) ở giá trị để chống đè chữ hoặc bẻ đôi số tiền.
  - **Đề mục `<h1>` công khai**: Mọi đề mục `<h1>` công khai đứng độc lập trên 1 dòng riêng toàn chiều rộng (không chia sẻ hàng ngang với `aside`/`actions`) và ngắn gọn (≤ 28 ký tự) để luôn nằm trên đúng 1 hàng ở mọi thiết bị.
  - **Hệ thống bố cục co giãn & Copy Budget (Editorial Layout Compositions v5)**: Dùng bộ 5 khối bố cục `layout-compositions.tsx` (`CtaPanel`, `SplitPane`, `SpecGrid`, `RelatedLinksGrid`), `DataTableShell` (giữ `overflow-x-clip` cho ma trận `sticky thead` như `ComparisonTableGroups.tsx`), `ScenarioShareBar`, và tuân thủ Copy Budget tại `DESIGN_SYSTEM.md` §6.
- `shadcn/ui` dùng style `radix-nova` trên `radix-ui` (`web/components.json`); **không** tự ý migrate sang Base UI trừ khi được yêu cầu rõ ràng.

## 5. SEO, Chất lượng nội dung & Hợp đồng miền

- Trang công khai dùng semantic HTML (`<h1>` duy nhất), metadata đầy đủ (Open Graph, canonical), ảnh có `alt` và kích thước rõ ràng; serialize JSON-LD qua `serializeJsonLd` (escape `<`).
- **Quality & Editorial Gate**:
  - Dự án chỉ public/vào `sitemap.ts` khi đạt `isProjectComplete` (`src/features/projects/completeness.ts`: mô tả >= 80 ký tự, pháp lý + nguồn + ngày kiểm tra, các mốc `legalDossier` đã xác minh phải có bằng chứng, `yieldAssumptions`, `imageRightsConfirmed`, rủi ro `analysis.cons`, `analystName`, `reviewerName`, `commercialDisclosure`).
  - Bài viết chỉ `indexable` khi đạt `isPostIndexable` (`src/features/insights/editorial.ts`; bài về pháp lý/tài chính/thuế/lãi suất bắt buộc có `reviewer`) và render bằng `ArticleContentRenderer` (không dùng `next-mdx-remote`).
- **Quy chuẩn viết bài & trực quan hóa (`CONTENT_GUIDELINES.md`)**: Mọi bài viết Markdown tại `/expert-insights/[slug]` do người biên tập hoặc AI Agent soạn thảo (cổng `isPostIndexable`, bảng GFM thay `<DataTable />`, `<ChartEngine />`, sơ đồ quy trình, ảnh bản vẽ, ngân sách GEO 10.000 ký tự đầu và tương thích PDF A4) phải tuân thủ `CONTENT_GUIDELINES.md`.
- **Noindex bắt buộc**: `/admin/*` và `/projects/compare` luôn đặt `robots: { index: false }`.
- **Tab SSR**: `ProjectDetailTabs` giữ nguyên nội dung các tab trong SSR HTML (`hidden={!selected}`).
- **Block dự án**: `HERO`, `RICH_TEXT`, `RELATED_PROJECTS` là legacy không cho tạo mới; các block hợp lệ gồm `PROJECT_OVERVIEW`, `LOCATION`, `IMAGE_GALLERY`, `PRICING_TABLE`, `FACILITIES_GRID`, `FLOOR_PLAN`, `TIMELINE_PROGRESS`, `FINANCIAL_LAB`, `SALES_POLICY`. Lưu dự án nguyên tử kèm kiểm tra `contentVersion`.

## 6. Định tuyến Skills cục bộ (`.agents/skills/`)

Kích hoạt đúng skill khi tác vụ phù hợp (chỉ đọc `SKILL.md` khi cần):

| Nhóm tác vụ | Skill tương ứng |
| :--- | :--- |
| Thiết kế kiến trúc / ADR / clean code | `architecture`, `clean-code` |
| Viết test / sửa lỗi có hệ thống | `test-driven-development`, `systematic-debugging` |
| UI / a11y / `shadcn/ui` | `web-design-guidelines`, `shadcn` *(chỉ dùng `migrate-radix-to-base` khi được yêu cầu chuyển sang Base UI)* |
| SEO / JSON-LD / trang quy mô lớn | `seo-audit`, `schema`, `programmatic-seo` |
| Kiểm tra bảo mật / thiết kế agent | `vulnerability-scanner`, `autonomous-agents` |
| Thực thi SPEC (`specs/<slug>/spec.md`) / điều phối `/swarm` | `run-spec` |
| Nhập hồ sơ dự án mới từ thư mục local lên bản nháp MCP (`mcp-upload-media.mjs --manifest`) | `ingest-project-draft` |
| Viết, tối ưu SEO đánh ngách (né Ads/ông lớn) cho hồ sơ dự án (`/projects/[slug]`) | `project-seo-editorial` |

## 7. Kiểm tra bắt buộc sau khi sửa code

Chạy trong thư mục `web/` bằng `pnpm` (xem chi tiết ở `web/AGENTS.md`):

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

Với các SPEC có chỉnh sửa Public UI, chạy thêm cổng bất biến bố cục Playwright headless:

```bash
pnpm layout:check
```
