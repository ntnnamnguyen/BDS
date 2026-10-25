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

export const CREATABLE_BLOCK_TYPES: readonly BlockTypeMeta[] = [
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
    label: "Mặt bằng căn hộ (FLOOR_PLAN)",
    description: "Các tab phân khu/loại hình kèm thông số diện tích, phòng ngủ, hướng và ảnh mặt bằng.",
  },
  {
    type: "TIMELINE_PROGRESS",
    label: "Tiến độ dự án (TIMELINE_PROGRESS)",
    description: "Các cột mốc thi công và bàn giao theo thời gian thực tế.",
  },
  {
    type: "SALES_POLICY",
    label: "Chính sách bán hàng (SALES_POLICY)",
    description: "Ưu đãi thanh toán, hỗ trợ lãi suất, quà tặng và tài liệu PDF đính kèm.",
  },
  {
    type: "HERO",
    label: "Banner mở đầu (HERO)",
    description: "Khối tiêu đề lớn, thông điệp định vị và hình nền đầu trang.",
  },
  {
    type: "RICH_TEXT",
    label: "Nội dung bài viết (RICH_TEXT)",
    description: "Khối văn bản chuyên sâu giới thiệu triết lý kiến trúc hoặc câu chuyện dự án.",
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
      const planCount = block.data.tabs.reduce(
        (sum, tab) => sum + tab.plans.length,
        0,
      );
      return `${block.data.tabs.length} phân nhóm • ${planCount} mặt bằng căn hộ`;
    }
    case "TIMELINE_PROGRESS":
      return `${block.data.currentStatus || "Đang cập nhật"} • ${block.data.steps.length} cột mốc`;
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
            style: "luxury-dark",
            address: "Quảng An, Tây Hồ, Hà Nội",
          },
          poiGroups: [
            {
              groupName: "Giao thông & Kết nối",
              items: [
                {
                  name: "Sân bay Quốc tế Nội Bài",
                  value: "25",
                  unit: "min",
                  coordinates: { lat: 21.213, lng: 105.804 },
                  highlight: true,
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
          subHeading: "Tuyển tập hình ảnh kiến trúc và nội thất thực tế.",
          layout: "grid",
          aspectRatio: "video",
          images: [
            {
              id: `img-${Date.now().toString(36)}`,
              url: "https://images.unsplash.com/photo-1600607687920-4e2a09cf159d?q=80&w=1600&auto=format&fit=crop",
              alt: "Không gian phòng khách sang trọng",
              caption: "Phòng khách tràn ngập ánh sáng tự nhiên",
              category: "Nội thất",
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
          image:
            "https://images.unsplash.com/photo-1545324418-cc1a3fa10c00?q=80&w=1600&auto=format&fit=crop",
          priceList: [
            {
              unitType: "Căn hộ 2 phòng ngủ",
              minPrice: 6_500_000_000,
              maxPrice: 7_800_000_000,
              areaRange: "68–82 m²",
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
              category: "Sức khỏe",
            },
          ],
        },
      });

    case "FLOOR_PLAN":
      return projectBlockSchema.parse({
        id,
        type: "FLOOR_PLAN",
        data: {
          heading: "Mặt bằng điển hình",
          description: "Thiết kế tối ưu công năng và thông gió tự nhiên.",
          tabs: [
            {
              tabName: "Căn hộ 2 phòng ngủ",
              plans: [
                {
                  id: `plan-${Date.now().toString(36)}`,
                  title: "Căn hộ Deluxe 2PN",
                  images: [
                    {
                      src: "https://images.unsplash.com/photo-1600210492486-724fe5c67fb0?q=80&w=1600&auto=format&fit=crop",
                      alt: "Mặt bằng căn hộ 2 phòng ngủ",
                      caption: "Phối cảnh mặt bằng",
                    },
                  ],
                  areaNet: "70 m²",
                  areaGross: "78 m²",
                  bedroom: 2,
                  bathroom: 2,
                  direction: "Đông Nam",
                  highlights: ["Logia thoáng rộng", "Bếp tách biệt"],
                },
              ],
            },
          ],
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

