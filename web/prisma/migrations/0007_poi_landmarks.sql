-- Create shared POI landmarks catalog table and seed essential Hanoi / Tay Ho landmarks

CREATE TABLE IF NOT EXISTS "poi_landmarks" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "slug" TEXT NOT NULL,
    "category" TEXT NOT NULL,
    "address" TEXT,
    "lat" REAL NOT NULL,
    "lng" REAL NOT NULL,
    "note" TEXT,
    "is_regional" BOOLEAN NOT NULL DEFAULT false,
    "created_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updated_at" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP
);

CREATE UNIQUE INDEX IF NOT EXISTS "poi_landmarks_slug_key" ON "poi_landmarks" ("slug");
CREATE INDEX IF NOT EXISTS "poi_landmarks_category_idx" ON "poi_landmarks" ("category");

INSERT OR IGNORE INTO "poi_landmarks" ("id", "name", "slug", "category", "address", "lat", "lng", "note", "is_regional", "created_at", "updated_at") VALUES
('10000000-0000-4000-8000-000000000001', 'UNIS Hanoi', 'unis-hanoi', 'Giáo dục & Tiện ích', 'G9 Ciputra, Phú Thượng, Tây Hồ, Hà Nội', 21.0762, 105.8035, 'Trường Quốc tế Liên Hợp Quốc Hà Nội (IB)', false, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z'),
('10000000-0000-4000-8000-000000000002', 'SIS Ciputra', 'sis-ciputra', 'Giáo dục & Tiện ích', 'Block C3 Ciputra, Phú Thượng, Tây Hồ, Hà Nội', 21.0785, 105.8012, 'Trường Quốc tế Singapore tại Ciputra', false, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z'),
('10000000-0000-4000-8000-000000000003', 'Hanoi Academy', 'hanoi-academy', 'Giáo dục & Tiện ích', 'D45-D46 Ciputra, Phú Thượng, Tây Hồ, Hà Nội', 21.0803, 105.8068, 'Trường Song ngữ Quốc tế Hanoi Academy', false, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z'),
('10000000-0000-4000-8000-000000000004', 'Lotte Mall West Lake', 'lotte-mall-west-lake', 'Mua sắm & Giải trí', '272 Võ Chí Công, Phú Thượng, Tây Hồ, Hà Nội', 21.0757, 105.8135, 'Tổ hợp TTTM, thủy cung và rạp phim lớn nhất Tây Hồ', false, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z'),
('10000000-0000-4000-8000-000000000005', 'Hồ Tây - Vườn hoa Lạc Long Quân', 'ho-tay-vuon-hoa-lac-long-quan', 'Công viên & Cảnh quan', '614 Lạc Long Quân, Nhật Tân, Tây Hồ, Hà Nội', 21.0725, 105.8156, 'Bờ Tây Hồ và tuyến dạo bộ Trịnh Công Sơn', false, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z'),
('10000000-0000-4000-8000-000000000006', 'Sân bay Quốc tế Nội Bài', 'san-bay-quoc-te-noi-bai', 'Hạ tầng kết nối', 'Phú Minh, Sóc Sơn, Hà Nội', 21.2212, 105.8072, 'Kết nối thẳng qua trục Võ Chí Công - Cầu Nhật Tân', true, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z'),
('10000000-0000-4000-8000-000000000007', 'Cầu Nhật Tân', 'cau-nhat-tan', 'Hạ tầng kết nối', 'Võ Chí Công, Phú Thượng, Tây Hồ, Hà Nội', 21.0938, 105.8211, 'Cửa ngõ phía Bắc kết nối Đông Anh và sân bay Nội Bài', false, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z'),
('10000000-0000-4000-8000-000000000008', 'Cầu Thăng Long', 'cau-thang-long', 'Hạ tầng kết nối', 'Phạm Văn Đồng, Đông Ngạc, Bắc Từ Liêm, Hà Nội', 21.0975, 105.7867, 'Trục Vành đai 3 trên cao kết nối Bắc Thăng Long', false, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z'),
('10000000-0000-4000-8000-000000000009', 'Công viên Hòa Bình', 'cong-vien-hoa-binh', 'Công viên & Cảnh quan', 'Phạm Văn Đồng, Xuân Đỉnh, Bắc Từ Liêm, Hà Nội', 21.0641, 105.7878, 'Công viên cây xanh và hồ điều hòa 20 ha', false, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z'),
('10000000-0000-4000-8000-000000000010', 'Công viên nước Hồ Tây', 'cong-vien-nuoc-ho-tay', 'Mua sắm & Giải trí', '614 Lạc Long Quân, Nhật Tân, Tây Hồ, Hà Nội', 21.0736, 105.8184, 'Tổ hợp vui chơi giải trí ven Hồ Tây', false, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z'),
('10000000-0000-4000-8000-000000000011', 'Samsung R&D Center Starlake', 'samsung-r-d-center-starlake', 'Trung tâm & Hành chính', 'Lô B1CC1, KĐT Tây Hồ Tây (Starlake), Bắc Từ Liêm, Hà Nội', 21.0558, 105.7924, 'Trung tâm R&D lớn nhất Đông Nam Á của Samsung', false, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z'),
('10000000-0000-4000-8000-000000000012', 'Trung tâm Ngoại Giao Đoàn', 'trung-tam-ngoai-giao-doan', 'Trung tâm & Hành chính', 'Xuân Tảo, Bắc Từ Liêm, Hà Nội', 21.0663, 105.7966, 'Khu đoàn ngoại giao và cụm đại sứ quán quốc tế', false, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z'),
('10000000-0000-4000-8000-000000000013', 'Hồ Hoàn Kiếm', 'ho-hoan-kiem', 'Trung tâm & Hành chính', 'Đinh Tiên Hoàng, Hoàn Kiếm, Hà Nội', 21.0288, 105.8525, 'Trung tâm lịch sử và lõi hành chính Thủ đô', true, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z'),
('10000000-0000-4000-8000-000000000014', 'Bệnh viện Tim Hà Nội CS2', 'benh-vien-tim-ha-noi-cs2', 'Y tế & Sức khỏe', 'Võ Chí Công, Xuân La, Tây Hồ, Hà Nội', 21.0638, 105.8058, 'Bệnh viện chuyên khoa tim mạch tuyến đầu', false, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z'),
('10000000-0000-4000-8000-000000000015', 'Bệnh viện E', 'benh-vien-e', 'Y tế & Sức khỏe', '89 Trần Cung, Nghĩa Tân, Cầu Giấy, Hà Nội', 21.0512, 105.7888, 'Bệnh viện đa khoa trung ương hạng I', false, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z'),
('10000000-0000-4000-8000-000000000016', 'Bệnh viện Thu Cúc Thụy Khuê', 'benh-vien-thu-cuc-thuy-khue', 'Y tế & Sức khỏe', '286 Thụy Khuê, Bưởi, Tây Hồ, Hà Nội', 21.0457, 105.8142, 'Bệnh viện đa khoa quốc tế ven Hồ Tây', false, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z'),
('10000000-0000-4000-8000-000000000017', 'Ga Metro số 2 Nam Thăng Long', 'ga-metro-so-2-nam-thang-long', 'Hạ tầng kết nối', 'KĐT Ciputra, Phú Thượng, Tây Hồ, Hà Nội', 21.0734, 105.7982, 'Ga đầu tuyến Metro số 2 Nam Thăng Long - Trần Hưng Đạo', false, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z'),
('10000000-0000-4000-8000-000000000018', 'Sân Golf Ciputra', 'san-golf-ciputra', 'Công viên & Cảnh quan', 'Ciputra Club, Xuân Đỉnh, Bắc Từ Liêm, Hà Nội', 21.0796, 105.7989, 'Sân tập golf và câu lạc bộ thể thao Ciputra Club', false, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z'),
('10000000-0000-4000-8000-000000000019', 'Phủ Tây Hồ', 'phu-tay-ho', 'Công viên & Cảnh quan', '52 Đặng Thai Mai, Quảng An, Tây Hồ, Hà Nội', 21.0579, 105.8185, 'Bán đảo Quảng An và không gian văn hóa Hồ Tây', false, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z'),
('10000000-0000-4000-8000-000000000020', 'Lotte Center Liễu Giai', 'lotte-center-lieu-giai', 'Mua sắm & Giải trí', '54 Liễu Giai, Cống Vị, Ba Đình, Hà Nội', 21.0319, 105.8126, 'Tổ hợp văn phòng hạng A, khách sạn và TTTM Ba Đình', true, '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z');
