-- Seed initial articles migrated from web/content/*.mdx

INSERT OR IGNORE INTO "articles" ("id", "slug", "title", "category", "excerpt", "summary", "methodology", "content", "cover_url", "read_time", "author", "author_url", "reviewer", "reviewer_url", "sources", "indexable", "status", "published_at", "created_at", "updated_at") VALUES ('488522dd-e103-4ca5-8764-2117490485b8', 'gia-can-ho-tay-ho-2026', 'Báo Cáo Biến Động Giá Căn Hộ Hạng Sang Tây Hồ 2026', 'Thị trường', 'Phân tích xu hướng tăng trưởng giá tại trục Lạc Long Quân - Võ Chí Công và dự báo thị trường cuối năm 2026.', 'Bản thảo hiện chưa có đủ nguồn và phương pháp để xác nhận các số liệu hoặc dự báo; không nên dùng làm căn cứ đầu tư.', 'Nội dung đang chờ người biên tập xác minh bộ dữ liệu giá, phạm vi mẫu và phương pháp tính trước khi công bố để lập chỉ mục.', '## Toàn cảnh mặt bằng giá khu vực

Trong 2 năm qua, khu vực Tây Hồ đã thiết lập một mặt bằng giá mới. Sự xuất hiện của các tổ hợp đa tiện ích từ các chủ đầu tư ngoại đã đẩy kỳ vọng của thị trường lên cao.

<ChartEngine 
  type="area"
  title="Tăng trưởng giá bán trung bình (triệu/m2)"
  data=''[{"year":"2023","price":85},{"year":"2024","price":110}]''
  xKey="year"
  yKey="price"
  unit="Tr/m2"
/>


<ExpertInsight>
  Mức giá 150-180 triệu/m2 sẽ sớm trở thành mức giá "bình thường mới" cho các dự án sở hữu tầm nhìn trực diện Hồ Tây.
</ExpertInsight>

## So sánh các dự án trọng điểm

Dưới đây là bảng so sánh giá giao dịch thực tế Quý 1/2026:

<DataTable 
  title="Top Dự Án Thanh Khoản Tốt Nhất"
  columns=''[
  { "key": "name", "header": "Tên Dự Án" },
  { "key": "price", "header": "Giá (Tr/m2)", "align": "right" },
  { "key": "growth", "header": "Tăng trưởng", "align": "right" }
]''
  data=''[
  { "name": "Heritage West Lake", "price": 165, "growth": "+12%" },
  { "name": "Starlake H9", "price": 140, "growth": "+15%" },
  { "name": "Lotte The Zen", "price": 155, "growth": "+10%" }
]''
/>

<div className="print:break-after-page" />

## Nhận định từ Hồ Sơ Chung Cư
Khách hàng nên ưu tiên các dự án đã bàn giao và có sổ đỏ trong giai đoạn này để đảm bảo an toàn vốn.', 'https://images.unsplash.com/photo-1582407947304-fd86f028f716?q=80&w=2000', '8 phút đọc', NULL, NULL, NULL, NULL, '[]', false, 'PUBLISHED', '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z', '2026-04-15T00:00:00.000Z');

INSERT OR IGNORE INTO "articles" ("id", "slug", "title", "category", "excerpt", "summary", "methodology", "content", "cover_url", "read_time", "author", "author_url", "reviewer", "reviewer_url", "sources", "indexable", "status", "published_at", "created_at", "updated_at") VALUES ('e529c45e-f8e0-4a05-8522-6118ca01bd68', 'phong-thuy-nha-o-2026', 'Phong Thủy Nhà Ở 2026: Vận 9 Và Những Lưu Ý', 'Phong thủy', 'Bước vào giai đoạn giữa của Vận 9 (Cửu Tử), phong thủy nhà ở cần tập trung vào yếu tố Hỏa và sự minh bạch.', 'Bản thảo chưa xác minh tác giả, nguồn và cơ sở phương pháp; nội dung không nên được xem là tư vấn chuyên môn.', 'Nội dung đang chờ xác định người chịu trách nhiệm, phạm vi luận giải và nguồn tham chiếu trước khi công bố để lập chỉ mục.', '## Năng lượng Vận 9 trong không gian sống

Vận 9 thuộc hành Hỏa, tượng trưng cho ánh sáng, sự văn minh và công nghệ. Trong bất động sản, đây là kỷ nguyên của các **Smart Home** và kiến trúc kính hiện đại.

### Các hướng tốt trong năm 2026
Dựa trên phi tinh đồ, các hướng sau đây sẽ mang lại vượng khí cho gia chủ:

1. **Hướng Nam:** Chủ về danh tiếng và sự thăng tiến.
2. **Hướng Bắc:** Chủ về tài lộc và sự chuyển dịch thông minh.

<ExpertInsight>
  "Trong Vận 9, ánh sáng tự nhiên và luồng khí lưu thông còn quan trọng hơn cả việc đặt gương hay đá phong thủy."
</ExpertInsight>

<div className="print:break-before-page" />

## Cơ cấu ưu tiên của gia chủ hiện đại

Chúng tôi đã khảo sát 1000 khách hàng VIP về tiêu chí chọn nhà trong năm nay:

<ChartEngine 
  type="pie"
  title="Tiêu chí ưu tiên khi mua nhà 2026"
  data=''[
  {
    "name": "Môi trường sống",
    "value": 40
  },
  {
    "name": "An ninh công nghệ",
    "value": 30
  },
  {
    "name": "Phong thủy",
    "value": 20
  },
  {
    "name": "Tiện ích khác",
    "value": 10
  }
]''
  xKey="name"
  yKey="value"
/>

---

**Hồ Sơ Chung Cư** luôn đồng hành cùng anh/chị trong việc tìm kiếm một không gian sống vừa tiện nghi, minh bạch pháp lý và hài hòa về năng lượng.', 'https://images.unsplash.com/photo-1507652313519-d45301827496?q=80&w=2000', '12 phút đọc', NULL, NULL, NULL, NULL, '[]', false, 'PUBLISHED', '2026-04-25T00:00:00.000Z', '2026-04-25T00:00:00.000Z', '2026-04-25T00:00:00.000Z');

INSERT OR IGNORE INTO "articles" ("id", "slug", "title", "category", "excerpt", "summary", "methodology", "content", "cover_url", "read_time", "author", "author_url", "reviewer", "reviewer_url", "sources", "indexable", "status", "published_at", "created_at", "updated_at") VALUES ('71830f9e-217a-48f1-8a8d-f42196da4a05', 'quy-hoach-vong-dai-4', 'Tác Động Của Vành Đai 4 Đến Bất Động Sản Phía Tây', 'Quy hoạch', 'Khám phá cách mạng hạ tầng phía Tây Hà Nội khi Vành đai 4 chính thức thông xe kỹ thuật.', 'Các mốc tiến độ và số liệu trong bản thảo chưa được đối chiếu với nguồn chính thức; bài được giữ noindex cho đến khi hoàn tất kiểm duyệt.', 'Nội dung đang chờ đối chiếu văn bản và nguồn tiến độ chính thức, ghi ngày truy cập và phân biệt dữ kiện với dự báo tác động thị trường.', '<ProjectHighlight 
  items=''[
  { "label": "Tổng mức đầu tư", "value": "85.000 Tỷ" },
  { "label": "Tổng chiều dài", "value": "112.8 km" },
  { "label": "Ngày thông xe", "value": "Quý 4/2026" },
  { "label": "Vùng ảnh hưởng", "value": "Hoài Đức, Mê Linh, Hà Đông" }
]''
/>

## Điểm nóng đầu tư mới

Vành đai 4 không chỉ là một con đường, nó là trục xương sống khai mở những quỹ đất mới. 

<TwoColumn>
  <div>
    <h3 className="text-lg font-semibold mb-3">
      Dịch chuyển dòng vốn
    </h3>
      Dòng tiền đang có xu hướng rời bỏ các khu vực trung tâm chật chội...
    <ul className="list-disc pl-5 space-y-1 text-slate-600">
      <li>Giá đất nền tăng 20%</li>
      <li>Logistics bùng nổ</li>
      <li>Khu công nghiệp xanh</li>
    </ul>
  </div>

  <SafeImage
    src="https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1000"
    caption="Hạ tầng phía Tây đang thay đổi từng ngày."
    alt="Hạ tầng khu vực phía Tây Hà Nội"
  />
</TwoColumn>

<ContactCta 
  title="Nhận bản đồ quy hoạch chi tiết"
  description="Chúng tôi sở hữu bản đồ quy hoạch 1/500 các khu vực nóng nhất dọc Vành đai 4."
/>', 'https://images.unsplash.com/photo-1449824913935-59a10b8d2000?q=80&w=2000', '6 phút đọc', NULL, NULL, NULL, NULL, '[]', false, 'PUBLISHED', '2026-04-20T00:00:00.000Z', '2026-04-20T00:00:00.000Z', '2026-04-20T00:00:00.000Z');
