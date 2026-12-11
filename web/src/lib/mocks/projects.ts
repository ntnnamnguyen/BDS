import {
  projectDetailSchema,
  projectListResponseSchema,
  type ProjectDetail,
} from "@/features/projects/schemas";
import { MOCK_PROJECT_BLOCKS } from "@/lib/mocks/project-blocks";

const RAW_MOCK_PROJECTS = [
  {
    id: "11111111-1111-4111-8111-111111111111",
    imageRightsConfirmed: false,
    name: "The Heritage West Lake",
    slug: "heritage-west-lake",
    description:
      "Biểu tượng sống bên Hồ Tây với sảnh thang máy riêng và tầm nhìn panorama.",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=80&w=1600&auto=format&fit=crop",
    publicationStatus: "PUBLISHED",
    contentVersion: 1,
    salesStatus: "OPEN_FOR_SALE",
    location: "Lạc Long Quân, Tây Hồ, Hà Nội",
    priceRange: "Từ 140 triệu/m²",
    legalStatus: "Sở hữu lâu dài theo quy định",
    legalSourceUrl: "https://hanoiestate.vn/phap-ly/heritage-west-lake",
    legalCheckedAt: "2026-07-30T00:00:00.000Z",
    legalDossier: {
      summaryNote:
        "Hồ sơ pháp lý mẫu phục vụ kiểm tra hiển thị 6 cột mốc kiểm chứng.",
      milestones: [
        {
          key: "INVESTMENT_POLICY",
          label: "Chấp thuận chủ trương đầu tư",
          status: "VERIFIED",
          documentNumber: "QĐ 218/QĐ-UBND (Mock)",
          issuedAt: "2021-03-15",
          sourceUrl: "https://hanoiestate.vn/phap-ly/heritage-west-lake/chu-truong",
          note: "Chấp thuận đầu tư tổ hợp thương mại dịch vụ và căn hộ cao cấp.",
        },
        {
          key: "MASTER_PLAN_1_500",
          label: "Phê duyệt quy hoạch chi tiết 1/500",
          status: "VERIFIED",
          documentNumber: "QĐ 1042/QĐ-UBND (Mock)",
          issuedAt: "2021-08-20",
          note: "Đã phê duyệt chỉ tiêu mật độ xây dựng và tầng cao.",
        },
        {
          key: "LAND_ALLOCATION_TAX",
          label: "Giao đất / Chuyển mục đích & Hoàn thành nghĩa vụ tài chính",
          status: "VERIFIED",
          documentNumber: "TB 459/TB-CTHN (Mock)",
          issuedAt: "2022-01-12",
          note: "Đã xác nhận hoàn thành nghĩa vụ tiền sử dụng đất.",
        },
        {
          key: "CONSTRUCTION_PERMIT",
          label: "Giấy phép xây dựng",
          status: "VERIFIED",
          documentNumber: "GPXD 68/GPXD-SXD (Mock)",
          issuedAt: "2022-05-10",
          sourceUrl: "https://hanoiestate.vn/phap-ly/heritage-west-lake/gpxd",
        },
        {
          key: "FUTURE_HOME_ELIGIBILITY",
          label:
            "Văn bản đủ điều kiện bán nhà ở hình thành trong tương lai / Bảo lãnh ngân hàng",
          status: "VERIFIED",
          documentNumber: "CV 3120/SXD-QLN (Mock)",
          issuedAt: "2023-04-05",
        },
        {
          key: "HANDOVER_AND_TITLE",
          label: "Nghiệm thu đưa vào sử dụng & Tiến độ cấp Sổ hồng",
          status: "PENDING",
          note: "Đang hoàn thiện nghiệm thu PCCC và hạ tầng kỹ thuật trước bàn giao.",
        },
      ],
    },
    expectedYield: "5,5%–6,2%/năm (giả lập)",
    features: [
      "Bể bơi vô cực nước ấm trên cao",
      "Sảnh thang máy riêng cho từng căn hộ",
      "Dịch vụ quản lý tiêu chuẩn quốc tế",
      "Tiêu chuẩn bàn giao cao cấp",
    ],
    analysis: {
      pros: [
        "Vị trí ven Hồ Tây có nguồn cung giới hạn",
        "Hệ thống tiện ích và dịch vụ đồng bộ",
        "Phù hợp nhóm khách thuê chuyên gia dài hạn",
      ],
      cons: [
        "Tổng giá trị tài sản thuộc phân khúc cao",
        "Lợi suất thực tế phụ thuộc thời điểm và phương án vận hành",
      ],
      notSuitableFor: [
        "Nhà đầu tư kỳ vọng lướt sóng ngắn hạn dưới 6 tháng vì thanh khoản phân khúc siêu sang cần thời gian chọn lọc khách.",
        "Khách hàng phụ thuộc đòn bẩy trên 70% mà không có nguồn thu nhập dự phòng khi kết thúc thời gian hỗ trợ lãi suất 0%.",
      ],
      investmentTarget:
        "Khách hàng mua tích sản hoặc khai thác cho thuê dài hạn.",
    },
    featured: true,
    sortOrder: 1,
    seoTitle: "The Heritage West Lake | Dữ liệu giao diện mẫu",
    seoDescription:
      "Trang chi tiết mock chứa đủ các block để kiểm tra giao diện dự án.",
    updatedAt: "2026-07-30T09:30:00.000Z",
    publishedAt: "2026-06-15T02:00:00.000Z",
    createdAt: "2026-05-01T02:00:00.000Z",
    page: {
      version: 1,
      blocks: MOCK_PROJECT_BLOCKS,
    },
  },
  {
    id: "22222222-2222-4222-8222-222222222222",
    imageRightsConfirmed: false,
    name: "Grand Marina Hanoi",
    slug: "grand-marina-hanoi",
    description: null,
    thumbnailUrl: null,
    publicationStatus: "PUBLISHED",
    contentVersion: 1,
    salesStatus: "COMING_SOON",
    location: "Hoàn Kiếm, Hà Nội",
    priceRange: null,
    legalStatus: null,
    legalDossier: null,
    expectedYield: null,
    features: [],
    analysis: null,
    featured: false,
    sortOrder: 2,
    seoTitle: null,
    seoDescription: null,
    updatedAt: "2026-07-25T08:15:00.000Z",
    publishedAt: "2026-07-25T08:15:00.000Z",
    createdAt: "2026-07-20T04:00:00.000Z",
    page: null,
  },
  {
    id: "33333333-3333-4333-8333-333333333333",
    imageRightsConfirmed: false,
    name: "The Metropole Thanh Xuân",
    slug: "the-metropole-thanh-xuan",
    description:
      "Dự án đã bàn giao dùng để kiểm tra trạng thái bán hàng và trang không có block nội dung.",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1486406146926-c627a92ad1ab?q=80&w=1600&auto=format&fit=crop",
    publicationStatus: "PUBLISHED",
    contentVersion: 1,
    salesStatus: "HANDED_OVER",
    location: "Nguyễn Tuân, Thanh Xuân, Hà Nội",
    priceRange: "Từ 85 triệu/m²",
    legalStatus: "Đã bàn giao hồ sơ theo tiến độ",
    legalDossier: null,
    expectedYield: "6,0%–7,0%/năm (giả lập)",
    features: ["Căn hộ đã bàn giao", "Tiện ích nội khu khép kín"],
    analysis: {
      pros: ["Có thể khảo sát sản phẩm thực tế", "Khu vực có nhu cầu ở thật"],
      cons: ["Mật độ xây dựng xung quanh cao"],
      notSuitableFor: [
        "Khách hàng ưu tiên không gian yên tĩnh tuyệt đối hoặc mật độ cư dân thấp.",
      ],
      investmentTarget:
        "Khách hàng ưu tiên tài sản đã hình thành và dòng tiền cho thuê.",
    },
    featured: true,
    sortOrder: 3,
    seoTitle: null,
    seoDescription: null,
    updatedAt: "2026-07-18T10:45:00.000Z",
    publishedAt: "2026-05-12T03:00:00.000Z",
    createdAt: "2026-04-10T03:00:00.000Z",
    page: {
      version: 1,
      blocks: [],
    },
  },
  {
    id: "44444444-4444-4444-8444-444444444444",
    imageRightsConfirmed: false,
    name: "West Gate Residence",
    slug: "west-gate-residence-draft",
    description:
      "Bản nháp dành cho việc kiểm tra trạng thái và màn hình chỉnh sửa quản trị.",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1600607687940-47a04b62d373?q=80&w=1600&auto=format&fit=crop",
    publicationStatus: "DRAFT",
    contentVersion: 1,
    salesStatus: "OPEN_FOR_SALE",
    location: "Nam Từ Liêm, Hà Nội",
    priceRange: "Đang cập nhật",
    legalStatus: "Đang cập nhật",
    legalDossier: null,
    expectedYield: null,
    features: ["Dữ liệu chỉ hiển thị trong quản trị"],
    analysis: null,
    featured: false,
    sortOrder: 4,
    seoTitle: null,
    seoDescription: null,
    updatedAt: "2026-08-01T07:20:00.000Z",
    publishedAt: null,
    createdAt: "2026-07-31T02:30:00.000Z",
    page: {
      version: 1,
      blocks: MOCK_PROJECT_BLOCKS.slice(0, 2),
    },
  },
  {
    id: "55555555-5555-4555-8555-555555555555",
    imageRightsConfirmed: false,
    name: "Riverside Legacy",
    slug: "riverside-legacy-archived",
    description:
      "Bản ghi lưu trữ dùng để kiểm tra trạng thái ARCHIVED trong bảng quản trị.",
    thumbnailUrl:
      "https://images.unsplash.com/photo-1600566753190-17f0baa2a6c3?q=80&w=1600&auto=format&fit=crop",
    publicationStatus: "ARCHIVED",
    contentVersion: 1,
    salesStatus: null,
    location: "Long Biên, Hà Nội",
    priceRange: null,
    legalStatus: null,
    legalDossier: null,
    expectedYield: null,
    features: [],
    analysis: null,
    featured: false,
    sortOrder: 5,
    seoTitle: null,
    seoDescription: null,
    updatedAt: "2026-06-20T05:00:00.000Z",
    publishedAt: null,
    createdAt: "2026-03-11T05:00:00.000Z",
    page: null,
  },
] satisfies ProjectDetail[];

/** All scenarios, including draft and archived records for admin screens. */
export const MOCK_PROJECTS = projectDetailSchema.array().parse(
  RAW_MOCK_PROJECTS,
);

/** The public API never exposes draft or archived mock records. */
export const MOCK_PUBLIC_PROJECTS = MOCK_PROJECTS.filter(
  (project) => project.publicationStatus === "PUBLISHED",
);

/** Reusable empty-state response for component and route tests. */
export const EMPTY_PROJECT_LIST_RESPONSE = projectListResponseSchema.parse({
  data: [],
  meta: {
    page: 1,
    limit: 20,
    total: 0,
    totalPages: 0,
  },
});
