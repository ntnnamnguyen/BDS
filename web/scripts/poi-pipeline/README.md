# POI Pipeline (177 POI Hà Nội)

Pipeline nạp, kiểm định tọa độ qua OSM Overpass / Mapbox Matrix và sinh migration D1 (`0013_seed_hanoi_pois_catalog.sql`). Đã hoàn tất Pha 1 & Pha 2 trên nhánh `mbv2`.

## Cấu trúc thư mục
- `input/` — Đặt 5 file CSV xuất từ Google Sheet `Quan_Ly_POI_Ha_Noi - Ho So Chung Cu`.
- `cache/` — Cache phản hồi Overpass / Mapbox theo `slug` (không commit).
- `output/` — Đầu ra trung gian và `hanoi-pois.master.json` sau khi duyệt trên Inspector (không commit).
- `config.json` — Tham số kiểm định, 6 mốc `is_regional`, ngoại lệ bounding box và cụm chung số nhà.

## 5 file CSV cần chép vào `input/`
1. `POI_Hien_Co_0007.csv`
2. `Cum_1_Tay_Tay_Nam.csv`
3. `Cum_2_Noi_Do_Tay_Ho.csv`
4. `Cum_3_Dong_Nam.csv`
5. `Cum_4_Phia_Bac.csv`

## Lệnh kiểm tra sau khi chép CSV
```bash
ls -la web/scripts/poi-pipeline/input/
wc -l web/scripts/poi-pipeline/input/*.csv
```
