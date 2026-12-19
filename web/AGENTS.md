# web/AGENTS.md — Quy tắc kỹ thuật & Runtime cho ứng dụng `web/`

File này bổ sung quy tắc thực thi riêng cho `web/` (áp dụng song song với `../AGENTS.md`).

## 1. Stack & Next.js 16 trên `vinext` / Cloudflare Workers

- **Runtime**: Next.js `16.2` + React `19` chạy qua `vinext` + `Vite 8` + `@cloudflare/vite-plugin` (`workerd`, `nodejs_compat`, cấu hình tại `cloudflare.config.ts` và `vite.config.ts`).
- **Next.js 16 conventions**:
  - `params` và `searchParams` trong pages/layouts/metadata là async Promises — luôn `await`.
  - Dùng `src/proxy.ts` (export `proxy`) thay cho `middleware.ts`.
  - Nếu `node_modules/next/dist/docs/` tồn tại trên máy, tra cứu nhanh khi gặp API Next.js mới/breaking change.
- **Chuẩn Cloudflare Workers**:
  - Không dùng `node:fs` để đọc/ghi file ở runtime request/SSR (chỉ dùng trong `scripts/`).
  - Không dùng thư viện cần runtime `eval`/`new Function` (tuyệt đối không import `next-mdx-remote`; render bài viết qua `ArticleContentRenderer` + `marked`).
  - Không thêm biến BFF cũ (`API_BASE_URL`, `BACKEND_ADMIN_API_KEY`).

## 2. Dữ liệu: Cloudflare D1 (Prisma 7) & R2

- **Prisma + D1**: Schema ở `prisma/schema.prisma`, SQL migrations ở `prisma/migrations/`, client sinh vào `src/generated/prisma` (gitignored).
- Truy cập DB trong runtime luôn đi qua `getPrisma()` tại `src/server/db/prisma.ts` (bind `env.DB` với `@prisma/adapter-d1`). Không khởi tạo `new PrismaClient()` rời rạc.
- Khi thay đổi `prisma/schema.prisma`, phải tạo migration SQL tương ứng trong `prisma/migrations/` và chạy `pnpm prisma:validate` + `pnpm prisma:generate`.
- **Cloudflare R2**: Binding `MEDIA_BUCKET`, phục vụ qua `/api/media/[...key]` hoặc `R2_PUBLIC_BASE_URL`. Mọi URL ảnh preview cần guard cho file không phải ảnh (như `isPreviewableImageUrl` trong `MediaPickerInput`).

## 3. UI, Styling & Components

- **Styling**: Tailwind CSS v4 (`@theme inline` trong `src/app/globals.css`), `shadcn/ui` (`components.json`: `style: "radix-nova"`, `iconLibrary: "lucide"`).
- **Thiết kế**: Tuân thủ `../DESIGN_SYSTEM.md` và hệ token Dual-Theme **Thế Nam Advisory — Gallery Pine & Bronze (Editorial v4)** (`brand-tokens.css` ánh xạ vào `--tlc-*` trong `src/app/globals.css`, Light `#F5F3EE` / `#FFFFFF` / `#183930` / `#8E6338` mặc định + Gallery Obsidian `.dark` `#101211` / `#1E2220` / `#242927` border dịu / `#63A68D` / `#D4AE76`, font `Newsreader` nét `400`/`500` + `italic`, `Hanken Grotesk` Sentence case cho UI & giá bán, `IBM Plex Mono` chỉ dành cho cột số liệu tài chính chuyên sâu; bo góc 2 bậc `0px / 4px`, cấm `rounded-full` trên nút/tem chữ) — dùng `text-tlc-pine-on` trên `bg-tlc-pine` để giữ tương phản AA/AAA ở cả 2 chế độ, giữ tương phản nút outline (`LuxuryButton`), tránh tràn ngang trên mobile `390px` (`min-w-0` trên grid/flex children, `overflow-x-auto` cho bảng dữ liệu), không xóa cảnh báo rủi ro (`notSuitableFor`), 6 mốc pháp lý (`LegalProgressBar`), bộ lọc 4 trục (`productType`, `budget`, `minLegalMilestones`, `search`) hoặc widget Watchlist.
- **Copy Minimalism (Public UI)**: Giữ màn hình thoáng và súc tích — không viết chú thích giải thích thao tác hiển nhiên trên form/slider, không rải nhãn dẫn (`eyebrow`) thừa trên mobile, nén chú thích chuẩn mực vào ngay nhãn hoặc tối đa 1 dòng ngắn, ẩn mô tả phụ dài trên `< sm` (`hidden sm:block`) và đưa phần giải thích sâu vào tab/accordion.
- **Admin UI**: Không gắn lại route chết `/admin/settings`; giữ đầy đủ liên kết `/admin/audit`, `/admin/users` và `logoutAction` thực trong `AdminShell`.
- **Layout Primitives & Checklist 3 khung hình**: Sử dụng các primitive tại `src/components/ui/layout-primitives.tsx` (`ScrollRail`, `MetaList`, `ActionBar`, `MetricRow`) cùng utility `.metric-value` / `.scrollbar-none` trong `src/app/globals.css`. Sau mỗi thay đổi UI public, bắt buộc kiểm tra hiển thị trên 3 khung hình **`393px`** (iPhone 14 Pro), **`480px`** (Pixel 7 Pro) và **`1440px`** (Desktop) ở cả **Light Mode** và **Dark Mode (`.dark`)** (không tràn ngang, không treo dấu `·`, không bẻ đôi số liệu, dải chip và cụm nút thẳng trục).

## 4. Package Manager & Lệnh kiểm tra (`cwd: web/`)

Dùng **`pnpm`** (theo `pnpm-lock.yaml`, mặc định dev server tại `:3001`):

- Cài phụ thuộc: `pnpm install`
- Khởi tạo/seed D1 local (sau khi `pnpm dev` tạo `.cloudflare/state`): `pnpm d1:init:local`
- Kiểm tra trước khi hoàn tất:
  - `pnpm typecheck` (`prisma generate && cf workers types && tsc --noEmit`)
  - `pnpm lint` (`eslint`)
  - `pnpm test` (`node --test scripts/test-admin-contracts.mjs && tsx --test scripts/test-domain-services.ts`)
  - `pnpm build` (`vite build`, tự chạy `prebuild: prisma generate`)
  - `pnpm seo:release-check` (`node scripts/verify-seo-release.mjs`)
- Deploy: `pnpm deploy` (`vinext-cloudflare deploy`) — chỉ chạy khi người dùng yêu cầu rõ ràng.
