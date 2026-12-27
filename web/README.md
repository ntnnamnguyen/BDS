# Hồ Sơ Chung Cư Web (Unified Cloudflare Workers App)

Ứng dụng hợp nhất của **Hồ Sơ Chung Cư** chạy trên **Next.js 16 App Router** qua **`vinext` + `@vinext/cloudflare`** trên Cloudflare Workers, kết hợp **Cloudflare D1** (qua Prisma ORM), **Cloudflare R2** và **Cloudflare Turnstile**.

## Kiến trúc phân lớp

```text
Browser -> App Router Pages / Route Handlers (src/app/)
        -> Feature UI & Server Actions (src/features/)
        -> Domain Services, RBAC, Audit & Policies (src/server/)
        -> Cloudflare D1 (Prisma) / Cloudflare R2 / Cloudflare Turnstile
```

- `src/app/(public)`: Các trang công khai chuẩn SSR & SEO (`/`, `/projects`, `/projects/[slug]`, `/expert-insights`, `/expert-insights/[slug]`, `/analysis`, `/contact`, ...).
- `src/app/(admin)` & `src/app/(admin-auth)`: Hệ thống quản trị bảo vệ bằng cookie session `HttpOnly` + RBAC 2 vai trò (`ADMIN`, `EDITOR`) và kiểm tra CSRF tại `src/proxy.ts`.
- `src/app/api/`: Route handlers cho `/api/health` và `/api/media/[...key]` (stream media từ R2).
- `src/features/`: Component theo miền nghiệp vụ, Zod schemas và Server Actions/data adapters mỏng.
- `src/server/`: Toàn bộ domain services (`projects`, `articles`, `leads`, `media`, `auth`, `audit`, `dashboard`, `security/turnstile`, `db/prisma`).
- `prisma/`: Schema SQLite/D1 (`schema.prisma`) và SQL migrations (`prisma/migrations/`).

## Chạy local

Yêu cầu Node.js tương thích Next.js 16 / Vite 8 và `pnpm`.

```bash
cp .env.example .env.local
pnpm install
pnpm typecheck
pnpm dev
```

*(Sau khi `pnpm dev` khởi tạo `.cloudflare/state` lần đầu, có thể chạy `pnpm d1:init:local` để áp dụng SQL migrations & seed dữ liệu mẫu cho D1 local.)*

Mặc định dev server chạy tại `http://localhost:3001`.

## Vận hành D1 Migrations & Dữ liệu thật

- **Local D1:** Dùng `pnpm d1:init:local` (idempotent, tự đồng bộ bảng `d1_migrations`, hỗ trợ `--db <path>` cho kiểm thử) hoặc `pnpm d1:migrations:list:local` / `pnpm d1:migrate:local`.
- **Production D1 (`hanoi-estate-db`):** Kiểm tra trạng thái bằng `pnpm d1:migrations:list:remote`, sau đó áp dụng bằng `pnpm d1:migrate:remote`.
- **Quy tắc sinh migration mới (`pnpm d1:diff-init`):** Luôn đổi `DEFAULT []` → `DEFAULT '[]'` và `DEFAULT {}` → `DEFAULT '{}'` trước khi lưu vào `prisma/migrations/`, vì SQLite lưu `DEFAULT []` không dấu nháy thành chuỗi rỗng `''`.
- **Chuyển sang dữ liệu thật:** Đặt `API_ENABLE_MOCK_FALLBACK=false` và `NEXT_PUBLIC_UI_ENABLE_MOCKS=false` trong `.env.local`, kiểm tra `/api/health`, rồi bootstrap tài khoản `ADMIN` đầu tiên tại `/admin/login`.

### Các biến môi trường chính (`.env.example`)

- `DATABASE_URL`: Đường dẫn SQLite phục vụ Prisma CLI ở local (`file:./prisma/dev.db`); runtime Workers dùng D1 binding `DB` khai báo trong `cloudflare.config.ts`.
- `NEXT_PUBLIC_SITE_URL`: Origin canonical dùng cho metadata, `robots.txt` và `sitemap.xml` (cần nạp **trước khi `pnpm build`/`pnpm deploy`**).
- `ADMIN_BOOTSTRAP_SECRET` *(khuyến nghị)*: Mã bí mật (>= 16 ký tự) bảo vệ thao tác khởi tạo ADMIN đầu tiên qua `/admin/login` trên production (bỏ trống sẽ tắt hoàn toàn bootstrap trên web và cần seed trực tiếp vào D1).
- `ADMIN_UI_SESSION_SECRET`, `ADMIN_UI_USERNAME`, `ADMIN_UI_PASSWORD`: Chỉ dùng cho mock dev cookie hoặc chế độ chuyển tiếp `ADMIN_AUTH_MODE=basic` (không đặt `basic` ở production).
- `NEXT_PUBLIC_R2_PUBLIC_BASE_URL` *(tùy chọn)*: Custom domain công khai cho bucket R2 `hanoi-estate-media` (cần đặt biến `NEXT_PUBLIC_` lúc build; bỏ trống để dùng `/api/media/...`).
- **Bindings Cloudflare (`cloudflare.config.ts`):** Cần tạo đủ D1 `hanoi-estate-db`, R2 media `hanoi-estate-media` và R2 cache `hanoi-estate-web-response-store-cache-bodies` (khuyến nghị chạy trên Workers Paid).
- `NEXT_PUBLIC_TURNSTILE_SITE_KEY`, `TURNSTILE_SECRET_KEY`, `TURNSTILE_HOSTNAMES`: Cấu hình xác thực Cloudflare Turnstile cho form liên hệ công khai.
- `NEXT_PUBLIC_UI_ENABLE_MOCKS`, `API_ENABLE_MOCK_FALLBACK`, `API_MOCK_LEAD_RESULT`: Công tắc dữ liệu mô phỏng phục vụ phát triển khi D1 local chưa khởi tạo (luôn tự động tắt ở production).
- `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN`: Public browser token cho bản đồ Mapbox.
- `NEXT_PUBLIC_ANALYTICS_ENABLED`, `NEXT_PUBLIC_GA_MEASUREMENT_ID`: Cấu hình analytics opt-in (không chứa PII).

## Kiểm tra & Build

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm seo:release-check
```

Deploy lên Cloudflare Workers:

```bash
pnpm deploy
```
