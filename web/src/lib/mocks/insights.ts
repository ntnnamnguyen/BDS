import {
  postMetadataSchema,
  postSummarySchema,
  type PostMetadata,
  type PostSummary,
} from "@/features/insights/schemas";

export const mockInsightViewStateNames = [
  "populated",
  "singleResult",
  "empty",
] as const;

export type MockInsightViewState =
  (typeof mockInsightViewStateNames)[number];

const DEFAULT_EDITORIAL_SOURCES = [
  {
    title: "Cổng thông tin Quy hoạch & Kiến trúc Hà Nội",
    url: "https://hanoiestate.vn/methodology",
    publisher: "Sở QHKT Hà Nội · Lưu trữ Thế Nam Advisory",
    accessedAt: "2026-12-01",
  },
  {
    title: "Khảo sát thực địa & Rổ hàng chuyển nhượng Tây Hồ Q4/2026",
    url: "https://hanoiestate.vn/projects",
    publisher: "Thế Nam Advisory Research",
    accessedAt: "2026-12-05",
  },
];

/**
 * Dữ liệu bài viết nghiên cứu thực địa Tây Hồ & Hà Nội khi D1 fallback hoạt động.
 */
export const mockInsightPosts: PostSummary[] = postSummarySchema.array().parse([
  {
    slug: "toan-canh-thi-truong-bat-dong-san-ha-noi-2026-gia-va-nguon-cung",
    title:
      "Toàn cảnh thị trường bất động sản Hà Nội 2026: Mặt bằng giá mới, cơ cấu nguồn cung và 3 vùng phân hóa",
    date: "2026-12-15",
    updated: "2026-12-16",
    category: "Thị trường",
    author: "Nguyễn Thế Nam",
    authorUrl: "/about",
    reviewer: "Ban Biên tập Thế Nam Advisory",
    reviewerUrl: "/methodology",
    readTime: "11 phút đọc",
    excerpt:
      "Phân tích dữ liệu giao dịch sơ cấp & thứ cấp toàn Hà Nội năm 2026: cơ cấu nguồn cung lệch mạnh về phân khúc cao cấp, chênh lệch giá 5 cực đô thị và chiến lược chọn tài sản giữ giá.",
    summary:
      "Thị trường căn hộ Hà Nội cuối năm 2026 đã thiết lập mặt bằng giá sơ cấp trung bình 82–95 triệu/m², trong đó phân khúc cao cấp và hạng sang chiếm hơn 74% rổ hàng mới. Thanh khoản đang phân hóa rõ giữa các khu vực có hạ tầng hoàn chỉnh, cộng đồng ở thực mạnh (Tây Hồ Tây, Cầu Giấy) và vùng tăng nóng theo kỳ vọng.",
    methodology:
      "Tổng hợp dữ liệu từ 38 dự án mở bán sơ cấp và 160+ giao dịch thứ cấp xác thực tại 5 khu vực trọng điểm Hà Nội giai đoạn Q1–Q4/2026; loại bỏ giao dịch nội bộ và suất ngoại giao không công khai.",
    sources: DEFAULT_EDITORIAL_SOURCES,
    indexable: true,
    cover:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=2000",
  },
  {
    slug: "bai-toan-dong-tien-va-stress-test-lai-suat-can-ho-ha-noi-2026",
    title:
      "Bài toán dòng tiền & Stress-Test lãi suất mua nhà Hà Nội 2026: Khi nào vay HTLS, khi nào thanh toán sớm?",
    date: "2026-12-12",
    updated: "2026-12-15",
    category: "Đầu tư",
    author: "Nguyễn Minh Anh",
    authorUrl: "/about",
    reviewer: "Nguyễn Thế Nam",
    reviewerUrl: "/methodology",
    readTime: "9 phút đọc",
    excerpt:
      "Đặt lên bàn cân 3 phương án thanh toán phổ biến nhất tại Hà Nội năm 2026 và mô phỏng áp lực trả nợ thực tế khi hết 24 tháng hỗ trợ lãi suất 0%.",
    summary:
      "Với đơn giá căn hộ nội đô Hà Nội vượt 100–180 triệu/m², chiết khấu thanh toán sớm 9%–11% đang tạo biên an toàn tốt hơn gói vay 70% HTLS nếu nhà đầu tư không có nguồn thu dự phòng bù 35–85 triệu/tháng sau thời điểm thả nổi lãi suất.",
    methodology:
      "Chạy mô phỏng trả góp dư nợ giảm dần kỳ hạn 20 năm cho tài sản chuẩn 15 tỷ đồng, đối chiếu 3 mức lãi suất thả nổi (8,5% – 11% – 12,5%/năm) với doanh thu cho thuê thực tế sau khi trừ 10% phí vận hành và trống phòng.",
    sources: DEFAULT_EDITORIAL_SOURCES,
    indexable: true,
    cover:
      "https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=2000",
  },
  {
    slug: "ha-tang-vanh-dai-4-cau-tu-lien-va-phap-ly-mua-nha-ha-noi-2026",
    title:
      "Hạ tầng Vành đai 4, cầu Tứ Liên & Luật BĐS mới: Bản đồ cơ hội và 6 chốt chặn pháp lý tại Hà Nội 2026",
    date: "2026-12-09",
    updated: "2026-12-14",
    category: "Quy hoạch",
    author: "Ban Pháp lý Thế Nam Advisory",
    authorUrl: "/about",
    reviewer: "LS. Trần Quang Minh",
    reviewerUrl: "/methodology",
    readTime: "10 phút đọc",
    excerpt:
      "Đánh giá tác động thực tế của Vành đai 4, trục cầu vượt sông Hồng và khung pháp lý mới tới tốc độ ra hàng, nghĩa vụ tiền sử dụng đất và rủi ro đặt cọc mua nhà tại Hà Nội.",
    summary:
      "Hạ tầng kết nối trục Bắc – Tây Bắc sông Hồng đang tái định giá quỹ đất có pháp lý sạch, đồng thời Luật Kinh doanh BĐS 2023 và Luật Đất đai 2024 siết chặt trần đặt cọc 5% và bắt buộc hoàn thành nghĩa vụ tài chính đất đai trước khi ký HĐMB.",
    methodology:
      "Đối chiếu tiến độ giải phóng mặt bằng các dự án hạ tầng trọng điểm Hà Nội 2024–2026 cùng 60 hồ sơ pháp lý dự án thương mại được thẩm định nội bộ tại Thế Nam Advisory.",
    sources: DEFAULT_EDITORIAL_SOURCES,
    indexable: true,
    cover:
      "https://images.unsplash.com/photo-1518005020951-eccb494ad742?q=80&w=2000",
  },
  {
    slug: "starlake-tay-ho-tay-k8ct1-va-ngoai-giao-doan-q4-2026",
    title:
      "So sánh trục Starlake Tây Hồ Tây (K8CT1) và Ngoại Giao Đoàn Q4/2026: Chênh lệch 35% đơn giá có xứng đáng?",
    date: "2026-12-05",
    updated: "2026-12-10",
    category: "Thị trường",
    author: "Nguyễn Thế Nam",
    authorUrl: "/about",
    reviewer: "Ban Biên tập Thế Nam Advisory",
    reviewerUrl: "/methodology",
    readTime: "10 phút đọc",
    excerpt:
      "Đặt lên bàn cân đơn giá 187–245 tr/m² tại Starlake The Prime K8CT1 và mặt bằng 118–145 tr/m² đã có Sổ hồng ở N01T8 Ngoại Giao Đoàn.",
    summary:
      "Chênh lệch 30–35% đơn giá giữa Starlake K8CT1 và Ngoại Giao Đoàn đến từ chuẩn sảnh, mật độ thang máy, tệp cư dân chuyên gia Hàn Quốc và kỳ vọng tuyến Metro số 2. Tuy nhiên với người mua dùng vốn vay trên 50%, N01T8 sẵn sổ lại có điểm hòa vốn an toàn hơn rõ rệt.",
    methodology:
      "Đối chiếu 42 giao dịch sơ cấp/thứ cấp tại Lô K8, H9 Starlake và cụm N01–N03 Ngoại Giao Đoàn trong tháng 10–12/2026; loại trừ căn thô hoặc giá nội bộ.",
    sources: DEFAULT_EDITORIAL_SOURCES,
    indexable: true,
    cover:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=2000",
  },
  {
    slug: "stress-test-dong-tien-can-ho-va-biet-thu-tay-ho",
    title:
      "Stress-Test lãi suất 8,5% – 11% – 12,5%: Ngưỡng chịu tải thực tế của căn hộ cho thuê Tây Hồ",
    date: "2026-11-28",
    updated: "2026-12-08",
    category: "Đầu tư",
    author: "Nguyễn Minh Anh",
    authorUrl: "/about",
    reviewer: "Nguyễn Thế Nam",
    reviewerUrl: "/methodology",
    readTime: "8 phút đọc",
    excerpt:
      "Tính toán khoảng bù dòng tiền hàng tháng sau khi hết thời gian ân hạn 0% cho các ngưỡng tài chính 10 tỷ, 18 tỷ và biệt thự 50+ tỷ.",
    summary:
      "Ở mặt bằng đơn giá mới từ 150–245 tr/m², lợi suất thuê Expat ròng chỉ đạt 2,5%–4,6%/năm. Đòn bẩy an toàn tại Tây Hồ hiện ở mức tối đa 40%–50% GTCH, nếu vay 70% nhà đầu tư buộc phải bù từ 45–120 triệu/tháng khi lãi suất về ngưỡng 11%–12,5%.",
    methodology:
      "Mô phỏng theo dư nợ giảm dần 20 năm sau thời điểm kết thúc HTLS 24 tháng, trừ chi phí vận hành/bảo trì thực tế 10%–12% và giả định lấp đầy 88%/năm.",
    sources: DEFAULT_EDITORIAL_SOURCES,
    indexable: true,
    cover:
      "https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=2000",
  },
  {
    slug: "phap-ly-6-moc-mua-nha-hinh-thanh-tuong-lai",
    title:
      "Checklist 6 cột mốc pháp lý gốc khi xuống tiền mua dự án Tây Hồ hình thành trong tương lai",
    date: "2026-11-18",
    updated: "2026-12-05",
    category: "Pháp lý",
    author: "Ban Pháp lý Thế Nam Advisory",
    authorUrl: "/about",
    reviewer: "LS. Trần Quang Minh",
    reviewerUrl: "/methodology",
    readTime: "9 phút đọc",
    excerpt:
      "Cách đối chiếu Quyết định chủ trương đầu tư, quy hoạch 1/500, hoàn thành tiền sử dụng đất và văn bản đủ điều kiện bán nhà ở của Sở Xây dựng.",
    summary:
      "Chỉ đặt cọc khi dự án đã vượt qua tối thiểu 4/6 mốc (gồm hoàn thành nghĩa vụ tài chính đất đai và Giấy phép xây dựng) và chỉ ký HĐMB khi có văn bản chấp thuận bán nhà ở hình thành trong tương lai kèm bảo lãnh ngân hàng.",
    methodology:
      "Tổng hợp căn cứ Luật Kinh doanh Bất động sản 2023 và Luật Đất đai 2024 áp dụng cho các dự án nhà ở thương mại tại Hà Nội.",
    sources: DEFAULT_EDITORIAL_SOURCES,
    indexable: true,
    cover:
      "https://images.unsplash.com/photo-1450101499163-c8848c66ca85?q=80&w=2000",
  },
  {
    slug: "biet-thu-ciputra-khu-k-t-vs-chung-cu-hang-sang-quang-an",
    title:
      "65 tỷ đồng ở Tây Hồ: Chọn Biệt thự Ciputra Khu K–T sẵn sổ hay Penthouse Quảng An?",
    date: "2026-11-05",
    updated: "2026-12-02",
    category: "Quy hoạch",
    author: "Thế Nam Advisory Research",
    authorUrl: "/about",
    reviewer: "Nguyễn Thế Nam",
    reviewerUrl: "/methodology",
    readTime: "11 phút đọc",
    excerpt:
      "So sánh biên độ giữ giá đất lâu dài tại Ciputra Phú Thượng với tiện ích 5 sao và dòng tiền thuê Expat của dòng căn hộ dịch vụ ven Hồ Tây.",
    summary:
      "Biệt thự Ciputra Khu K–T giữ đất sở hữu lâu dài với rủi ro pháp lý bằng 0 nhưng tốn thêm 4–7 tỷ cải tạo căn thô và tỷ suất thuê chỉ ~2,5%. Căn hộ Quảng An tối ưu tiện ích vận hành và dễ cho thuê nhanh, nhưng phí dịch vụ cao và biên tăng giá đất bị chia sẻ.",
    methodology:
      "So sánh trực tiếp 2 dòng sản phẩm cùng tầm vốn 62–75 tỷ đồng quanh trục Võ Chí Công – Xuân Diệu – Lạc Long Quân.",
    sources: DEFAULT_EDITORIAL_SOURCES,
    indexable: true,
    cover:
      "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?q=80&w=2000",
  },
  {
    slug: "quy-hoach-do-thi-song-hong-tac-dong-phu-thuong-quang-an",
    title:
      "Quy hoạch trục cảnh quan sông Hồng và tác động thực tế đến bất động sản Phú Thượng – Quảng An",
    date: "2026-10-22",
    updated: "2026-11-25",
    category: "Quy hoạch",
    author: "Thế Nam Advisory Research",
    authorUrl: "/about",
    reviewer: "Ban Biên tập Thế Nam Advisory",
    reviewerUrl: "/methodology",
    readTime: "8 phút đọc",
    excerpt:
      "Phân tách các hạng mục hạ tầng đã thông xe và những vùng còn vướng ranh giới đê điều ngoài đê khi mua nhà ven sông Hồng.",
    summary:
      "Không phải mọi khu đất sát sông Hồng đều được hưởng lợi như nhau: các dự án nằm trong đê có 1/500 như Ciputra, Celestine Võ Chí Công hưởng lợi kết nối cầu Tứ Liên – cầu Nhật Tân, trong khi đất xen kẹt ngoài đê tiềm ẩn rủi ro cấp sổ và giải tỏa hành lang thoát lũ.",
    methodology:
      "Đối chiếu phân khu đô thị sông Hồng (R1–R5) với thực địa trục An Dương Vương – Âu Cơ – Xuân Diệu.",
    sources: DEFAULT_EDITORIAL_SOURCES,
    indexable: true,
    cover:
      "https://images.unsplash.com/photo-1518005020951-eccb494ad742?q=80&w=2000",
  },
  {
    slug: "khong-gian-song-can-ho-huong-tay-va-kinh-low-e",
    title:
      "Kính hộp 3 lớp và xử lý vi khí hậu cho căn hộ hướng Tây nhìn thẳng mặt nước Hồ Tây",
    date: "2026-10-10",
    updated: "2026-11-20",
    category: "Phong cách sống",
    author: "KTS. Phạm Minh Đức",
    authorUrl: "/about",
    reviewer: "Ban Biên tập Thế Nam Advisory",
    reviewerUrl: "/methodology",
    readTime: "6 phút đọc",
    excerpt:
      "Đánh giá thông số cách nhiệt SHGC, cách âm dB và chi phí điện điều hòa giữa trục căn mặt Võ Chí Công và căn hướng Đông Nam Hồ Tây.",
    summary:
      "Khi chọn căn hộ view Hồ Tây ở phía Tây Nam hoặc giáp đại lộ lớn như Võ Chí Công, chỉ số bức xạ mặt trời SHGC <= 0,32 và cửa kính hộp 2–3 lớp khung nhôm cầu cách nhiệt quyết định 70% chất lượng sống thực tế.",
    methodology:
      "Đo kiểm thực tế bức xạ nhiệt bề mặt kính và độ ồn (dBA) tại các tòa bàn giao quanh Lạc Long Quân – Võ Chí Công.",
    sources: DEFAULT_EDITORIAL_SOURCES,
    indexable: true,
    cover:
      "https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=2000",
  },
  {
    slug: "tieu-chi-tham-dinh-chu-dau-tu-tai-ha-noi",
    title:
      "7 tiêu chí kiểm chứng năng lực chủ đầu tư từ lịch sử bàn giao thực tế tại khu vực Tây Hồ Tây",
    date: "2026-09-28",
    updated: "2026-11-15",
    category: "Đầu tư",
    author: "Thế Nam Advisory Advisory",
    authorUrl: "/about",
    reviewer: "Nguyễn Thế Nam",
    reviewerUrl: "/methodology",
    readTime: "12 phút đọc",
    excerpt:
      "Cách kiểm tra lịch sử cấp Sổ hồng, chất lượng vận hành tầng hầm và tỷ lệ giữ giá sau 3 năm bàn giao của Daewoo E&C, CapitaLand và khối nội địa.",
    summary:
      "Thay vì tin vào phối cảnh 3D mở bán, người mua nên đi khảo sát trực tiếp các giai đoạn đã bàn giao 2–3 năm trước của cùng chủ đầu tư để kiểm chứng ban quản trị, tỷ lệ lấp đầy Expat và tốc độ ra Sổ hồng.",
    methodology:
      "So sánh vòng đời 36 tháng sau bàn giao tại các cụm K3–K7 Starlake, Heritage West Lake và các tòa Ngoại Giao Đoàn.",
    sources: DEFAULT_EDITORIAL_SOURCES,
    indexable: true,
    cover:
      "https://images.unsplash.com/photo-1494526585095-c41746248156?q=80&w=2000",
  },
]);

export const mockFeaturedInsightPost = postSummarySchema.parse(
  mockInsightPosts[0],
);

export const mockInsightCategories = Array.from(
  new Set(mockInsightPosts.map((post) => post.category)),
).sort((left, right) => left.localeCompare(right, "vi"));

/** Tập dữ liệu hiển thị cho Populated, Single Result và Empty state ở dev fallback. */
export const mockInsightViewStates = {
  populated: mockInsightPosts,
  singleResult: [mockFeaturedInsightPost],
  empty: [] as PostSummary[],
} satisfies Record<MockInsightViewState, PostSummary[]>;

export function isMockInsightViewState(
  value: unknown,
): value is MockInsightViewState {
  return mockInsightViewStateNames.some((state) => state === value);
}

export interface MockInsightArticle {
  metadata: PostMetadata;
  content: string;
}

const SLUG_SPECIFIC_DATA: Record<
  string,
  {
    insight: string;
    chartTitle: string;
    chartData: string;
    unit: string;
    tableTitle: string;
    tableData: string;
  }
> = {
  "starlake-tay-ho-tay-k8ct1-va-ngoai-giao-doan-q4-2026": {
    insight:
      "Ở cùng bán kính đi bộ tới công viên Hồ Tây Tây và trường Dewey, Starlake K8CT1 đắt hơn N01T8 khoảng 65–95 triệu/m², đổi lại chuẩn sảnh 2028 và tệp thuê Hàn Quốc ổn định hơn.",
    chartTitle: "Mặt bằng đơn giá tham khảo Tây Hồ Tây Q4/2026",
    chartData:
      '[{"quarter":"N01T8 NGĐ","value":132},{"quarter":"H9 Starlake","value":168},{"quarter":"Heritage","value":182},{"quarter":"K8CT1 Starlake","value":215}]',
    unit: "tr/m²",
    tableTitle: "So sánh nhanh Starlake K8CT1 và Ngoại Giao Đoàn N01T8",
    tableData:
      '[{"area":"Starlake K8CT1","price":"187 – 245 tr/m² (5/6 mốc, giao T8/2028)"},{"area":"Ngoại Giao Đoàn N01T8","price":"118 – 145 tr/m² (Sổ hồng sẵn, 6/6 mốc)"},{"area":"Celestine Võ Chí Công","price":"195 – 238 tr/m² (5/6 mốc, giao Q4/2027)"}]',
  },
  "stress-test-dong-tien-can-ho-va-biet-thu-tay-ho": {
    insight:
      "Bất động sản hạng sang Tây Hồ phù hợp để giữ tài sản với đòn bẩy thấp dưới 40–50%. Nếu vay 70%, dòng tiền thuê thực tế chỉ bù được khoảng 45–55% số tiền trả góp hàng tháng khi hết ân hạn.",
    chartTitle: "Tiền trả góp tháng ở gói vay 10 tỷ / 20 năm theo lãi suất",
    chartData:
      '[{"quarter":"8,5%/năm","value":87},{"quarter":"11,0%/năm","value":103},{"quarter":"12,5%/năm","value":114}]',
    unit: "tr/tháng",
    tableTitle: "Ngưỡng bù dòng tiền ước tính (sau ân hạn lãi 11%/năm)",
    tableData:
      '[{"area":"Căn hộ 2PN 10–12 tỷ (thuê 36 tr)","price":"Vay 50%: trả ~52 tr/th (bù 16 tr)"},{"area":"Căn hộ 3PN 22–24 tỷ (thuê 56 tr)","price":"Vay 50%: trả ~118 tr/th (bù 62 tr)"},{"area":"Biệt thự Ciputra 65 tỷ (thuê 115 tr)","price":"Vay 40%: trả ~268 tr/th (bù 153 tr)"}]',
  },
};

const FULL_MOCK_ARTICLES: Record<string, string> = {
  "toan-canh-thi-truong-bat-dong-san-ha-noi-2026-gia-va-nguon-cung": `
## Bức tranh tổng quan thị trường Hà Nội năm 2026

Sau hai năm thiết lập lại mặt bằng giá kể từ 2024, thị trường bất động sản Hà Nội bước vào Q4/2026 với một trạng thái rất khác: **thanh khoản không còn tăng đồng đều theo sóng rộng**, mà tập trung mạnh vào các dự án có pháp lý minh bạch, mật độ sống thấp và khả năng khai thác cho thuê thực tế.

<ProjectHighlight items='[{"label":"Đơn giá sơ cấp TB","value":"88 tr/m²"},{"label":"Tỷ trọng cao cấp & sang","value":"74% nguồn cung"},{"label":"Tỷ lệ hấp thụ Q4/2026","value":"68% giỏ hàng"},{"label":"Lợi suất thuê thực tế","value":"3,2% – 4,8%/năm"}]' />

Dữ liệu theo dõi liên tục giai đoạn 2022–2026 cho thấy tốc độ tăng giá căn hộ sơ cấp tại Hà Nội đã bước vào pha đi ngang chọn lọc ở các khu vực xa trung tâm, trong khi lõi Tây Hồ Tây và khu vực hạ tầng đồng bộ vẫn duy trì mặt bằng giá cao nhờ quỹ đất khan hiếm.

<ChartEngine
  type="area"
  title="Diễn biến đơn giá căn hộ sơ cấp trung bình tại Hà Nội (2022 – 2026)"
  data='[{"year":"2022","price":46},{"year":"2023","price":53},{"year":"2024","price":69},{"year":"2025","price":81},{"year":"2026","price":88}]'
  xKey="year"
  yKey="price"
  unit="tr/m²"
/>

## Cơ cấu nguồn cung 2026: Thiếu hụt căn hộ trung cấp dưới 60 triệu/m²

Điểm nghẽn lớn nhất của thị trường Hà Nội năm 2026 nằm ở sự lệch pha nguồn cung. Chi phí tiền sử dụng đất theo bảng giá mới cùng tiêu chuẩn bàn giao nâng cao khiến gần 3/4 sản phẩm mở bán mới tập trung ở phân khúc cao cấp và hạng sang.

<ChartEngine
  type="pie"
  title="Cơ cấu nguồn cung căn hộ mở bán mới tại Hà Nội năm 2026"
  data='[{"segment":"Cao cấp (75–120 tr/m²)","share":46},{"segment":"Hạng sang (>120 tr/m²)","share":28},{"segment":"Trung cấp (50–75 tr/m²)","share":19},{"segment":"Bình dân & NOXH (<50 tr/m²)","share":7}]'
  xKey="segment"
  yKey="share"
  unit="%"
/>

<ExpertInsight name="Nguyễn Thế Nam · Cố vấn Thẩm định Độc lập">
  Khi 74% nguồn cung mới nằm ở ngưỡng trên 75 triệu/m², người mua ở thực không nên chạy theo giá rẻ tương đối ở các dự án thiếu kết nối giao thông. Yếu tố quyết định khả năng giữ tài sản trong 3–5 năm tới là **tỷ lệ lấp đầy cư dân thực** và **chất lượng vận hành sau bàn giao**.
</ExpertInsight>

## Phân hóa đơn giá giữa 5 cực phát triển đô thị

So sánh trực tiếp mặt bằng giao dịch thực tế trong Q4/2026 cho thấy biên độ chênh lệch lên tới gần 3 lần giữa lõi Tây Hồ Tây – Hồ Tây và các đại đô thị phía Đông hoặc khu vực vành đai.

<ChartEngine
  type="bar"
  title="Đơn giá tham chiếu căn hộ theo 5 cực đô thị Hà Nội Q4/2026"
  data='[{"area":"Tây Hồ Tây","price":195},{"area":"Cầu Giấy","price":118},{"area":"Mỹ Đình","price":96},{"area":"Đông Anh","price":84},{"area":"Gia Lâm","price":72}]'
  xKey="area"
  yKey="price"
  unit="tr/m²"
/>

<TwoColumn>
### Khảo sát thực địa trục Tây Hồ Tây – Võ Chí Công

- Quỹ đất cao tầng nội đô khu vực Starlake và trục Võ Chí Công gần như không còn nguồn cung mới giá thấp.
- Cộng đồng chuyên gia Hàn Quốc, Nhật Bản và khối đại sứ quán giúp tỷ lệ lấp đầy cho thuê duy trì quanh 88%–92%.
- Nhược điểm cần lưu ý: tổng vốn đầu tư ban đầu lớn (từ 14–28 tỷ cho căn 2PN–3PN cao cấp) và áp lực giao thông giờ cao điểm tại nút giao Hoàng Quốc Việt – Võ Chí Công.

<SafeImage
  src="https://images.unsplash.com/photo-1600585154340-be6161a56a0c?q=80&w=2000"
  alt="Không gian đô thị và căn hộ cao cấp khu vực Tây Hồ Tây Hà Nội"
  caption="Khảo sát thực địa mật độ cây xanh và trục kết nối khu vực Tây Hồ Tây — Q4/2026."
/>
</TwoColumn>

## Bảng tổng hợp 3 vùng phân hóa & Thanh khoản thứ cấp

<DataTable
  title="Đối chiếu mặt bằng giá, cho thuê và thanh khoản Hà Nội Q4/2026"
  description="Số liệu ghi nhận từ giao dịch thực tế tại 5 khu vực trọng điểm"
  columns='[{"key":"zone","header":"Khu vực"},{"key":"price","header":"Đơn giá tham chiếu","align":"right"},{"key":"yield","header":"Lợi suất thuê ròng","align":"right"},{"key":"liquidity","header":"Thanh khoản thứ cấp"}]'
  data='[{"zone":"Tây Hồ Tây & Quảng An","price":"150 – 245 tr/m²","yield":"3,4% – 4,8%","liquidity":"Ổn định, kén vốn lớn"},{"zone":"Cầu Giấy & Mỹ Đình","price":"90 – 135 tr/m²","yield":"3,8% – 4,6%","liquidity":"Cao nhất ở nhóm ở thực"},{"zone":"Đông Anh (Trục cầu Tứ Liên)","price":"78 – 105 tr/m²","yield":"2,8% – 3,5%","liquidity":"Phụ thuộc tiến độ cầu"},{"zone":"Gia Lâm & Long Biên","price":"65 – 92 tr/m²","yield":"3,0% – 3,9%","liquidity":"Tốt với căn 2PN sẵn sổ"}]'
/>

## Hình ảnh đối chiếu không gian đô thị

<ImageGallery
  columns="2"
  images='[{"src":"https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?q=80&w=2000","alt":"Khu thấp tầng và cảnh quan xanh tại Tây Hồ","caption":"Phân khu thấp tầng hoàn thiện hạ tầng cảnh quan — giữ giá ổn định qua chu kỳ."},{"src":"https://images.unsplash.com/photo-1494526585095-c41746248156?q=80&w=2000","alt":"Cụm chung cư bàn giao đã hình thành cộng đồng cư dân","caption":"Các cụm căn hộ đã bàn giao 2–3 năm cho phép kiểm chứng trực tiếp chất lượng vận hành."}]'
/>

## Khuyến nghị chiến lược cho người mua cuối năm 2026

1. **Người mua ở thực:** Ưu tiên so sánh tối đa 3 dự án cùng phân khu trên [bảng so sánh dự án](/projects/compare), kiểm tra trực tiếp ban quản trị, tỷ lệ lấp đầy và chỗ đỗ ô tô thay vì chỉ xem phối cảnh 3D.
2. **Nhà đầu tư tích sản:** Chạy trước kịch bản lãi suất thả nổi trên [phòng phân tích dòng tiền](/analysis) để đảm bảo tỷ lệ vay không vượt quá 45%–50% giá trị tài sản.

<ContactCta
  title="Cần rà soát rổ hàng thực tế theo tầm ngân sách của anh/chị?"
  description="Nhận bảng đối chiếu giá chuyển nhượng & hồ sơ 6 mốc pháp lý qua Zalo (không gọi làm phiền) hoặc đặt lịch trao đổi 15 phút."
/>
`,

  "bai-toan-dong-tien-va-stress-test-lai-suat-can-ho-ha-noi-2026": `
## Vì sao bài toán đòn bẩy tại Hà Nội năm 2026 thay đổi hoàn toàn?

Trong giai đoạn 2020–2022, nhiều nhà đầu tư có thể vay 70% giá trị căn hộ với kỳ vọng giá tăng nhanh hơn chi phí lãi vay. Tuy nhiên đến Q4/2026, khi đơn giá căn hộ cao cấp tại nội đô Hà Nội đã ở vùng **120–220 triệu/m²**, **tiền thuê hàng tháng không còn đủ bù cho nghĩa vụ trả góp sau khi hết thời gian hỗ trợ lãi suất 0%**.

<ProjectHighlight items='[{"label":"Tài sản giả định","value":"15 tỷ VNĐ"},{"label":"Đòn bẩy an toàn","value":"Tối đa 40–50%"},{"label":"Chiết khấu TT sớm","value":"9% – 11%"},{"label":"Lãi suất Stress-Test","value":"8,5% – 12,5%"}]' />

## Cơ cấu nguồn vốn khuyến nghị cho căn hộ 15 tỷ đồng

Với một căn hộ 3 phòng ngủ chuẩn tại khu vực Tây Hồ hoặc Cầu Giấy trị giá 15 tỷ đồng, cấu trúc vốn an toàn không nên dồn toàn bộ tiền mặt vào đặt cọc mà phải giữ lại phần dự phòng vận hành và bù dòng tiền tối thiểu 24 tháng sau ân hạn.

<ChartEngine
  type="pie"
  title="Cơ cấu vốn & quỹ dự phòng khuyến nghị cho kịch bản 15 tỷ đồng"
  data='[{"item":"Vốn tự có thanh toán (Equity)","value":50},{"item":"Vốn vay ngân hàng (LTV)","value":38},{"item":"Quỹ dự phòng bù lãi 24 tháng","value":8},{"item":"Chi phí hoàn thiện & thuế phí","value":4}]'
  xKey="item"
  yKey="value"
  unit="%"
/>

## Stress-Test 3 ngưỡng lãi suất sau khi hết ân hạn 0%

Giả sử nhà đầu tư chọn gói vay **70% giá trị căn hộ (10,5 tỷ đồng)** kỳ hạn 20 năm, miễn lãi 24 tháng đầu. Khi bước sang tháng thứ 25, áp lực trả nợ gốc + lãi hàng tháng theo phương pháp dư nợ giảm dần đều tăng đột biến so với mức tiền thuê ròng ước tính **42 triệu/tháng** (đã trừ 10% phí môi giới/bảo trì).

<ChartEngine
  type="bar"
  title="Nghĩa vụ trả ngân hàng hàng tháng với khoản vay 10,5 tỷ / 20 năm"
  data='[{"scenario":"Ưu đãi (8,5%)","payment":91},{"scenario":"Thả nổi cơ sở (11%)","payment":108},{"scenario":"Stress-Test (12,5%)","payment":119}]'
  xKey="scenario"
  yKey="payment"
  unit="tr/tháng"
/>

<ExpertInsight name="Nguyễn Minh Anh · Chuyên gia Phân tích Tài chính">
  Ở kịch bản lãi suất 11%/năm, người vay 70% trên căn hộ 15 tỷ phải trả khoảng **108 triệu/tháng**. Sau khi trừ tiền thuê ròng 42 triệu/tháng, gia đình vẫn phải móc túi bù đều đặn **66 triệu/tháng** (~790 triệu/năm). Nếu thu nhập chủ động không đủ gánh mức bù này liên tục 3 năm, tuyệt đối không dùng đòn bẩy 70%.
</ExpertInsight>

## Diễn biến dòng tiền ròng tích lũy qua 5 năm nắm giữ

Biểu đồ dưới đây mô phỏng dòng tiền ròng tích lũy (tiền thuê ròng trừ đi nghĩa vụ trả gốc & lãi) trong 5 năm đầu cho kịch bản vay 50% (7,5 tỷ) — cho thấy điểm gãy dòng tiền xuất hiện rõ rệt ngay từ năm thứ 3 khi hết ân hạn lãi suất.

<ChartEngine
  type="area"
  title="Dòng tiền ròng tích lũy 5 năm (Vay 50% · HTLS 24 tháng · Lãi thả nổi 11%)"
  data='[{"year":"Năm 1 (HTLS)","cashflow":504},{"year":"Năm 2 (HTLS)","cashflow":1008},{"year":"Năm 3 (Thả nổi)","cashflow":588},{"year":"Năm 4 (Thả nổi)","cashflow":180},{"year":"Năm 5 (Thả nổi)","cashflow":-216}]'
  xKey="year"
  yKey="cashflow"
  unit="tr VNĐ"
/>

## Đối chiếu 3 phương án thanh toán phổ biến năm 2026

<DataTable
  title="So sánh 3 phương án thanh toán cho căn hộ 15 tỷ đồng"
  description="Ước tính trên chính sách bán hàng phổ biến tại Hà Nội Q4/2026"
  columns='[{"key":"option","header":"Phương án"},{"key":"effectivePrice","header":"Giá thực trả","align":"right"},{"key":"cashNeeded","header":"Vốn tự có ban đầu","align":"right"},{"key":"suitability","header":"Phù hợp nhất với"}]'
  data='[{"option":"Thanh toán sớm 95% (CK 10%)","effectivePrice":"13,5 tỷ","cashNeeded":"13,5 tỷ","suitability":"Khách sẵn tiền mặt, muốn biên an toàn giá tốt nhất"},{"option":"Thanh toán theo tiến độ (CK 3%)","effectivePrice":"14,55 tỷ","cashNeeded":"4,5 tỷ (đợt đầu)","suitability":"Khách có dòng tiền thu nhập đều theo quý"},{"option":"Vay HTLS 0% 24 tháng (LTV 70%)","effectivePrice":"15,0 tỷ","cashNeeded":"4,5 tỷ","suitability":"Chỉ hợp nếu dự định tất toán sớm hoặc thu nhập >150 tr/th"}]'
/>

<TwoColumn>
### Nguyên tắc 3 bước tự kiểm tra trước khi ký vay

- **Kiểm tra hệ số bù dòng tiền:** Tiền thuê thực tế cộng 30% thu nhập ròng hàng tháng phải lớn hơn nghĩa vụ trả nợ ở kịch bản lãi suất 12,5%/năm.
- **Tính phí phạt trả nợ trước hạn:** Kiểm tra rõ biểu phí tất toán năm thứ 3–5 (thường 1%–2%) nếu có kế hoạch bán chuyển nhượng khi hết ân hạn.
- **Không lấy giá thuê kỳ vọng để tính vay:** Luôn khấu trừ tối thiểu 10%–12% chi phí vận hành, nội thất và thời gian trống phòng giữa các kỳ khách thuê.

<SafeImage
  src="https://images.unsplash.com/photo-1560518883-ce09059eeffa?q=80&w=2000"
  alt="Phân tích bảng tính dòng tiền và kịch bản lãi suất bất động sản"
  caption="Thẩm định kịch bản lãi suất thả nổi giúp loại bỏ rủi ro bán cắt lỗ khi hết thời gian ân hạn 0%."
/>
</TwoColumn>

## Tự chạy kịch bản theo đúng số vốn của bạn

Mỗi gia đình có mức vốn tự có và nguồn thu nhập khác nhau. Anh/chị có thể nhập trực tiếp giá căn hộ dự kiến, tỷ lệ vay và tiền thuê tham khảo trên [Máy tính Dòng tiền & Stress-Test](/analysis) hoặc đối chiếu trực tiếp từng dự án tại [Danh mục dự án đã kiểm chứng](/projects).

<ContactCta
  title="Muốn cố vấn chạy riêng bảng dòng tiền 5 năm cho mã căn đang xem?"
  description="Gửi thông số căn hộ và chính sách bán hàng, chúng tôi sẽ gửi lại bảng tính PDF chi tiết qua Zalo trong ngày."
/>
`,

  "ha-tang-vanh-dai-4-cau-tu-lien-va-phap-ly-mua-nha-ha-noi-2026": `
## Hạ tầng trục Bắc – Tây Bắc sông Hồng đang tái định giá quỹ đất như thế nào?

Năm 2026 đánh dấu giai đoạn chuyển dịch rõ rệt của hạ tầng Hà Nội từ "quy hoạch trên giấy" sang "thi công thực địa": tuyến **Vành đai 4 Vùng Thủ đô**, tiến độ triển khai **cầu Tứ Liên** kết nối trực tiếp khu vực Tây Hồ – Quảng An sang Đông Anh, cùng trục mở rộng **Võ Chí Công – Nhật Tân** đang định hình lại khoảng cách di chuyển thực tế.

<ProjectHighlight items='[{"label":"Trục hạ tầng lõi","value":"Vành đai 4 & Tứ Liên"},{"label":"Trần đặt cọc luật mới","value":"Tối đa 5% GTCH"},{"label":"Bộ tiêu chuẩn kiểm tra","value":"6 mốc pháp lý gốc"},{"label":"Hồ sơ rà soát 2026","value":"60+ dự án Hà Nội"}]' />

## Biên độ tăng giá thực tế quanh các trục hạ tầng lớn (2024 – 2026)

Dữ liệu giao dịch 24 tháng qua cho thấy mức tăng giá không diễn ra đồng đều: các khu vực nằm **trong đê, đã có quy hoạch 1/500 và hoàn thành nghĩa vụ tiền sử dụng đất** ghi nhận mức tăng bền vững kèm thanh khoản tốt, trong khi đất phân lô ăn theo thông tin cầu lại có biên độ dao động mạnh và khó thoát hàng khi thị trường chững lại.

<ChartEngine
  type="bar"
  title="Biên độ tăng giá tích lũy 2024 – 2026 theo trục hạ tầng Hà Nội"
  data='[{"corridor":"Đông Anh (Cầu Tứ Liên)","growth":34},{"corridor":"Tây Hồ Tây (Metro 2)","growth":28},{"corridor":"Hoài Đức (Vành đai 4)","growth":25},{"corridor":"Long Biên – Gia Lâm","growth":21},{"corridor":"Nội đô cũ (VĐ 2)","growth":16}]'
  xKey="corridor"
  yKey="growth"
  unit="%"
/>

## Tỷ trọng các nhóm rủi ro pháp lý gặp nhiều nhất khi thẩm định năm 2026

Qua hơn 60 hồ sơ dự án và sản phẩm chuyển nhượng được đội ngũ Thế Nam Advisory rà soát trong năm 2026, phần lớn tranh chấp hoặc chậm bàn giao không đến từ việc dự án "ma", mà tập trung vào 4 nhóm thiếu sót pháp lý cốt lõi dưới đây.

<ChartEngine
  type="pie"
  title="Phân bổ các nhóm rủi ro pháp lý phát hiện trong hồ sơ dự án Hà Nội 2026"
  data='[{"risk":"Chưa xong tiền sử dụng đất","ratio":36},{"risk":"Thiếu văn bản đủ ĐK bán nhà","ratio":28},{"risk":"Đang thế chấp dự án chưa giải chấp","ratio":22},{"risk":"Vướng ranh giới / quy hoạch 1/500","ratio":14}]'
  xKey="risk"
  yKey="ratio"
  unit="%"
/>

<ExpertInsight name="LS. Trần Quang Minh · Cố vấn Pháp lý Dự án">
  Theo Luật Kinh doanh BĐS 2023 (có hiệu lực đầy đủ), chủ đầu tư chỉ được thu tiền đặt cọc **không quá 5% giá bán** khi nhà ở đã có đủ điều kiện đưa vào kinh doanh. Mọi hình thức "thỏa thuận tư vấn" hay "phiếu giữ chỗ không hoàn lại" thu 15%–30% trước khi có văn bản chấp thuận của Sở Xây dựng đều đẩy toàn bộ rủi ro về phía người mua.
</ExpertInsight>

## Checklist 6 cột mốc pháp lý gốc bắt buộc đối chiếu

Trước khi đặt bút ký bất kỳ văn bản đặt cọc hoặc Hợp đồng mua bán (HĐMB) nào tại Hà Nội, người mua nên yêu cầu kiểm tra đầy đủ 6 mốc văn bản dưới đây theo đúng thứ tự pháp lý:

<DataTable
  title="Thang chuẩn 6 cột mốc pháp lý dự án nhà ở thương mại Hà Nội"
  description="Áp dụng theo Luật Kinh doanh BĐS 2023 & Luật Đất đai 2024"
  columns='[{"key":"step","header":"Cột mốc"},{"key":"document","header":"Văn bản cần đối chiếu"},{"key":"risk","header":"Rủi ro nếu thiếu"}]'
  data='[{"step":"01 · Chủ trương đầu tư","document":"Quyết định chấp thuận chủ trương & nhà đầu tư","risk":"Dự án chưa được công nhận tư cách pháp lý triển khai"},{"step":"02 · Quy hoạch 1/500","document":"Quyết định phê duyệt quy hoạch chi tiết 1/500","risk":"Dễ bị điều chỉnh tầng cao, mật độ hoặc mất tiện ích"},{"step":"03 · Giao đất & Thuế đất","document":"QĐ giao đất & chứng từ hoàn thành tiền sử dụng đất","risk":"Tắc khâu cấp Sổ hồng dù đã nhận nhà nhiều năm"},{"step":"04 · Giấy phép xây dựng","document":"GPXD phần ngầm & phần thân (hoặc miễn GPXD hợp lệ)","risk":"Nguy cơ đình chỉ thi công, chậm tiến độ bàn giao"},{"step":"05 · Đủ ĐK bán nhà HTL","document":"Văn bản Sở Xây dựng + Bảo lãnh ngân hàng + Giải chấp","risk":"Không đủ điều kiện ký HĐMB, rủi ro mất trắng tiền cọc"},{"step":"06 · Nghiệm thu & Sổ hồng","document":"Nghiệm thu PCCC, nghiệm thu hoàn thành & GCN QSH","risk":"Khó vay thế chấp lại và giảm thanh khoản khi bán lại"}]'
/>

<TwoColumn>
### Lưu ý riêng cho khu vực ven sông Hồng (Phú Thượng – Quảng An – Đông Anh)

- **Phân biệt rõ trong đê và ngoài đê:** Các khu đô thị nằm trong đê có quyết định giao đất và 1/500 hoàn chỉnh (như Ciputra, trục Võ Chí Công) sở hữu hồ sơ pháp lý sạch và cấp sổ ổn định.
- **Thận trọng với đất ngoài đê / xen kẹt:** Bắt buộc trích lục bản đồ quy hoạch phân khu đô thị sông Hồng (R1–R5) để kiểm tra hành lang thoát lũ trước khi giao dịch.
- **Kiểm tra văn bản giải chấp:** Với căn hộ đang hình thành trong tương lai, luôn yêu cầu bản sao văn bản giải chấp của ngân hàng cho đúng mã căn dự định mua trước khi ký HĐMB.

<SafeImage
  src="https://images.unsplash.com/photo-1450101499163-c8848c66ca85?q=80&w=2000"
  alt="Kiểm tra hồ sơ pháp lý và văn bản quy hoạch dự án bất động sản"
  caption="Đối chiếu văn bản gốc giúp loại trừ tới 80% rủi ro chậm sổ hồng hoặc tranh chấp hợp đồng."
/>
</TwoColumn>

## Hình ảnh thực địa hạ tầng & quy hoạch

<ImageGallery
  columns="2"
  images='[{"src":"https://images.unsplash.com/photo-1518005020951-eccb494ad742?q=80&w=2000","alt":"Trục hạ tầng kết nối đô thị mới tại Hà Nội","caption":"Hạ tầng giao thông kết nối xuyên tâm là động lực tăng giá thực chất trong trung hạn 3–5 năm."},{"src":"https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=2000","alt":"Tổ hợp đô thị cao tầng chuẩn quy hoạch 1/500","caption":"Các dự án hoàn thiện đồng bộ quy hoạch 1/500 có tỷ lệ hấp thụ và giữ giá tốt nhất."}]'
/>

## Bước tiếp theo trước khi xuống tiền

Anh/chị có thể tra cứu nhanh tiến độ **6 cột mốc pháp lý gốc** của từng dự án trọng điểm ngay trong [Danh mục dự án đã kiểm chứng](/projects) hoặc đối chiếu trực tiếp trên [Bảng so sánh dự án](/projects/compare).

<ContactCta
  title="Cần kiểm tra chéo hồ sơ pháp lý một dự án cụ thể tại Hà Nội?"
  description="Gửi tên dự án hoặc hợp đồng dự thảo — Ban Pháp lý Thế Nam Advisory sẽ rà soát 6 cột mốc gốc và gửi nhận xét khách quan."
/>
`,
};

export function getMockInsightArticle(
  slug: string,
): MockInsightArticle | null {
  const post = mockInsightPosts.find((candidate) => candidate.slug === slug);
  if (!post) return null;

  const fullContent = FULL_MOCK_ARTICLES[slug];
  if (fullContent) {
    return {
      metadata: postMetadataSchema.parse(post),
      content: fullContent,
    };
  }

  const custom = SLUG_SPECIFIC_DATA[slug] ?? {
    insight:
      post.summary ||
      "Ưu tiên kiểm tra hồ sơ pháp lý gốc, chi phí vận hành thực tế và đòn bẩy tài chính trước khi ra quyết định.",
    chartTitle: "Mặt bằng đơn giá phân khu Tây Hồ Q4/2026",
    chartData:
      '[{"quarter":"Ngoại Giao Đoàn","value":132},{"quarter":"Quảng An","value":182},{"quarter":"Starlake K8","value":215},{"quarter":"Ciputra K-T","value":330}]',
    unit: "tr/m²",
    tableTitle: "Tổng hợp thông số tham chiếu khu vực Tây Hồ",
    tableData:
      '[{"area":"Starlake K8CT1","price":"187 – 245 tr/m² (Lâu dài, giao T8/2028)"},{"area":"Biệt thự Ciputra Khu K-T","price":"62 – 98 tỷ/lô (Sẵn Sổ đỏ)"},{"area":"Ngoại Giao Đoàn N01T8","price":"11,5 – 17,8 tỷ (Sẵn Sổ hồng)"}]',
  };

  return {
    metadata: postMetadataSchema.parse(post),
    content: `
## Bối cảnh khảo sát thực địa

${post.excerpt}

${post.summary}

<ExpertInsight name="${post.reviewer || "Ban Biên tập Thế Nam Advisory"}">
  ${custom.insight}
</ExpertInsight>

<ProjectHighlight items='[{"label":"Phân vùng","value":"Tây Hồ & Tây Hồ Tây"},{"label":"Danh mục","value":"${post.category}"},{"label":"Thời lượng đọc","value":"${post.readTime}"},{"label":"Kiểm định","value":"Đã rà soát hồ sơ"}]' />

## Số liệu đối chiếu & Giả định tính toán

${post.methodology}

<ChartEngine
  type="bar"
  title="${custom.chartTitle}"
  data='${custom.chartData}'
  xKey="quarter"
  yKey="value"
  unit="${custom.unit}"
/>

<DataTable
  title="${custom.tableTitle}"
  description="Ghi nhận thực tế rổ hàng chuyển nhượng & sơ cấp Q4/2026"
  columns='[{"key":"area","header":"Dự án / Khu vực"},{"key":"price","header":"Khung giá & Ghi chú","align":"right"}]'
  data='${custom.tableData}'
/>

## Khuyến nghị hành động

Người mua nên đưa trực tiếp phương án dự kiến lên [bảng so sánh dự án](/projects/compare) và chạy thử ngưỡng chịu tải lãi suất thả nổi trên [máy tính Stress-Test dòng tiền](/analysis) trước khi đặt cọc.

<ContactCta
  title="Cần rà soát riêng bộ hồ sơ theo tầm vốn của bạn?"
  description="Chọn gửi bảng tính qua Zalo (không gọi làm phiền) hoặc hẹn 15 phút trao đổi 1-1 với chuyên viên thẩm định."
/>
`,
  };
}
