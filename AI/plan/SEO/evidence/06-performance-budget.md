# Performance budget đề xuất

**Trạng thái:** Chờ owner phê duyệt.

| Chỉ số | Budget | Cách kiểm tra |
|---|---:|---|
| LCP mobile field p75 | ≤ 2,5 giây | CrUX/Search Console CWV |
| INP mobile field p75 | ≤ 200 ms | CrUX/Search Console CWV |
| CLS mobile field p75 | ≤ 0,1 | CrUX/Search Console CWV |
| Lighthouse Accessibility URL đại diện | 100 hoặc exception có owner | Lighthouse + keyboard smoke |
| Initial third-party script | 0 khi analytics chưa duyệt | Network waterfall |
| PDF runtime | Chỉ tải theo interaction | Network waterfall `/analysis` |
| Mapbox JS/CSS | Chỉ tải ở block vị trí hợp lệ | Route/network inspection |
| Ảnh LCP | Một ảnh priority/preload mỗi route | Lighthouse + DOM inspection |

Mọi regression phải ghi URL, thiết bị/network profile, before/after, lý do và rollback.
