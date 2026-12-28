# SPEC: Media DAM 3 Lớp — ĐÃ TÁCH THÀNH 2 PHA (`SUPERSEDED`)

> **Trạng thái:** `SUPERSEDED` *(Không thực thi trực tiếp file này)*
> **Ngày tạo:** `2026-12-28`
> **Lý do tách:** Bản gốc gộp 38 file xuyên suốt từ D1 migration `0016`, R2 storage, Usage Sync Hooks, Internal MCP đến toàn bộ Admin UI & trình biên tập. Đã được rà soát kỹ với source code thực tế (bổ sung cột `searchText`, chống rò rỉ `previewPublicId` trên R2, đối chiếu `USAGE` chuẩn `publicId` + hàm `reconcileAllMediaUsageLinks`, loại bỏ `node:crypto`, siết `isMcpToolResult`, hạ trần fallback ảnh MCP `<= 768 KB`, đồng bộ quy tắc lô 5–10 ảnh với `INTERNAL_MCP_LIMITER` 60/60s, và duyệt rõ ngoại lệ contract test `test-media-pipeline.ts`) rồi tách thành **2 SPEC nối tiếp** để kiểm soát diff sạch và an toàn.

---

## Lộ trình thực thi 2 pha

| Pha | Thư mục SPEC | Phạm vi | Quy mô `OWNS` | Trạng thái |
| :---: | :--- | :--- | :---: | :---: |
| **Pha 1/2** | `specs/2026-12-28-media-dam-core-and-mcp/spec.md` | Prisma 7 + Migration `0016` (`search_text`, `media_links`), R2 phẳng + compensation 2 object, Web Crypto SHA-256, `MediaLink` + Usage Sync Hooks + `reconcileAllMediaUsageLinks`, Upload API/Actions, Internal MCP (18 tools, `< 18_500` chars, strict `ImageContent`, lô 5–10 ảnh) | **24 file** (3 mới) | `DONE` |
| **Pha 2/2** | `specs/2026-12-28-media-dam-admin-ui-and-scope-context/spec.md` | `client-compress.ts` (`CHART_MAP` 3600px + preview 768px), `MediaScopeContext`, `MediaPickerInput` (tương thích 29 caller cũ), `MediaLibraryModal`, Admin `/admin/media` + `MediaMetadataDialog`, tích hợp Editor Dự án/Bài viết/CSBH | **17 file** (3 mới) | `DONE` |

## Thứ tự bàn giao Antigravity

1. Chạy **Pha 1** → audit `specs/2026-12-28-media-dam-core-and-mcp/report.md` → commit sạch.
2. Đổi trạng thái Pha 2 từ `BLOCKED_ON_PHASE_1` sang `READY` → chạy **Pha 2** → audit `specs/2026-12-28-media-dam-admin-ui-and-scope-context/report.md` → commit sạch.
