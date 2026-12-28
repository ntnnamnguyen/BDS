# EXECUTION REPORT: Shared Mapbox Engine, Vector-First Default, WebGL POI Layers & Hybrid Semantic Zoom

> **SPEC nguồn:** `specs/2026-12-28-mapbox-semantic-zoom-and-poi-layers/spec.md`
> **Ngày hoàn tất:** `2026-12-28 23:48`
> **Chế độ đã chạy:** `Orchestrator (Neon + Helium)`
> **Model thực tế đã dùng:**
> - Coordinator / Executor: `Orchestrator (Neon planner + Helium executor)`
> - Verifier (`@verifier`): `N/A (chạy đơn luồng Orchestrator theo Mục 1; chờ review chéo nếu cần)`
> **Kết luận tổng thể:** `PASS`

---

## 1. Danh sách file đã thay đổi (đối chiếu với `OWNS`)

*(Số dòng đo thực tế bằng `wc -l` cho file mới/sửa và `git diff -U0` cho dải dòng thay đổi)*

| File (`repo-relative`) | Lane sở hữu | Dòng thay đổi (`1-based`) | Tóm tắt thay đổi | Hợp lệ `OWNS`? |
| :--- | :--- | :--- | :--- | :---: |
| `web/src/lib/mapbox/types.ts` *(mới)* | `@mapbox-engine` | `L1-L58` (`58` dòng) | Tập trung toàn bộ type Mapbox dùng chung (`MapSurfaceMode`, `MapStyleMode`, `MapboxStyleKey`, `MapDashedLineIds`, `MapDashedLinePaint`, `MapLayerInteractionHandlers`, `UpsertMapLayerSpec`) | `Có` |
| `web/src/lib/mapbox/styles.ts` *(mới)* | `@mapbox-engine` | `L1-L69` (`69` dòng) | Single source of truth cho `MAPBOX_STYLE_URLS`, `DEFAULT_MAP_STYLE_MODE = "theme"`, `resolveMapStyleKey`, `resolveMapStyleUrl`, `resolveMapSurface`, `getSurfaceLabelPaint` (re-export `type MapboxStyleKey`) | `Có` |
| `web/src/lib/mapbox/camera.ts` *(mới)* | `@mapbox-engine` | `L1-L119` (`119` dòng) | `DEFAULT_MAP_MIN_ZOOM`, `DEFAULT_MAP_MAX_ZOOM`, `getMapMotionDuration`, `computeStepZoom`, `fitCoordinatesBounds` | `Có` |
| `web/src/lib/mapbox/layer-engine.ts` *(mới)* | `@mapbox-engine` | `L1-L174` (`174` dòng) | Cổng ghi WebGL layer duy nhất: `upsertGeoJsonSource`, `upsertMapLayer`, `syncDashedLineLayer`, `bindLayerInteractions` | `Có` |
| `web/src/lib/mapbox/use-mapbox-engine.ts` *(mới)* | `@mapbox-engine` | `L1-L318` (`318` dòng) | `getPublicMapboxToken`, `useMapSurfaceTheme` (`useTheme` + `useSyncExternalStore` MutationObserver cho `<html class="dark">` / `data-theme="dark"`), `useMapboxEngine` (vòng đời `style.load` duy nhất qua `onStyleReady`) | `Có` |
| `web/src/components/map/MapboxCanvas.tsx` *(mới)* | `@mapbox-engine` | `L1-L100` (`100` dòng) | Viewport container dùng chung với `useHasMounted()`, `getPublicMapboxToken()`, `useMapboxEngine`, và prop `onStyleReady` | `Có` |
| `web/src/features/pois/map-layers.ts` *(mới)* | `@mapbox-engine` | `L1-L443` (`443` dòng) | POI Domain Adapter: Admin `PEER_POIS_*` / `syncPoiCollectionLayers` + Public `LOCATION_POIS_*` / `buildLocationPoiGeoJsonCollection` / `syncLocationPoiLayers` với Semantic Zoom 3 tầng (`< 12.8`, `12.8–14.5`, `>= 14.5`) và hiện `name · distanceLabel` ngay trên nhãn WebGL phẳng khi POI được hover/chọn | `Có` |
| `web/src/features/projects/components/map/useMapboxMap.ts` | `@mapbox-engine` | `L1-L15` (`-226/+15`) | Thin compatibility shim chỉ re-export từ `@/lib/mapbox/*` | `Có` |
| `web/src/features/projects/components/map/MapboxViewport.tsx` | `@mapbox-engine` | `L1-L4` (`-93/+4`) | Thin compatibility shim re-export `MapboxCanvas as MapboxViewport` | `Có` |
| `web/src/app/(admin)/admin/pois/_components/poi-map-layers.ts` | `@mapbox-engine` | `L1-L122` (`-171/+10`) | Thin shim re-export Admin POI layers từ `@/features/pois/map-layers`, giữ nguyên `parseCoordinatePairInput` & `parseBulkPoiImportJson` | `Có` |
| `web/src/app/(admin)/admin/pois/_components/PoiOverviewMap.tsx` | `@mapbox-engine` | `L6-L330` (`334` dòng) | Chuyển sang `MapboxCanvas`, `DEFAULT_MAP_STYLE_MODE` (`"theme"`), `useMapSurfaceTheme`, `onStyleReady`, `bindLayerInteractions`, `fitCoordinatesBounds` | `Có` |
| `web/src/app/(admin)/admin/pois/_components/PoiCoordinatePickerMap.tsx` | `@mapbox-engine` | `L17-L483` (`627` dòng) | Chuyển sang `MapboxCanvas`, `DEFAULT_MAP_STYLE_MODE` (`"theme"`), `useMapSurfaceTheme`, `onStyleReady`, `syncDashedLineLayer` | `Có` |
| `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-defaults.ts` | `@mapbox-engine` | `L166` (`1` dòng đổi) | Đổi fallback `LOCATION` `mapConfig.style` từ `"luxury-dark"` sang `"minimal-light"` | `Có` |
| `web/src/features/projects/location.ts` | `@mapbox-engine` | `L9-L15`, `L38`, `L180-L194` (`334` dòng) | Re-export `MAPBOX_STYLE_URLS`/`MapboxStyleKey` từ `@/lib/mapbox/styles`; cập nhật `formatCompactPricePill` ưu tiên `/m²` cho `APARTMENT`, giữ tổng `tỷ` cho `LOW_RISE` | `Có` |
| `web/src/features/projects/components/map/map-markers.ts` | `@mapbox-engine` | `L2-L165` (`247` dòng) | Re-export `getMotionDuration`/`getMapStyleUrl`/`MapStyleMode`; thêm Hybrid Semantic Zoom WebGL layer (`PROJECT_NAME_MIN_ZOOM = 13.2`, `buildProjectNamesGeoJsonCollection`, `syncProjectNameSymbolLayer`) | `Có` |
| `web/src/features/projects/components/ProjectMapLocator.tsx` | `@mapbox-engine` | `L2-L568` (`570` dòng) | Chuyển sang `MapboxCanvas`, `DEFAULT_MAP_STYLE_MODE`, `useMapSurfaceTheme`, `onStyleReady`, `fitCoordinatesBounds`, `computeStepZoom`, `syncProjectNameSymbolLayer`; giữ nguyên `split: "h-[360px] lg:h-full lg:min-h-[340px]"` | `Có` |
| `web/src/features/projects/blocks/location/useLocationMapbox.ts` | `@mapbox-engine` | `L1-L954` (`954` dòng) | Dùng `DEFAULT_MAP_STYLE_MODE` + `useMapSurfaceTheme`, thay DOM SVG POI rời bằng `syncLocationPoiLayers` + `bindLayerInteractions` (đã bỏ `mapboxgl.Popup` nổi cho POI để tránh đè lên nhãn WebGL), thay `syncCrowFliesLine` bằng `syncDashedLineLayer` và `focusProjectToPoi` bằng `fitCoordinatesBounds`; giữ 1 DOM `projectMarker` | `Có` |
| `web/src/features/projects/blocks/location/LocationMapViewport.tsx` | `@mapbox-engine` | `L13-L292` (`335` dòng) | Chuyển sang `MapboxCanvas`, hỗ trợ tùy chọn `onStyleReady` tương thích ngược với `LocationBlock.tsx` (không phải sửa `LocationBlock.tsx`), giữ nguyên `MapStatusLegendItems` và token Editorial v4 | `Có` |
| `web/scripts/test-domain-services.ts` | `@mapbox-engine` | `L43-L54`, `L6670-L6838` | Thêm unit test cho `resolveMapStyleKey`, `resolveMapSurface`, `getSurfaceLabelPaint`, `computeStepZoom`, `formatCompactPricePill` (`/m²` vs `tỷ`), `buildLocationPoiGeoJsonCollection`, `buildProjectNamesGeoJsonCollection` | `Có` |
| `web/scripts/test-layout-contracts.mjs` | `@mapbox-engine` | `L338-L455` | Thêm test tĩnh khóa 3 bất biến kiến trúc, `DEFAULT_MAP_STYLE_MODE` + `useMapSurfaceTheme` trên 4 consumers, `syncLocationPoiLayers`, và `PROJECT_NAME_MIN_ZOOM = 13.2` | `Có` |

- **File ngoài `OWNS` bị chạm:** `Không có` (`git status --short` chỉ gồm 13 file sửa + 3 thư mục/file mới trong `OWNS` + `specs/2026-12-28-mapbox-semantic-zoom-and-poi-layers/`).

---

## 2. Kết quả lệnh kiểm tra (Verbatim Command Evidence)

### 2.1. Pipeline phát hành (`cwd: web/`)

| Lệnh | Trạng thái | Tóm tắt đầu ra thực tế |
| :--- | :---: | :--- |
| `pnpm typecheck` | `PASS` | `Exit code 0`, `Generated Prisma Client (7.10.1)`, `.cloudflare/types/index.d.ts`, `tsc --noEmit` 0 errors |
| `pnpm lint` | `PASS` | `Exit code 0`, `eslint` 0 errors |
| `pnpm test` | `PASS` | `TOTAL tests=227 pass=227 fail=0 skipped=0` (gồm 2 test mới: `Shared Mapbox engine, POI semantic zoom layers, and project price pill priority contracts` và `Shared Mapbox Engine enforces 3 architectural invariants, theme-following default, and semantic zoom contracts`) |
| `pnpm build` | `PASS` | `Exit code 0`, `Build complete.` (`✓ built in 1.92s / 2.75s / 2.72s / 3.54s / 1.82s`) |
| `pnpm seo:release-check` | `PASS` | `SEO_RELEASE_CHECK_OK content=3 analytics=opt-in admin=noindex sitemap=quality-gated` |
| `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome pnpm layout:check` | `PASS` | `Summary: 60/60 combos passed (10 routes x 3 viewports x 2 themes)` · `LAYOUT_INVARIANTS_OK` (Exit code 0, Duration 52s) |
| `pnpm prisma:validate` | `N/A` | Không thay đổi `schema.prisma` |

*(Ghi chú cập nhật: sau phản hồi chồng chữ nổi ở tab Vị trí, đã xóa hoàn toàn `poiPopupRef` / `openPoiPopup` / `closePoiPopup` / `formatPoiPopupText` trong `useLocationMapbox.ts` (`grep -rnE "poiPopup" web/src/` → `0 matches`), chuyển `name · distanceLabel` lên thẳng nhãn WebGL phẳng khi `selected || hovered` trong `map-layers.ts:L393-L439`, và chạy lại trọn bộ `typecheck && lint && test (227/227) && build && seo:release-check` đều PASS, Exit code 0 trong 47s.)*

*(Ghi chú lần chạy đầu: `tsc --noEmit` báo thiếu re-export `type MapboxStyleKey` tại `web/src/lib/mapbox/styles.ts` cho `location.ts:15`; đã bổ sung `export type { MapboxStyleKey };` và toàn bộ pipeline pass 100% ở lần chạy thứ 2.)*

### 2.2. Kiểm tra 3 bất biến kiến trúc (`grep -rnE` quét cả file tracked lẫn untracked mới tạo)

| Bất biến | Lệnh | Kết quả thực tế |
| :--- | :--- | :--- |
| 1. Phụ thuộc 1 chiều | `grep -rnE "@/features/\|@/app/" web/src/lib/mapbox/ web/src/components/map/` | `(0 matches)` (`PASS`) |
| 2. 1 cổng ghi WebGL duy nhất | `grep -rnE "\.addSource\(\|\.addLayer\(" web/src/` | Chỉ `web/src/lib/mapbox/layer-engine.ts:33` và `web/src/lib/mapbox/layer-engine.ts:43` (`PASS`) |
| 3. 1 vòng đời `style.load` duy nhất | `grep -rnE "style\.load" web/src/` | Chỉ `web/src/lib/mapbox/use-mapbox-engine.ts:254` và `web/src/lib/mapbox/use-mapbox-engine.ts:296` (`PASS`) |

---

## 3. Kiểm tra UI `pnpm layout:check` (Playwright headless 3 viewport × 2 theme)

- **Trang đã kiểm tra:** `10` route công khai (`/`, `/projects`, `/projects/starlake-the-prime-k8ct1`, `?tab=financial-lab`, `?tab=floor-plan`, `/projects/compare`, `/analysis`, `/expert-insights`, `/about`, `/contact`)
- **Console errors / runtime / hydration errors:** `0` (`60/60 combos passed`)

| Viewport | Light Mode | Dark Mode (`.dark`) | Ghi chú (`7` bất biến vật lý gồm `no-metric-value-overflow`) |
| :--- | :---: | :---: | :--- |
| `393px` | `PASS` | `PASS` | `LAYOUT_INVARIANTS_OK` |
| `480px` | `PASS` | `PASS` | `LAYOUT_INVARIANTS_OK` |
| `1440px` | `PASS` | `PASS` | `LAYOUT_INVARIANTS_OK` |

---

## 4. Kết quả kiểm định chống gian lận test (`Anti-Test-Gaming Gate`)

- [x] Không xóa hay làm yếu assertion/test case cũ (đã giữ nguyên `formatCompactPricePill` dòng `1737-1744` trong `test-domain-services.ts` và toàn bộ contract cũ).
- [x] Không thêm `.skip` / `.todo` / tắt check (`0` kết quả trên cả `git diff` lẫn toàn bộ file mới).
- [x] Không mock giả logic nghiệp vụ lõi để ép xanh test.
- [x] Không chèn `@ts-ignore` / `@ts-expect-error` / `eslint-disable` / `as any` (`0` kết quả trên cả `git diff` lẫn toàn bộ file mới).
- [x] Đã đối chiếu trực tiếp file path + số dòng trong mục 1 với `wc -l` và `git diff -U0`.

**Ghi chú vòng sửa lỗi:**
- Lần chạy `pnpm typecheck` đầu tiên lỗi `TS2459` tại `src/features/projects/location.ts:15` do `styles.ts` import `MapboxStyleKey` cục bộ mà chưa re-export; đã sửa ngay tại `web/src/lib/mapbox/styles.ts:8` (`export type { MapboxStyleKey };`).

---

## 5. Sai lệch so với SPEC & Rủi ro còn tồn đọng

- **Sai lệch so với `spec.md`:** `Không có` (toàn bộ kiến trúc 2 tầng, 3 bất biến, theme-following `DEFAULT_MAP_STYLE_MODE = "theme"`, WebGL POI layers 3 tầng và Hybrid Semantic Zoom `PROJECT_NAME_MIN_ZOOM = 13.2` đều đúng thiết kế).
- **Điểm cần Architect / chủ dự án kiểm tra trực quan thủ công trên trình duyệt có `NEXT_PUBLIC_MAPBOX_ACCESS_TOKEN`:**
  1. `/admin/pois` (Tổng quan & Thêm/Sửa POI): hiện Light UI mở `light-v11` với nhãn `#161817` halo trắng; kiểm tra bấm `"Vệ tinh"` và đường snap nét đứt xanh không bị mất.
  2. `/projects` & `/` (Light + Dark Mode): kiểm tra ghim căn hộ hiển thị `/m²` gọn (VD `Từ ~155 tr/m²`), thấp tầng hiển thị tổng `tỷ`, và tên dự án WebGL bung ra từ zoom `>= 13.2` dưới ghim giá DOM.
  3. `/projects/[slug]` (Tab Vị trí): kiểm tra 3 tầng Semantic Zoom (`< 12.8`, `12.8–14.5`, `>= 14.5`), đường chim bay nét đứt, nhãn WebGL phẳng (không còn popup nổi của POI chồng chữ) và chuyển đổi Light ↔ Dark ↔ Vệ tinh giữ nguyên đầy đủ layer.
  4. **Lưu ý nhỏ về `grep`:** `git grep` chỉ quét file đã `git add`; khi audit file mới chưa track cần dùng `grep -rnE` hoặc `git add -N`.
