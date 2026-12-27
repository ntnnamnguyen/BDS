# Hồ Sơ Chung Cư

Dự án chạy hợp nhất trên một ứng dụng duy nhất tại `web/` — sử dụng **Next.js 16 App Router** thông qua **`vinext` trên Cloudflare Workers**, kết hợp:

- **Cloudflare D1 (SQLite) + Prisma**: Lưu trữ dự án, trang chi tiết block, bài viết phân tích, lead, media metadata, người dùng quản trị, phiên đăng nhập và audit log (`web/prisma/schema.prisma`).
- **Cloudflare R2**: Lưu trữ tệp ảnh và tài liệu qua binding `MEDIA_BUCKET`, phân phối qua `/api/media/[...key]` hoặc custom domain `R2_PUBLIC_BASE_URL`.
- **Cloudflare Turnstile**: Bảo vệ các biểu mẫu liên hệ và đăng ký tư vấn công khai.

Quy trình làm việc với Git nằm tại [`GITHUB.md`](GITHUB.md), các nguyên tắc phát triển bắt buộc tại [`AGENTS.md`](AGENTS.md), quy chuẩn giao diện tại [`DESIGN_SYSTEM.md`](DESIGN_SYSTEM.md) và quy chuẩn viết bài Markdown (SEO · GEO · PDF) tại [`CONTENT_GUIDELINES.md`](CONTENT_GUIDELINES.md).

## Kiến trúc tổng quan

```text
Browser -> Cloudflare Workers (vinext / Next.js App Router :3001)
             ├── src/app/        (Public SSR/SEO routes, Admin routes, Route Handlers)
             ├── src/features/   (UI Components, Server Actions, Zod Schemas)
             └── src/server/     (Domain Services, Policies, Prisma D1, R2, Turnstile)
                    ├── D1 Binding: DB (hanoi-estate-db)
                    └── R2 Binding: MEDIA_BUCKET (hanoi-estate-media)
```

## Chạy local

Từ thư mục gốc, chuyển vào `web/`:

```bash
cd web
cp .env.example .env.local
pnpm install
pnpm typecheck
pnpm dev
```

*(Sau lần khởi chạy `pnpm dev` đầu tiên tạo `.cloudflare/state`, chạy `pnpm d1:init:local` trong một terminal khác nếu muốn nạp sẵn schema & bài viết mẫu vào D1 local thay vì dùng mock fallback.)*

Ứng dụng chạy mặc định tại `http://localhost:3001`. Không commit các tệp `.env` hoặc `.env.local` chứa secret thật.

## Kiểm tra chất lượng & Triển khai

Chạy trong thư mục `web/`:

```bash
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm seo:release-check
```

Triển khai lên Cloudflare Workers:

```bash
pnpm deploy
```

## Quy tắc cốt lõi

- Tách lớp rõ ràng: UI, Server Components và Server Actions đặt tại `web/src/features/` và `web/src/app/`; nghiệp vụ, phân quyền (`ADMIN` / `EDITOR`), kiểm tra dữ liệu và truy cập Prisma D1/R2 đặt tại `web/src/server/`.
- Tương thích Cloudflare Workers: Không ghi/đọc `fs` ở runtime và không dùng thư viện yêu cầu runtime `eval` (như `next-mdx-remote`).
- Bảo mật & SEO: Mọi thao tác quản trị đều kiểm tra session/RBAC và ghi nhận `audit_logs`; dự án và bài viết chỉ được public/index khi vượt qua Quality Gate & Editorial Gate.
