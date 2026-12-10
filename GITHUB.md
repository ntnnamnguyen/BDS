# Đưa code lên GitHub

Toàn bộ dự án hợp nhất trong `web/` (Next.js App Router qua `vinext` trên Cloudflare Workers, D1, R2, Turnstile) và tài liệu đi kèm dùng chung một Git repository tại thư mục gốc `BDS`. Không tạo thêm repository Git con bên trong `web/`.

## Các file được loại trừ

- Thư viện và cache: `node_modules/`, `.pnpm-store/`, `.cache/`.
- Kết quả build & runtime cục bộ: `.next/`, `.vinext/`, `.cloudflare/`, `dist/`, `build/`, `out/`, `*.tsbuildinfo`.
- Prisma Client sinh tự động (`/web/src/generated/prisma/`) và SQLite/D1 cục bộ (`*.db`, `*.sqlite*`).
- Log, báo cáo kiểm thử, file tạm, `.codex/`, `.agents/`.
- `.env` và các biến thể (`.env.local`, `.env.production`...), khóa riêng, `.aws/`, `.ssh/`.

Vẫn commit `web/pnpm-lock.yaml`, mã nguồn, tài nguyên giao diện, cấu hình Cloudflare/Vite/Next (`cloudflare.config.ts`, `vite.config.ts`, `next.config.ts`), Prisma schema và migration SQL trong `web/prisma/`. File `web/.env.example` được phép commit nhưng chỉ chứa giá trị mẫu; tuyệt đối không điền mật khẩu, token hoặc khóa thật.

## Kiểm tra và push

Thực hiện tại thư mục gốc `BDS`:

```bash
git status --short
git add .
git diff --cached --stat
git diff --cached
git commit -m "Describe changes"
git remote -v
git branch --show-current
```

Kiểm tra kỹ nội dung đã stage trước khi commit, đặc biệt với file cấu hình và `web/.env.example`. Nếu chưa có remote `origin`, thêm URL repository:

```bash
git remote add origin https://github.com/USERNAME/REPOSITORY.git
```

Push nhánh hiện tại và thiết lập upstream:

```bash
git push -u origin HEAD
```

## File đã được Git theo dõi

`.gitignore` chỉ ngăn thêm file chưa được theo dõi. Kiểm tra các file đã được theo dõi nhưng nay khớp quy tắc ignore bằng:

```bash
git ls-files -ci --exclude-standard
```

Nếu lệnh trả về đường dẫn không nên commit, bỏ riêng đường dẫn đó khỏi index bằng `git rm --cached -- DUONG_DAN` (thêm `-r` nếu là thư mục), rồi commit thay đổi. File vẫn nằm trên máy.

Nếu một secret từng được commit, bỏ theo dõi file không xóa secret khỏi lịch sử Git; bắt buộc phải thu hồi/xoay secret đó ngay.
