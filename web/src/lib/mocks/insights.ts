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

export function getMockInsightArticle(
  slug: string,
): MockInsightArticle | null {
  const post = mockInsightPosts.find((candidate) => candidate.slug === slug);
  if (!post) return null;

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
