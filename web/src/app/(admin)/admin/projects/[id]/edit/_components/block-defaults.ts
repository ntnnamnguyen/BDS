import {
  normalizeSingletonBlockGroupKey,
  SINGLETON_PROJECT_BLOCK_TYPES,
} from "@/features/projects/block-constraints";
import {
  summarizeFloorPlanStructure,
} from "@/features/projects/floor-plan";
import {
  projectBlockSchema,
  type ProjectBlock,
  type ProjectBlockType,
} from "@/features/projects/schemas";

export interface BlockTypeMeta {
  type: ProjectBlockType;
  label: string;
  description: string;
}

export const SINGLETON_BLOCK_TYPES: ReadonlySet<ProjectBlockType> =
  SINGLETON_PROJECT_BLOCK_TYPES;

function normalizeSingletonGroupKey(type: ProjectBlockType): ProjectBlockType {
  return normalizeSingletonBlockGroupKey(type) as ProjectBlockType;
}

export function isSingletonBlockPresent(
  existingBlockTypes: ReadonlySet<ProjectBlockType>,
  type: ProjectBlockType,
): boolean {
  if (!SINGLETON_BLOCK_TYPES.has(type)) return false;
  const targetKey = normalizeSingletonGroupKey(type);
  for (const existingType of existingBlockTypes) {
    if (normalizeSingletonGroupKey(existingType) === targetKey) {
      return true;
    }
  }
  return false;
}

export function findExistingSingletonBlockIndex(
  blocks: readonly Pick<ProjectBlock, "type">[],
  type: ProjectBlockType,
): number {
  if (!SINGLETON_BLOCK_TYPES.has(type)) return -1;
  const targetKey = normalizeSingletonGroupKey(type);
  return blocks.findIndex(
    (block) => normalizeSingletonGroupKey(block.type) === targetKey,
  );
}

export const UNRENDERED_LEGACY_BLOCK_TYPES: ReadonlySet<ProjectBlockType> =
  new Set(["HERO", "RICH_TEXT", "RELATED_PROJECTS"]);

export const CREATABLE_BLOCK_TYPES: readonly BlockTypeMeta[] = [
  {
    type: "PROJECT_OVERVIEW",
    label: "Tổng quan dự án (PROJECT_OVERVIEW)",
    description: "Bảng thông số quy mô (chủ đầu tư, mật độ, sở hữu) và bài viết tổng quan định vị dự án.",
  },
  {
    type: "LOCATION",
    label: "Vị trí & Bản đồ POI (LOCATION)",
    description: "Tọa độ bản đồ Mapbox, nhóm tiện ích ngoại khu (POI) và điểm nhấn kết nối.",
  },
  {
    type: "IMAGE_GALLERY",
    label: "Thư viện hình ảnh (IMAGE_GALLERY)",
    description: "Bộ sưu tập ảnh kiến trúc, nội thất với bộ lọc danh mục và chế độ xem.",
  },
  {
    type: "PRICING_TABLE",
    label: "Bảng giá tham khảo (PRICING_TABLE)",
    description: "Danh sách mức giá theo loại căn hộ, diện tích và trạng thái giỏ hàng.",
  },
  {
    type: "FACILITIES_GRID",
    label: "Hệ thống tiện ích (FACILITIES_GRID)",
    description: "Lưới tiện ích đặc quyền nội khu kèm hình ảnh, biểu tượng và phân loại.",
  },
  {
    type: "FLOOR_PLAN",
    label: "Quy hoạch & Mặt bằng Khu / Tòa (FLOOR_PLAN)",
    description: "Phân cấp Phân khu -> Tòa/Tiểu khu -> Mặt bằng tầng điển hình, tổng mặt bằng và bóc tách căn hộ.",
  },
  {
    type: "TIMELINE_PROGRESS",
    label: "Tiến độ dự án (TIMELINE_PROGRESS)",
    description: "Các cột mốc thi công và bàn giao theo thời gian thực tế.",
  },
  {
    type: "FINANCIAL_LAB",
    label: "Bài toán tài chính & Stress-test (FINANCIAL_LAB)",
    description: "So sánh 3 phương án thanh toán, mô phỏng HTLS 0% và stress-test lãi suất thả nổi theo căn.",
  },
  {
    type: "SALES_POLICY",
    label: "Chính sách bán hàng (SALES_POLICY)",
    description: "Ưu đãi thanh toán, hỗ trợ lãi suất, quà tặng và tài liệu PDF đính kèm.",
  },
] as const;

export function getBlockTitle(block: ProjectBlock): string {
  const data = block.data as Record<string, unknown>;
  const candidate = data.heading ?? data.title ?? data.tagline;
  if (typeof candidate === "string" && candidate.trim().length > 0) {
    return candidate.trim();
  }
  return `Khối ${block.type}`;
}

export function getBlockSummary(block: ProjectBlock): string {
  switch (block.type) {
    case "PROJECT_OVERVIEW":
      return `${block.data.keyFacts.length} thông số quy mô • ${block.data.highlights.length} điểm nhấn`;
    case "LOCATION":
    case "LOCATION_MAP": {
      const poiCount = block.data.poiGroups.reduce(
        (sum, group) => sum + group.items.length,
        0,
      );
      return `${block.data.mapConfig.address || "Chưa có địa chỉ"} • ${block.data.poiGroups.length} nhóm POI (${poiCount} địa điểm)`;
    }
    case "IMAGE_GALLERY":
      return `Bố cục ${block.data.layout} (${block.data.aspectRatio}) • ${block.data.images.length} hình ảnh`;
    case "PRICING_TABLE":
      return `${block.data.priceList.length} dòng sản phẩm trong bảng giá`;
    case "FACILITIES_GRID":
      return `Bố cục ${block.data.layout} • ${block.data.items.length} tiện ích nội khu`;
    case "FLOOR_PLAN": {
      const stats = summarizeFloorPlanStructure(block.data);
      const zonePart =
        stats.zoneCount > 1 ? `${stats.zoneCount} phân khu • ` : "";
      const platePart =
        stats.plateCount > 0 ? ` • ${stats.plateCount} mặt sàn` : "";
      return `${zonePart}${stats.towerCount} tòa/tiểu khu${platePart} • ${stats.planCount} mặt bằng căn`;
    }
    case "TIMELINE_PROGRESS":
      return `${block.data.currentStatus || "Đang cập nhật"} • ${block.data.steps.length} cột mốc`;
    case "FINANCIAL_LAB":
      return `Mặc định ${(block.data.defaultPropertyPrice / 1_000_000_000).toFixed(1)} tỷ • HTLS ${block.data.paymentOptions.gracePeriodMonths} tháng • Vay tối đa ${block.data.paymentOptions.maxLtvPercent}%`;
    case "SALES_POLICY":
      return `${block.data.policies.length} chính sách ưu đãi${block.data.policyFileUrl ? " • Có tài liệu PDF" : ""}`;
    default: {
      const sub =
        (block.data as Record<string, unknown>).subHeading ??
        (block.data as Record<string, unknown>).description;
      return typeof sub === "string" && sub.trim()
        ? sub.trim()
        : `Khối dữ liệu ${block.type}`;
    }
  }
}

export function createDefaultBlock(type: ProjectBlockType): ProjectBlock {
  const id = `block-${type.toLowerCase().replace(/_/g, "-")}-${Date.now().toString(36)}`;

  switch (type) {
    case "PROJECT_OVERVIEW":
      return projectBlockSchema.parse({
        id,
        type: "PROJECT_OVERVIEW",
        data: {
          tagline: "Tổng quan dự án",
          heading: "Quy hoạch tổng thể & Định vị giá trị",
          leadParagraph:
            "Tổ hợp căn hộ hạng sang được phát triển theo chuẩn mực kiến trúc bền vững, chú trọng tỷ lệ không gian xanh và sự riêng tư cho cư dân.",
          content:
            "Dự án tọa lạc tại trục kết nối trọng điểm với hạ tầng đồng bộ, kết hợp hệ thống tiện ích khép kín và tiêu chuẩn bàn giao cao cấp.\n\nCơ cấu sản phẩm được phân bổ hợp lý giữa nhóm căn hộ ở thực diện tích lớn và nhóm căn hộ khai thác cho thuê chuyên gia.",
          image:
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=80&w=1600&auto=format&fit=crop",
          imageAlt: "Phối cảnh tổng thể dự án",
          keyFacts: [
            { label: "Chủ đầu tư", value: "Đang cập nhật" },
            { label: "Quy mô khu đất", value: "1,8 ha" },
            { label: "Mật độ xây dựng", value: "38%" },
            { label: "Quy mô sản phẩm", value: "2 tháp · 380 căn hộ" },
            { label: "Hình thức sở hữu", value: "Lâu dài (người Việt Nam)" },
            { label: "Đơn vị quản lý vận hành", value: "Tiêu chuẩn quốc tế" },
          ],
          highlights: [
            "Mật độ căn hộ thấp, tối đa 8 căn/sàn",
            "Tách biệt lối giao thông thương mại và khu cư dân",
          ],
        },
      });

    case "LOCATION":
    case "LOCATION_MAP":
      return projectBlockSchema.parse({
        id,
        type,
        data: {
          tagline: "Tâm điểm kết nối",
          heading: "Vị thế độc tôn giữa lòng di sản",
          description:
            "Tọa lạc tại vị trí chiến lược với tầm nhìn thoáng đạt và khả năng kết nối nhanh chóng tới các trục giao thông huyết mạch.",
          mapConfig: {
            lat: 21.058,
            lng: 105.825,
            zoom: 14,
            style: "minimal-light",
            address: "Quảng An, Tây Hồ, Hà Nội",
          },
          poiGroups: [
            {
              groupName: "Hạ tầng kết nối",
              items: [
                {
                  name: "Sân bay Quốc tế Nội Bài",
                  value: "25",
                  unit: "min",
                  coordinates: { lat: 21.213, lng: 105.804 },
                  highlight: true,
                  category: "Hạ tầng kết nối",
                  status: "OPERATIONAL",
                },
              ],
            },
          ],
          highlights: [
            {
              title: "Tầm nhìn",
              content: "Tầm nhìn panorama trực diện mặt nước không bị chắn.",
            },
          ],
        },
      });

    case "IMAGE_GALLERY":
      return projectBlockSchema.parse({
        id,
        type: "IMAGE_GALLERY",
        data: {
          heading: "Không gian sống giàu cảm xúc",
          subHeading: "Tuyển tập hình ảnh phối cảnh kiến trúc và mặt bằng căn hộ.",
          layout: "grid",
          aspectRatio: "video",
          images: [
            {
              id: `img-${Date.now().toString(36)}`,
              url: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
              alt: "Không gian phòng khách sang trọng",
              caption: "Phòng khách tràn ngập ánh sáng tự nhiên",
              category: "Ngoại khu & Cảnh quan",
            },
          ],
        },
      });

    case "PRICING_TABLE":
      return projectBlockSchema.parse({
        id,
        type: "PRICING_TABLE",
        data: {
          heading: "Biểu giá tham khảo",
          subHeading: "Mức giá dự kiến theo từng loại hình sản phẩm.",
          vatNote:
            "Giá gồm VAT, chưa gồm 2% KPBT và chiết khấu thanh toán sớm.",
          optimizationGuide: [
            "Ưu tiên tầng trung, hướng mát để tối ưu thanh khoản chuyển nhượng.",
            "So sánh tổng chi phí ròng giữa gói thanh toán sớm và gói vay HTLS.",
            "Kiểm tra lịch giải ngân theo tiến độ để giữ biên an toàn dòng tiền.",
          ],
          priceList: [
            {
              unitType: "Căn hộ 2 phòng ngủ",
              minPrice: 6_500_000_000,
              maxPrice: 7_800_000_000,
              areaRange: "68–82 m²",
              pricePerSqmRange: "95 – 102 tr/m²",
              optimizationNote: "Dễ cho thuê · tối ưu vay HTLS",
              status: "available",
            },
          ],
        },
      });

    case "FACILITIES_GRID":
      return projectBlockSchema.parse({
        id,
        type: "FACILITIES_GRID",
        data: {
          heading: "Hệ tiện ích đặc quyền",
          subHeading: "Không gian nghỉ dưỡng và chăm sóc sức khỏe khép kín.",
          layout: "grid",
          items: [
            {
              id: `facility-${Date.now().toString(36)}`,
              title: "Bể bơi vô cực nước ấm",
              description: "Bể bơi bốn mùa trên cao với tầm nhìn toàn cảnh.",
              image:
                "https://images.unsplash.com/photo-1576013551627-0cc20b96c2a7?q=80&w=1600&auto=format&fit=crop",
              iconName: "Waves",
              category: "Sức khỏe & Thể thao",
            },
          ],
        },
      });

    case "FLOOR_PLAN":
      return projectBlockSchema.parse({
        id,
        type: "FLOOR_PLAN",
        data: {
          tagline: "Quy hoạch & Mặt bằng kiến trúc",
          heading: "Mặt bằng phân khu & Tòa tháp điển hình",
          description:
            "Bố trí không gian tối ưu thông gió tự nhiên, tầm nhìn mở rộng và tách biệt giao thông cư dân theo từng tòa.",
          zones: [
            {
              id: `zone-${Date.now().toString(36)}`,
              name: "Phân khu Cao tầng",
              zoneType: "Cao tầng",
              summary: "Tổ hợp tháp căn hộ hạng sang với sảnh đón riêng biệt.",
              towers: [
                {
                  id: `tower-a-${Date.now().toString(36)}`,
                  shortCode: "TÒA A",
                  name: "Tòa A — Lakeview",
                  summary:
                    "Tháp căn hộ trực diện mặt hồ, mật độ thấp và thang máy sảnh riêng.",
                  floors: "32 tầng nổi • 3 hầm",
                  unitsPerFloor: "8 căn / sàn",
                  elevators: "5 thang khách • 1 thang hàng",
                  handoverStandard: "Hoàn thiện liền tường cao cấp",
                  floorPlates: [
                    {
                      id: `plate-a-${Date.now().toString(36)}`,
                      label: "Mặt bằng tầng điển hình",
                      floorRange: "Tầng 6 – 30",
                      image: {
                        src: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
                        alt: "Mặt bằng tầng điển hình Tòa A",
                        caption: "Sơ đồ bố trí 8 căn hộ trên một mặt sàn Tòa A",
                      },
                    },
                  ],
                  plans: [
                    {
                      id: `plan-${Date.now().toString(36)}`,
                      unitCode: "A-02",
                      unitType: "2 Phòng ngủ",
                      floorRange: "Tầng 6 – 30",
                      view: "Hướng hồ & Công viên nội khu",
                      title: "Căn hộ Deluxe 2PN",
                      images: [
                        {
                          src: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=1600&auto=format&fit=crop",
                          alt: "Mặt bằng căn hộ 2 phòng ngủ Tòa A",
                          caption: "Bản vẽ mặt bằng 2D",
                        },
                      ],
                      areaNet: "70,5 m²",
                      areaGross: "78,0 m²",
                      bedroom: 2,
                      bathroom: 2,
                      direction: "Đông Nam",
                      highlights: [
                        "Logia dài kết nối phòng khách",
                        "Khu bếp tách biệt có thông gió tự nhiên",
                      ],
                    },
                  ],
                },
              ],
            },
          ],
          tabs: [],
        },
      });

    case "TIMELINE_PROGRESS":
      return projectBlockSchema.parse({
        id,
        type: "TIMELINE_PROGRESS",
        data: {
          heading: "Tiến độ triển khai dự án",
          subHeading: "Cập nhật các cột mốc thi công theo kế hoạch.",
          currentStatus: "Đang thi công phần thân",
          steps: [
            {
              id: `step-${Date.now().toString(36)}`,
              date: "Quý IV/2026",
              title: "Hoàn thiện kết cấu chính",
              description: "Đảm bảo chất lượng và tiến độ theo cam kết.",
              status: "ongoing",
            },
          ],
        },
      });

    case "FINANCIAL_LAB":
      return projectBlockSchema.parse({
        id,
        type: "FINANCIAL_LAB",
        data: {
          tagline: "Phòng thí nghiệm dòng tiền",
          heading: "Bài toán tài chính & Stress-test hết ân hạn",
          description:
            "Chọn trực tiếp mã căn từ Mặt bằng hoặc tùy chỉnh thông số để so sánh 3 phương án thanh toán và áp lực lãi suất thả nổi.",
          defaultPropertyPrice: 6_800_000_000,
          defaultMonthlyRent: 24_000_000,
          paymentOptions: {
            earlyDiscountPercent: 10,
            gracePeriodMonths: 24,
            maxLtvPercent: 70,
            promoInterestRate: 0,
            floatingInterestRate: 10.5,
            loanTermYears: 20,
            installmentMilestones: [
              { label: "Đặt cọc & Ký HĐMB", monthOffset: 0, percent: 25 },
              { label: "Đợt 2 — Thi công phần thân", monthOffset: 6, percent: 20 },
              { label: "Đợt 3 — Cất nóc", monthOffset: 12, percent: 25 },
              { label: "Đợt 4 — Bàn giao", monthOffset: 24, percent: 25 },
              { label: "Đợt 5 — Nhận Sổ hồng", monthOffset: 30, percent: 5 },
            ],
          },
          riskNotes: [
            "Lãi suất thả nổi sau hết thời gian HTLS phụ thuộc vào mặt bằng lãi suất ngân hàng tại thời điểm điều chỉnh.",
            "Cần dự phòng phí trả nợ trước hạn (thường 1%–3% trong 3–5 năm đầu) nếu tất toán sớm.",
          ],
        },
      });

    case "SALES_POLICY":
      return projectBlockSchema.parse({
        id,
        type: "SALES_POLICY",
        data: {
          heading: "Chính sách bán hàng ưu đãi",
          subHeading: "Phương án tài chính linh hoạt dành cho nhà đầu tư.",
          policies: [
            {
              title: "Hỗ trợ lãi suất 0%",
              description: "Ân hạn nợ gốc và hỗ trợ lãi suất lên tới 24 tháng.",
              iconName: "BadgePercent",
            },
          ],
          policyFileUrl: "/documents/sales-policy.pdf",
        },
      });

    default:
      return projectBlockSchema.parse({
        id,
        type,
        data: {
          heading: `Khối ${type}`,
          subHeading: "Mô tả ngắn cho khối nội dung",
          content: "",
        },
      });
  }
}

