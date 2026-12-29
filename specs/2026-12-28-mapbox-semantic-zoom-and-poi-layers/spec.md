# SPEC: Shared Mapbox Engine, Vector-First Default, WebGL POI Layers & Hybrid Semantic Zoom

> **Trạng thái:** `DONE` *(Audit PASS 2026-12-29 — đã đồng bộ sai lệch `ProjectDetailTabs.tsx` & quyết định bỏ POI `mapboxgl.Popup`, vá 2 điểm P2, `233/233` tests & `60/60` `pnpm layout:check` pass)*
> **Ngày tạo:** `2026-12-28`
> **Ngày cập nhật:** `2026-12-29` *(Tái cấu trúc tách rõ Shared Mapbox Engine phần chung và Domain Adapters phần riêng; cả 4 bản đồ tự động theo Light/Dark Mode qua `DEFAULT_MAP_STYLE_MODE = "theme"` + `useMapSurfaceTheme`; đã cập nhật quyết định UX bỏ `mapboxgl.Popup` nổi cho POI để tránh đè nhãn WebGL phẳng và chốt `DONE`)*
> **Người lập SPEC (Architect):** Antigravity (Neon) + Chủ dự án
> **Chế độ thực thi đề xuất:** `Orchestrator (Neon + Helium)`
> **Mức độ ảnh hưởng UI Public:** `Có (bắt buộc pnpm layout:check: 393px / 480px / 1440px · Light + Dark)`
> **Mức độ ảnh hưởng Admin UI:** `Có (đổi /admin/pois từ satellite sang styleMode = "theme" tự theo Light/Dark Mode — hiện khớp Light UI của Admin và tự thích ứng nếu bật Dark Mode — chuẩn hóa nhãn và fallback LOCATION block)`
> **Ảnh hưởng Prisma/D1:** `Không`

---

## 1. Cây chọn lệnh thực thi (Antigravity Primitive Selector)

Chọn **dòng đầu tiên khớp `"Có"`** từ trên xuống (chỉ dùng `/swarm` khi công việc tách được thành các làn độc lập — tránh chạy `/swarm` cho tác vụ tuần tự hoặc sửa chồng file):

| Thứ tự | Điều kiện của SPEC này | Lệnh Antigravity | Model đề xuất |
| :---: | :--- | :--- | :--- |
| 1 | Các bước giống hệt nhau lặp đi lặp lại theo danh sách? | `/run-workflow` | Script `parallel()` / `pipeline()` |
| 2 | 1 lỗi khó, race condition, bug sâu cần đào tận gốc? | `/boost` | Orchestrator |
| 3 | Nhiều file/module **tách biệt hoàn toàn**, không sửa chung file? | `/swarm` | Coordinator: **Orchestrator (Neon+Helium)** · Workers: **Helium** · `@verifier`: **Model khác (Neon/Carbon)** |
| 4 | Dự án lớn nhiều cột mốc, kéo dài nhiều giờ/ngày? | `/teamwork` | Sentinel + Project Orchestrator |
| 5 | Tính năng nhiều bước **phụ thuộc tuần tự** (Phase A: Shared Mapbox Engine `lib/mapbox/*` + `components/map/MapboxCanvas.tsx` + shims → Phase B: Domain Adapters `features/pois/map-layers.ts` & `features/projects/location.ts` / `map-markers.ts` + 4 bản đồ consumers → Phase C: Unit/Architecture/Layout tests)? | **Orchestrator** | Planner **Neon** + Executor **Helium** |
| 6 | Sửa nhỏ 1–3 file gắn chặt nhau, phạm vi rõ 100%? | **Single Agent** | **Helium** |

**Lý do chọn chế độ cho SPEC này:** Kiến trúc 2 tầng yêu cầu dựng hoàn chỉnh **Shared Mapbox Engine** ở `src/lib/mapbox/` và `src/components/map/` trước khi nối lần lượt 2 Domain Adapters (POI & Projects) cùng 4 bản đồ consumers. Chạy 1 luồng **Orchestrator (Neon + Helium)** đảm bảo ranh giới phụ thuộc 1 chiều sạch sẽ, không lặp code, không xung đột artifact build.

---

## 2. Mục tiêu & Phạm vi (Kiến trúc 2 tầng Phần chung / Phần riêng)

### 2.1. Vấn đề & Mục tiêu (In-Scope)

Hiện tại logic Mapbox đang nằm rải rác và lặp lại ở nhiều nơi:
- `useMapboxMap.ts` / `MapboxViewport.tsx` (hạ tầng dùng chung) bị đặt sâu trong `src/features/projects/components/map/` khiến Admin POI phải import chéo sang feature `projects`.
- `style.load` rehydration, `map.addSource` / `map.addLayer`, đường nét đứt (`syncCrowFliesLine` trong `useLocationMapbox.ts` và `syncSnapLineLayer` trong `PoiCoordinatePickerMap.tsx`), và camera fitting (`fitAllPois`, `focusProjectToPoi`, `fitAllProjects`) bị viết lặp lại 3–4 lần.
- `/admin/pois` mặc định mở `satellite` và nhãn chữ hardcode trắng/đen; `block-defaults.ts` đặt mặc định `LOCATION` là `luxury-dark`; `/projects/[slug]` dùng DOM SVG rời thay vì WebGL POI layers có Semantic Zoom; `/projects` & Trang chủ chưa có Semantic Zoom tên dự án và `formatCompactPricePill` chưa ưu tiên `/m²` cho căn hộ chung cư.

Kiến trúc mục tiêu tách **một chiều tuyệt đối** thành **Tầng 1 (Engine dùng chung)** và **Tầng 2 (Adapter & Consumer theo nghiệp vụ)**:

```mermaid
flowchart TB
  subgraph Consumers["Tầng 2B · Domain Consumers (UI & State riêng từng màn)"]
    C1["Admin: PoiOverviewMap.tsx\n(default theme: Light/Dark)"]
    C2["Admin: PoiCoordinatePickerMap.tsx\n(default theme: Light/Dark + Snap line)"]
    C3["Public: useLocationMapbox.ts + LocationMapViewport.tsx\n(default theme: Light/Dark + Crow-flies + Filter/Popup)"]
    C4["Public: ProjectMapLocator.tsx\n(default theme: Light/Dark + DOM price pills + WebGL names)"]
  end

  subgraph Adapters["Tầng 2A · Domain Adapters (Luật hiển thị riêng từng miền)"]
    A1["features/pois/map-layers.ts\n(6 màu nhóm · 3 hình trạng thái · Semantic Zoom 3 tầng)"]
    A2["features/projects/location.ts & map-markers.ts\n(Căn hộ /m² · Thấp tầng tổng tỷ · Tên minzoom 13.2)"]
  end

  subgraph Engine["Tầng 1 · Shared Mapbox Engine (ZERO nghiệp vụ Dự án/POI)"]
    E1["components/map/MapboxCanvas.tsx\n(Viewport + Hydration + Token + onStyleReady)"]
    E2["lib/mapbox/use-mapbox-engine.ts\n(Lifecycle · Resize · Pinch · setStyle · style.load)"]
    E3["lib/mapbox/layer-engine.ts\n(upsertSource · upsertLayer · dashedLine · interactions)"]
    E4["lib/mapbox/styles.ts & camera.ts & types.ts\n(Style URLs · Surface Paint · fitBounds · stepZoom)"]
  end

  C1 --> A1
  C2 --> A1
  C3 --> A1
  C4 --> A2
  A1 --> E3
  A1 --> E4
  A2 --> E3
  A2 --> E4
  C1 --> E1
  C2 --> E1
  C3 --> E1
  C4 --> E1
  E1 --> E2
  E2 --> E4
```

*(Chiều phụ thuộc bắt buộc: Consumers → Adapters → Shared Engine. Tuyệt đối không cho phép `lib/mapbox/**` hoặc `components/map/**` import ngược từ `@/features/` hay `@/app/`.)*

---

#### 2.1.A. Tầng 1 — Phần chung: Shared Mapbox Engine *(ZERO nghiệp vụ Dự án/POI)*

1. **`web/src/lib/mapbox/types.ts` *(Mới)***
   - Centralize mọi type Mapbox dùng chung: `MapboxModule`, `MapboxMap`, `MapboxMarker`, `MapboxPopup`, `MapboxGeoJsonSource`, `MapSurfaceMode` (`"light" | "dark" | "satellite"`), `MapStyleMode` (`"theme" | "satellite"`), `MapboxStyleKey` (`"luxury-dark" | "minimal-light" | "satellite"`), `MapScrollZoomMode`, `MapCoordinates`, `MapDashedLineIds`, `MapDashedLinePaint`, `MapLayerInteractionHandlers`, `UpsertMapLayerSpec`.

2. **`web/src/lib/mapbox/styles.ts` *(Mới)***
   - Single source of truth cho style & Dual-Theme surface tokens:
     - `MAPBOX_STYLE_URLS`: `"luxury-dark"` (`dark-v11`), `"minimal-light"` (`light-v11`), `"satellite"` (`satellite-streets-v12`).
     - `DEFAULT_MAP_STYLE_MODE: MapStyleMode = "theme"` *(một hằng duy nhất dùng chung cho cả 4 bản đồ Admin & Public — luôn đi theo Light/Dark Mode hiện hành, không hardcode nền sáng, tối hay vệ tinh)*.
     - `resolveMapStyleKey(styleMode: MapStyleMode, isDark: boolean): MapboxStyleKey`.
     - `resolveMapStyleUrl(styleMode: MapStyleMode, isDark: boolean): string`.
     - `resolveMapSurface(styleKeyOrMode: MapboxStyleKey | MapStyleMode, isDark: boolean): MapSurfaceMode`.
     - `getSurfaceLabelPaint(surface: MapSurfaceMode)`:
       - `light`: `{ textColor: "#161817", haloColor: "rgba(255, 255, 255, 0.94)", haloWidth: 1.6, cutColor: "#FFFFFF" }`
       - `dark` / `satellite`: `{ textColor: "#F3F2EE", haloColor: "rgba(16, 18, 17, 0.92)", haloWidth: 1.5, cutColor: "#101211" }`

3. **`web/src/lib/mapbox/camera.ts` *(Mới)***
   - `DEFAULT_MAP_MIN_ZOOM = 10`, `DEFAULT_MAP_MAX_ZOOM = 18.5`.
   - `getMapMotionDuration(defaultMs: number): number` *(tôn trọng `prefers-reduced-motion`)*.
   - `fitCoordinatesBounds(map, mapboxgl, points, options)`: xử lý thống nhất 1 điểm (`flyTo`) hoặc N điểm (`cameraForBounds` / `fitBounds`, padding & `maxZoom`), thay thế toàn bộ hàm trùng lặp `fitAllPois`, `focusProjectToPoi`, `fitAllProjects`.
   - `computeStepZoom(currentZoom: number, delta: number, minZoom?: number, maxZoom?: number): number`.

4. **`web/src/lib/mapbox/layer-engine.ts` *(Mới — Cổng ghi WebGL layer DUY NHẤT của toàn repo)***
   - `upsertGeoJsonSource(map, sourceId, data, fromStyleLoad?): boolean`: cập nhật bằng `setData` nếu source đã tồn tại; chặn sớm nếu `!fromStyleLoad && !map.isStyleLoaded()`; tạo mới nếu chưa có.
   - `upsertMapLayer(map, spec)`: tạo layer nếu chưa có, hoặc idempotent cập nhật `paint` / `layout` / `filter` / `zoomRange` nếu đã tồn tại (đổi Light ↔ Dark ↔ Satellite không bao giờ duplicate hay crash).
   - `syncDashedLineLayer(map, ids, data, paint, fromStyleLoad?)`: engine dùng chung cho đường nét đứt (có tùy chọn casing), thay thế đồng thời **cả** `syncCrowFliesLine` (`useLocationMapbox.ts`) **và** `syncSnapLineLayer` (`PoiCoordinatePickerMap.tsx`).
   - `bindLayerInteractions(map, layerIds, handlers)`: gắn `click`, `mouseenter`, `mousemove`, `mouseleave` + pointer cursor trên 1 hoặc nhiều layer ID, trả về 1 hàm cleanup `() => void` duy nhất.

5. **`web/src/lib/mapbox/use-mapbox-engine.ts` *(Mới)***
   - Export `getPublicMapboxToken()`, `useMapSurfaceTheme(styleMode)`, và `useMapboxEngine(options)`.
   - **`useMapSurfaceTheme(styleMode: MapStyleMode)`** trả `{ isDarkTheme, styleKey, styleUrl, surface }`:
     - Đọc `useTheme()` (`next-themes`) + `useHasMounted()` để tự động bám Light Mode (`light-v11`, `surface: "light"`) và Dark Mode (`dark-v11`, `surface: "dark"`), kèm fallback an toàn kiểm tra `<html class="dark">` / `data-theme="dark"` (khi render ngoài `ThemeProvider`, ví dụ layout Admin).
     - Không bao giờ hardcode nền Light, Dark hay Satellite; `"satellite"` chỉ bật khi người dùng chủ động chuyển `styleMode` sang `"satellite"`.
   - **`useMapboxEngine(options)`** quản lý tập trung: lazy-load `mapbox-gl` + CSS, `ResizeObserver`, `pinch-only` wheel zoom, khóa xoay, `setStyle` khi đổi style.
   - **Cơ chế `onStyleReady(map, mapboxgl)` thống nhất:** tự động kích hoạt cả ở lần `load` đầu tiên **lẫn** mỗi lần `style.load` sau khi đổi style (Light ↔ Dark ↔ Satellite) và tự dọn listener khi unmount — **xóa bỏ hoàn toàn** boilerplate `map.on("style.load", ...)` rải rác ở các component nghiệp vụ.

6. **`web/src/components/map/MapboxCanvas.tsx` *(Mới)***
   - Component viewport dùng chung: bọc `useHasMounted()`, `getPublicMapboxToken()`, `useMapboxEngine(...)` (hỗ trợ prop `onStyleReady`) và khe overlay `children`.

7. **Thin Compatibility Shims *(không chứa logic trùng lặp)***
   - `web/src/features/projects/components/map/useMapboxMap.ts`: chỉ re-export từ `@/lib/mapbox/use-mapbox-engine`, `@/lib/mapbox/types`, `@/lib/mapbox/camera`.
   - `web/src/features/projects/components/map/MapboxViewport.tsx`: chỉ re-export `MapboxCanvas as MapboxViewport` từ `@/components/map/MapboxCanvas`.

---

#### 2.1.B. Tầng 2 — Phần riêng: Domain Adapters & Consumers

1. **POI Domain Adapter — `web/src/features/pois/map-layers.ts` *(Mới)* + Admin Shim `poi-map-layers.ts`**
   - Xây hoàn toàn trên `@/lib/mapbox/layer-engine` + `@/lib/mapbox/styles` (**0** lời gọi `map.addSource` / `map.addLayer` trực tiếp).
   - Chứa luật hiển thị riêng của miền POI:
     - 6 màu nhóm theo `surface` (`POI_CATEGORY_COLORS[cat].light` khi `"light"`, `.dark` khi `"dark" | "satellite"`).
     - 3 hình dáng trạng thái (`●` `OPERATIONAL`, `◎` `UNDER_CONSTRUCTION`, `○` `PLANNED`), chấm lớn hơn khi `isRegional` / `highlight` / `selected` / `hovered`.
     - Admin catalog helpers: `PEER_POIS_*`, `buildPoiGeoJsonCollection`, `syncPoiCollectionLayers(map, data, { overviewMode?, fromStyleLoad?, surface? })` (mặc định `surface = "light"`).
     - Public Location helpers: `LOCATION_POIS_*`, `LocationPoiGeoJsonFeatureProperties`, `LocationPoiGeoJsonCollection`, `buildLocationPoiGeoJsonCollection(entries, options?)`, `syncLocationPoiLayers(map, data, { surface, fromStyleLoad? })`:
       - `sortKey`: `selected (0)` → `hovered (1)` → `highlight (2)` → còn lại (`3`).
       - `circle-opacity`: `0.18` khi `!visible`.
       - **Semantic Zoom 3 tầng** trên layer `symbol` (`text-allow-overlap: false`, `symbol-sort-key: ["get", "sortKey"]`, filter `["==", ["get", "visible"], true]`):
         - `zoom < 12.8`: chỉ hiện `name` của điểm `selected || hovered || highlight`.
         - `12.8 <= zoom < 14.5`: hiện `name` cho mọi điểm `visible`.
         - `zoom >= 14.5`: hiện `name · distanceLabel` (khi có `distanceLabel`, ngược lại `name`).
   - Shim `web/src/app/(admin)/admin/pois/_components/poi-map-layers.ts`: chỉ re-export phần Admin POI layer từ `@/features/pois/map-layers` và giữ lại 2 parser riêng của Admin (`parseCoordinatePairInput`, `parseBulkPoiImportJson`) để không phải chạm `PoiBulkImportDialog.tsx`.

2. **Admin POI Consumers (`PoiOverviewMap.tsx`, `PoiCoordinatePickerMap.tsx`, `block-defaults.ts`)**
   - `PoiOverviewMap.tsx` & `PoiCoordinatePickerMap.tsx`:
     - Thay state `styleKey` cứng (`"satellite" | "minimal-light"`) bằng `const [styleMode, setStyleMode] = useState<MapStyleMode>(DEFAULT_MAP_STYLE_MODE)` (`"theme"`) + `useMapSurfaceTheme(styleMode)` để tự động bám Light/Dark Mode hiện hành (khớp Light UI của Admin và tự chuyển `dark-v11` nếu bật Dark Mode); giữ nút chuyển `"theme"` ↔ `"satellite"` (`"Bản đồ"` / `"Vệ tinh"`).
     - Chuyển sang `MapboxCanvas` + `onStyleReady` + `surface` + `bindLayerInteractions` + `fitCoordinatesBounds` + `syncDashedLineLayer` (xóa bỏ hàm lặp `fitAllPois`, `syncSnapLineLayer`, và listener `style.load` thủ công).
   - `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-defaults.ts`: giữ `LOCATION` `mapConfig.style: "minimal-light"` thuần làm giá trị fallback hợp lệ cho enum schema cũ (`LocationBlockData["mapConfig"]["style"]`), còn khi render runtime trên UI thì `useLocationMapbox.ts` luôn bám Light/Dark Mode hiện hành qua `DEFAULT_MAP_STYLE_MODE = "theme"`.

3. **Public Location Consumer (`useLocationMapbox.ts` + `LocationMapViewport.tsx`)**
   - Dùng `useState<MapStyleMode>(DEFAULT_MAP_STYLE_MODE)` (`"theme"`) + `useMapSurfaceTheme(styleMode)` để luôn bám `light-v11` ở Light Mode / `dark-v11` ở Dark Mode, không tự ép `satellite` hay nền cố định từ `mapConfig.style` cũ; vẫn giữ nút chuyển `"Vệ tinh"`.
   - Thay thế toàn bộ DOM SVG `mapboxgl.Marker` rời của từng POI bằng `syncLocationPoiLayers(...)` + `bindLayerInteractions(...)` (giữ **1** DOM `projectMarker` + popup cho tâm dự án; bỏ `mapboxgl.Popup` nổi của POI để tránh đè lên nhãn WebGL và hiển thị trực tiếp `name · distanceLabel` trên nhãn WebGL phẳng khi `selected || hovered`).
   - Thay `syncCrowFliesLine` nội bộ bằng `syncDashedLineLayer(...)` và thay `focusProjectToPoi` nội bộ bằng `fitCoordinatesBounds(...)`.
   - `LocationMapViewport.tsx` dùng `MapboxCanvas` với `onStyleReady` (đồng bộ lại cả `syncLocationPoiLayers` và `syncDashedLineLayer` khi đổi Light ↔ Dark ↔ Satellite).

4. **Projects Domain Adapter & Consumer (`location.ts` + `map-markers.ts` + `ProjectMapLocator.tsx`)**
   - `web/src/features/projects/location.ts`:
     - Re-export `MAPBOX_STYLE_URLS`, `MapboxStyleKey` từ `@/lib/mapbox/styles` (xóa định nghĩa trùng lặp).
     - Mở rộng `formatCompactPricePill(project)` thêm trường tùy chọn `productType?: ProjectProductType | null`:
       - Khi `productType !== "LOW_RISE"` và `priceRange` có đơn giá `/m²` (dùng `resolveProjectPriceDisplay`): ưu tiên trả dạng gọn `/m²` (VD: `"Từ ~155 tr/m²"`, `"85–115 tr/m²"`, thu gọn khoảng trắng quanh dấu `–`/`-`).
       - Khi `productType === "LOW_RISE"` hoặc `APARTMENT` không có `/m²`: giữ nguyên khoảng tổng giá `tỷ` (`"62–98 tỷ"`, `"21,2–27,4 tỷ"`, `"Xem giá"`).
   - `web/src/features/projects/components/map/map-markers.ts`:
     - Re-export `getMotionDuration` (`getMapMotionDuration`) và `getMapStyleUrl` (`resolveMapStyleUrl`) từ `@/lib/mapbox/*` (xóa bản viết trùng).
     - Giữ ghim giá DOM `rounded-[4px]` (`createMarkerDom`) — hiển thị `/m²` cho căn hộ và tổng giá `tỷ` cho thấp tầng.
     - Thêm **Hybrid Semantic Zoom (Phương án A)** xây trên `upsertGeoJsonSource` + `upsertMapLayer` + `getSurfaceLabelPaint`:
       - `PROJECT_NAMES_SOURCE_ID = "projects-locator-names-source"`
       - `PROJECT_NAMES_LABEL_LAYER_ID = "projects-locator-names-label"`
       - `PROJECT_NAME_MIN_ZOOM = 13.2`
       - `buildProjectNamesGeoJsonCollection(items, { hoveredId?, selectedId? })` (`priority`: `selected=0`, `hovered=1`, `featured=2`, còn lại `3`).
       - `syncProjectNameSymbolLayer(map, data, { surface, fromStyleLoad? })`: `minzoom: 13.2`, `text-field: ["get", "name"]`, `text-anchor: "top"`, `text-offset: [0, 0.55]`, `text-max-width: 12`, `text-allow-overlap: false`, `symbol-sort-key: ["get", "priority"]`, màu/halo theo `surface`.
   - `web/src/features/projects/components/ProjectMapLocator.tsx`:
     - Dùng `useState<MapStyleMode>(DEFAULT_MAP_STYLE_MODE)` (`"theme"`) + `useMapSurfaceTheme(styleMode)`.
     - Chuyển sang `MapboxCanvas` + `onStyleReady`, `fitCoordinatesBounds`, `computeStepZoom`, và đồng bộ `syncProjectNameSymbolLayer` theo `mappableSignature` / `effectiveHoveredId` / `effectiveSelectedId` / `surface`.

### 2.2. Ngoài phạm vi (Out-of-Scope)
- **KHÔNG** hiển thị các POI cấp vùng (`isRegional`) hay catalog POI lên bản đồ `/projects` và Trang chủ (đã chốt với chủ dự án).
- **KHÔNG** thay đổi `web/prisma/schema.prisma` hoặc tạo migration D1 (giữ enum `["luxury-dark", "minimal-light", "satellite"]` để tương thích ngược dữ liệu cũ).
- **KHÔNG** xóa nút toggle `"Vệ tinh"` trên bất kỳ bản đồ nào (chỉ đổi mặc định sang Vector).
- **KHÔNG** sửa `PoiBulkImportDialog.tsx`, `MapPreviewCards.tsx`, `MapOverlays.tsx`, `LocationPoiPanel.tsx`, hay migrate `shadcn/ui` sang Base UI.

---

## 3. Ràng buộc dự án BDS & Bất biến kiến trúc Engine

- [x] **Runtime Cloudflare Workers (`workerd`):** `mapbox-gl` chỉ lazy-load ở client trong `use-mapbox-engine.ts`; toàn bộ module `src/lib/mapbox/*`, `features/pois/map-layers.ts`, `features/projects/location.ts` không import `node:fs`, `node:crypto`, hay `"server-only"`.
- [ ] **D1 & Prisma 7:** Không thay đổi `schema.prisma` hoặc migration.
- [ ] **Bảo mật & RBAC:** Không thay đổi luồng xác thực, RBAC hay API route.
- [x] **UI Editorial v4 & Layout v5 (Dual-Theme):** Bo góc `0px` (khung bản đồ) / `4px` (ghim giá & nút điều khiển); `Hanken Grotesk` chữ thường; tương phản nhãn/halo AA/AAA ở cả Light & Dark Mode; bắt buộc `pnpm layout:check`.
- [x] **SEO & Editorial Gate:** Không ảnh hưởng SSR HTML `ProjectDetailTabs`, JSON-LD, hay `isProjectComplete`; dùng `useHasMounted()` trong `MapboxCanvas.tsx`.
- [x] **3 Bất biến kiến trúc Mapbox Engine (bắt buộc khóa bằng test tĩnh):**
  1. **Phụ thuộc 1 chiều:** `web/src/lib/mapbox/**` và `web/src/components/map/**` **tuyệt đối không** import từ `@/features/` hoặc `@/app/`.
  2. **1 cổng ghi WebGL duy nhất:** **Không** có lời gọi `map.addSource(` hay `map.addLayer(` nào ngoài `web/src/lib/mapbox/layer-engine.ts`.
  3. **1 vòng đời `style.load` duy nhất:** **Không** có `map.on("style.load"` / `map.on('style.load'` trong các consumer (`PoiOverviewMap`, `PoiCoordinatePickerMap`, `useLocationMapbox`, `ProjectMapLocator`) — tất cả đi qua `onStyleReady` của `MapboxCanvas` / `useMapboxEngine`.

---

## 4. Phân chia làn việc & Quyền sở hữu file (Ownership Contract)

> **Quy tắc bắt buộc:** 1 làn triển khai duy nhất + 1 `@verifier` chạy model khác. Không ai được ghi file ngoài danh sách `OWNS`.

### Lane 1 — `@mapbox-engine`
- **OWNS (chỉ được sửa/tạo các file sau):**
  - **Tầng 1 — Shared Mapbox Engine:**
    - `web/src/lib/mapbox/types.ts` *(mới)*
    - `web/src/lib/mapbox/styles.ts` *(mới)*
    - `web/src/lib/mapbox/camera.ts` *(mới)*
    - `web/src/lib/mapbox/layer-engine.ts` *(mới)*
    - `web/src/lib/mapbox/use-mapbox-engine.ts` *(mới)*
    - `web/src/components/map/MapboxCanvas.tsx` *(mới)*
  - **Thin Compatibility Shims:**
    - `web/src/features/projects/components/map/useMapboxMap.ts` *(chỉ re-export)*
    - `web/src/features/projects/components/map/MapboxViewport.tsx` *(chỉ re-export)*
    - `web/src/app/(admin)/admin/pois/_components/poi-map-layers.ts` *(chỉ re-export + 2 parser Admin)*
  - **Tầng 2 — Domain Adapters & Consumers:**
    - `web/src/features/pois/map-layers.ts` *(mới)*
    - `web/src/app/(admin)/admin/pois/_components/PoiOverviewMap.tsx`
    - `web/src/app/(admin)/admin/pois/_components/PoiCoordinatePickerMap.tsx`
    - `web/src/app/(admin)/admin/projects/[id]/edit/_components/block-defaults.ts`
    - `web/src/features/projects/location.ts`
    - `web/src/features/projects/blocks/location/useLocationMapbox.ts`
    - `web/src/features/projects/blocks/location/LocationMapViewport.tsx`
    - `web/src/features/projects/components/map/map-markers.ts`
    - `web/src/features/projects/components/ProjectMapLocator.tsx`
  - **Tests:**
    - `web/scripts/test-domain-services.ts` *(chỉ thêm test mới)*
    - `web/scripts/test-layout-contracts.mjs` *(chỉ thêm test mới)*
- **MUST NOT TOUCH (cấm chỉnh sửa):**
  - Toàn bộ file ngoài danh sách `OWNS`
  - `web/prisma/**`, `web/package.json`, `web/pnpm-lock.yaml`
  - `PoiBulkImportDialog.tsx`, `MapPreviewCards.tsx`, `MapOverlays.tsx`, `LocationPoiPanel.tsx`
  - Toàn bộ assertion/test cũ trong `test-domain-services.ts`, `test-admin-contracts.mjs`, `test-layout-contracts.mjs`
- **DONE MEANS (điều kiện hoàn thành cụ thể):**
  - Đủ 6 file Shared Mapbox Engine + 3 thin shims không còn logic trùng lặp.
  - Thỏa mãn 100% 3 bất biến kiến trúc ở Mục 3 (không import ngược, không `addSource`/`addLayer` ngoài `layer-engine.ts`, không `map.on("style.load")` ở consumer).
  - Cả 4 bản đồ (Admin & Public) đều dùng `DEFAULT_MAP_STYLE_MODE` (`"theme"`) + `useMapSurfaceTheme(styleMode)` để tự động bám Light/Dark Mode hiện hành (không hardcode `satellite`, Light hay Dark), và đổi màu nhãn/halo đúng theo `surface` (`light` / `dark` / `satellite`).
  - `useLocationMapbox.ts` dùng Shared WebGL POI layers với Semantic Zoom 3 tầng (`< 12.8`, `12.8–14.5`, `>= 14.5`), giữ nguyên đường chim bay, click/hover, filter và popup tâm dự án (bỏ popup nổi của POI để tránh đè nhãn WebGL phẳng).
  - `formatCompactPricePill` ưu tiên `/m²` cho chung cư, giữ tổng giá `tỷ` cho thấp tầng.
  - `ProjectMapLocator.tsx` + `map-markers.ts` chạy Hybrid Semantic Zoom (`PROJECT_NAME_MIN_ZOOM = 13.2`, tên WebGL chống đè đặt dưới ghim giá DOM).
  - Báo cáo `[done]` kèm danh sách `repo-relative paths` và `1-based line numbers`.

### Verifier Lane — `@verifier` (Bắt buộc chạy model KHÁC với worker, ví dụ Neon/Carbon)
- **OWNS:** Chỉ đọc code/diff, chạy lệnh kiểm chứng, viết báo cáo vào `specs/2026-12-28-mapbox-semantic-zoom-and-poi-layers/report.md`. **Tuyệt đối không tự ý sửa code sản phẩm.**
- **DONE MEANS:**
  - Kiểm chéo 100% file path và số dòng trong báo cáo `[done]` với `git diff` thực tế.
  - Chạy trọn bộ lệnh nghiệm thu tại Mục 5 và đối chiếu Checklist chống gian lận test tại Mục 6.
  - Nếu có bất kỳ sai lệch nào → gửi `reject` trực tiếp cho `@mapbox-engine` sửa, chỉ ký `PASS` khi mọi gate xanh hoàn toàn.

---

## 5. Tiêu chí nghiệm thu đo được (Verification Proof)

Mọi kết luận hoàn thành **phải có đầu ra lệnh thực tế** chạy trong thư mục `web/`:

```bash
cd web && pnpm typecheck && pnpm lint && pnpm test && pnpm build && pnpm seo:release-check
```

### Kiểm tra bổ sung bắt buộc
- **Tìm kiếm/đếm dòng trong shell:** Dùng `git grep -n` hoặc `grep -rn`, **không mặc định gọi `rg`**.
- **Kiểm tra 3 bất biến kiến trúc bằng lệnh trực tiếp:**
  - `git grep -n "@/features/\|@/app/" web/src/lib/mapbox/ web/src/components/map/` → **0 kết quả**.
  - `git grep -n "\.addSource(\|\.addLayer(" web/src/` → **chỉ** xuất hiện trong `web/src/lib/mapbox/layer-engine.ts`.
  - `git grep -n "style\.load" web/src/` → **chỉ** xuất hiện trong `web/src/lib/mapbox/use-mapbox-engine.ts` (không còn trong 4 consumers).
- [ ] **Prisma schema đổi:** Không áp dụng (`schema.prisma` không đổi).
- [x] **UI Public đổi (`pnpm layout:check`):** Chạy `cd web && pnpm layout:check` (trên WSL Linux truyền `PLAYWRIGHT_EXECUTABLE_PATH=/home/namnt/.cache/ms-playwright/chromium-1260/chrome-linux64/chrome`) — kỳ vọng `60/60 combos passed` và `LAYOUT_INVARIANTS_OK` (7 bất biến vật lý gồm `no-metric-value-overflow`).
- [x] **Test mới bắt buộc trong `web/scripts/test-domain-services.ts`:**
  - Engine helpers: `resolveMapSurface`, `getSurfaceLabelPaint` (light vs dark/satellite), `resolveMapStyleKey`, `computeStepZoom`.
  - `formatCompactPricePill`: `APARTMENT` có `/m²` (dạng `"Từ ~155 triệu/m² (16,34 – 71,05 tỷ)"` → `"Từ ~155 tr/m²"` và dạng `"16,34–20 tỷ (85–115 triệu/m²)"` → `"85–115 tr/m²"`), `APARTMENT` thiếu `/m²` fallback tổng `tỷ`, `LOW_RISE` luôn giữ tổng `tỷ`.
  - `buildLocationPoiGeoJsonCollection` (`sortKey`, `visible`, `distanceLabel`) và `buildProjectNamesGeoJsonCollection` (`priority`).
- [x] **Test mới bắt buộc trong `web/scripts/test-layout-contracts.mjs`:**
  - Khóa cứng 3 bất biến kiến trúc ở Mục 3 (one-way imports, single `layer-engine.ts` writer, single `onStyleReady` lifecycle).
  - Khẳng định `PoiOverviewMap`, `PoiCoordinatePickerMap`, `useLocationMapbox`, và `ProjectMapLocator` đều dùng `DEFAULT_MAP_STYLE_MODE` (`"theme"`) + `useMapSurfaceTheme` (không hardcode `"satellite"` hay state Light/Dark cố định), `useLocationMapbox.ts` dùng `syncLocationPoiLayers`, và `map-markers.ts` có `PROJECT_NAME_MIN_ZOOM = 13.2` + `text-allow-overlap` + `symbol-sort-key`.

### Kiểm thử trực quan thủ công sau khi triển khai
1. **`/admin/pois` (Tổng quan & Thêm/Sửa POI):** bám theme hiện hành (hiện Light UI mở `light-v11` với nhãn `#161817` halo trắng sắc nét; nếu bật Dark Mode tự chuyển `dark-v11` với nhãn `#F3F2EE` halo tối); bấm chuyển `"Vệ tinh"` vẫn hoạt động bình thường (đường snap xanh vẫn giữ nguyên).
2. **`/projects` & `/` (Light + Dark Mode):** ghim căn hộ (*Maison Privée*) hiện `/m²` (`Từ ~155 tr/m²`), ghim thấp tầng hiện tổng `tỷ`; zoom `< 13.2` chỉ hiện giá, phóng to `>= 13.2` hiện thêm tên dự án chống đè bên dưới ghim.
3. **`/projects/[slug]` (Tab Vị trí):** mặc định nền Vector theo theme Light/Dark; zoom `< 12.8` hiện nhãn điểm nổi bật, `>= 12.8` bung nhãn POI lân cận không đè, `>= 14.5` hiện thêm khoảng cách (`tên · khoảng cách`); click/hover POI vẽ đường chim bay nét đứt, đồng bộ filter và hiển thị `tên · khoảng cách` trực tiếp trên nhãn WebGL phẳng (không popup nổi đè chữ); chuyển Light ↔ Dark ↔ Vệ tinh không mất bất kỳ layer nào.

---

## 6. Checklist chống gian lận test & Kiểm soát chất lượng (Anti-Test-Gaming Gate)

`@verifier` (hoặc reviewer) bắt buộc bác bỏ (`REJECT`) nếu phát hiện **bất kỳ** hành vi nào sau đây trong `git diff`:

- [ ] **Không xóa hoặc làm yếu assertion:** Không xóa test case cũ, không nới lỏng điều kiện `assert`/`expect` (đặc biệt `formatCompactPricePill` dòng `1737-1744` trong `test-domain-services.ts`).
- [ ] **Không skip/tắt test:** Không thêm `.skip`, `.todo`, `if (false)` hay loại file khỏi lệnh test.
- [ ] **Không mock giả kết quả nghiệp vụ cốt lõi:** Không thay hàm engine / adapter bằng stub cứng.
- [ ] **Không bịt lỗi TypeScript/ESLint:** Không thêm `@ts-ignore`, `@ts-expect-error`, `eslint-disable`, hoặc ép kiểu `as any` vô căn cứ.
- [ ] **Không sửa ngoài `OWNS`:** Mọi file nằm trong `git status --short` do SPEC này tạo ra đều thuộc danh sách `OWNS` (hoặc `specs/2026-12-28-mapbox-semantic-zoom-and-poi-layers/report.md`).
- [ ] **Bằng chứng xác thực được:** Mọi số liệu, đường dẫn file, số dòng và output 3 lệnh `git grep` kiến trúc trong `report.md` đều kiểm chứng được bằng file thật và log lệnh thật.

---

## 7. Prompt bàn giao sang Antigravity App

Copy nguyên khối dưới đây dán vào Antigravity App (đã mở `/home/namnt/CodeSpace/bds/BDS` trên WSL Ubuntu):

### Trường hợp dùng Orchestrator (Khuyến nghị)
```text
/run-spec specs/2026-12-28-mapbox-semantic-zoom-and-poi-layers/spec.md
Thực thi theo đúng chế độ trong Mục 1 của SPEC. Tuân thủ tuyệt đối kiến trúc 2 tầng ở Mục 2, 3 bất biến kiến trúc ở Mục 3, OWNS / MUST NOT TOUCH ở Mục 4, checklist chống gian lận test ở Mục 6, chạy đủ lệnh nghiệm thu trong web/ (kèm 3 lệnh git grep kiến trúc và pnpm layout:check trên 393px / 480px / 1440px ở cả Light & Dark Mode) và ghi đầy đủ kết quả vào specs/2026-12-28-mapbox-semantic-zoom-and-poi-layers/report.md.
```
