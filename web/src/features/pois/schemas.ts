import { z } from "zod";

import { POI_OPERATIONAL_STATUSES } from "@/features/pois/visuals";
import {
  calculateCrowFliesMeters,
  formatCrowFliesDistance,
} from "@/features/projects/location";
import { isoDateTimeSchema } from "@/lib/api/schemas";

export const POI_CATEGORIES = [
  "Giáo dục & Tiện ích",
  "Hạ tầng kết nối",
  "Mua sắm & Giải trí",
  "Y tế & Sức khỏe",
  "Công viên & Cảnh quan",
  "Trung tâm & Hành chính",
] as const;

export const poiCategorySchema = z.enum(POI_CATEGORIES);
export type PoiCategory = z.output<typeof poiCategorySchema>;

export const poiOperationalStatusSchema = z.enum(POI_OPERATIONAL_STATUSES);
export type PoiLandmarkStatus = z.output<typeof poiOperationalStatusSchema>;

export const geoCoordsSchema = z.object({
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
});
export type GeoCoords = z.output<typeof geoCoordsSchema>;

export const poiLandmarkSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(160),
  slug: z.string().trim().min(1).max(180),
  category: z.string().trim().min(1).max(80),
  status: poiOperationalStatusSchema.default("OPERATIONAL"),
  address: z.string().nullable().optional().default(null),
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
  note: z.string().nullable().optional().default(null),
  isRegional: z.boolean().default(false),
  createdAt: isoDateTimeSchema.optional(),
  updatedAt: isoDateTimeSchema.optional(),
});
export type PoiLandmark = z.output<typeof poiLandmarkSchema>;

export const createPoiLandmarkInputSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Tên địa điểm phải có ít nhất 2 ký tự.")
    .max(160, "Tên địa điểm tối đa 160 ký tự."),
  slug: z.string().trim().min(1).max(180).optional(),
  category: z
    .string()
    .trim()
    .min(1, "Vui lòng chọn nhóm tiện ích.")
    .max(80, "Nhóm tiện ích tối đa 80 ký tự."),
  status: poiOperationalStatusSchema.optional().default("OPERATIONAL"),
  address: z.string().trim().max(300).nullable().optional(),
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
  note: z.string().trim().max(500).nullable().optional(),
  isRegional: z.boolean().optional(),
});
export type CreatePoiLandmarkInput = z.output<typeof createPoiLandmarkInputSchema>;

export const updatePoiLandmarkInputSchema = z
  .object({
    name: z
      .string()
      .trim()
      .min(2, "Tên địa điểm phải có ít nhất 2 ký tự.")
      .max(160, "Tên địa điểm tối đa 160 ký tự.")
      .optional(),
    slug: z.string().trim().min(1).max(180).optional(),
    category: z
      .string()
      .trim()
      .min(1, "Vui lòng chọn nhóm tiện ích.")
      .max(80, "Nhóm tiện ích tối đa 80 ký tự.")
      .optional(),
    status: poiOperationalStatusSchema.optional(),
    address: z.string().trim().max(300).nullable().optional(),
    lat: z.number().finite().min(-90).max(90).optional(),
    lng: z.number().finite().min(-180).max(180).optional(),
    note: z.string().trim().max(500).nullable().optional(),
    isRegional: z.boolean().optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "Cần cung cấp ít nhất một trường để cập nhật.",
  });
export type UpdatePoiLandmarkInput = z.output<typeof updatePoiLandmarkInputSchema>;

export const poiLandmarkListFilterSchema = z.object({
  search: z.string().trim().max(120).optional(),
  category: z.string().trim().max(80).optional(),
  status: poiOperationalStatusSchema.optional(),
});
export type PoiLandmarkListFilter = z.output<typeof poiLandmarkListFilterSchema>;

export const suggestPoisInputSchema = z.object({
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
  maxRadiusKm: z.number().finite().positive().max(200).optional(),
  limit: z.number().int().min(1).max(100).optional(),
  useLiveRouting: z.boolean().optional(),
});
export type SuggestPoisForProjectInput = z.output<typeof suggestPoisInputSchema>;

export const recalculatePoiDistancesInputSchema = z.object({
  projectCoords: geoCoordsSchema,
  items: z
    .array(
      z.object({
        key: z.string().trim().min(1).max(160),
        lat: z.number().finite().min(-90).max(90),
        lng: z.number().finite().min(-180).max(180),
      }),
    )
    .max(100),
});
export type RecalculateProjectPoiDistancesInput = z.output<
  typeof recalculatePoiDistancesInputSchema
>;

export type PoiTravelTimeSource = "mapbox" | "estimate";

export const poiCoordinateCheckStatusSchema = z.enum(["GREEN", "YELLOW", "RED"]);
export type PoiCoordinateCheckStatus = z.output<
  typeof poiCoordinateCheckStatusSchema
>;

export const verifyPoiCoordinateInputSchema = z.object({
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
  excludeId: z.string().trim().min(1).optional(),
  address: z.string().trim().max(300).nullable().optional(),
});
export type VerifyPoiCoordinateInput = z.output<
  typeof verifyPoiCoordinateInputSchema
>;

export const poiCoordinateFlagSchema = z.object({
  level: z.enum(["RED", "YELLOW"]),
  code: z.string(),
  message: z.string(),
});
export type PoiCoordinateFlag = z.output<typeof poiCoordinateFlagSchema>;

export interface PoiAnchorMetric {
  anchorSlug: string;
  anchorName: string;
  durationMinutes: number | null;
  drivingDistanceMeters: number | null;
  crowDistanceMeters: number;
  detourRatio: number | null;
}

export interface PoiCoordinateVerification {
  status: PoiCoordinateCheckStatus;
  inSuggestedBounds: boolean;
  snappedLat: number | null;
  snappedLng: number | null;
  snapDistanceMeters: number | null;
  waypointName: string;
  maxDetourRatio: number | null;
  nearestPeer: {
    id: string;
    name: string;
    slug: string;
    distanceMeters: number;
  } | null;
  anchorMetrics: PoiAnchorMetric[];
  routingSource: PoiTravelTimeSource;
  flags: PoiCoordinateFlag[];
}

export const searchMapboxPlaceInputSchema = z.object({
  query: z
    .string()
    .trim()
    .min(2, "Nhập ít nhất 2 ký tự để tìm địa điểm.")
    .max(160, "Từ khóa tìm kiếm tối đa 160 ký tự."),
});
export type SearchMapboxPlaceInput = z.output<
  typeof searchMapboxPlaceInputSchema
>;

export interface MapboxPlaceCandidate {
  id: string;
  name: string;
  placeName: string;
  lat: number;
  lng: number;
}

export const bulkImportPoiItemSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, "Tên địa điểm phải có ít nhất 2 ký tự.")
    .max(160, "Tên địa điểm tối đa 160 ký tự."),
  slug: z.string().trim().min(1).max(180).optional(),
  category: z
    .string()
    .trim()
    .min(1, "Thiếu nhóm tiện ích.")
    .max(80, "Nhóm tiện ích tối đa 80 ký tự."),
  status: poiOperationalStatusSchema.optional().default("OPERATIONAL"),
  address: z.string().trim().max(300).nullable().optional(),
  lat: z.number().finite().min(-90).max(90),
  lng: z.number().finite().min(-180).max(180),
  note: z.string().trim().max(500).nullable().optional(),
  isRegional: z.boolean().optional().default(false),
});
export type BulkImportPoiItemInput = z.output<typeof bulkImportPoiItemSchema>;

export const bulkImportPoisInputSchema = z
  .array(bulkImportPoiItemSchema)
  .min(1, "Danh sách nhập cần ít nhất 1 địa điểm POI.")
  .max(500, "Tối đa 500 địa điểm mỗi lần nhập hàng loạt.");
export type BulkImportPoisInput = z.output<typeof bulkImportPoisInputSchema>;

export interface BulkImportPoisResult {
  totalProcessed: number;
  created: number;
  updated: number;
}

export interface PoiDistanceEstimate {
  key: string;
  value: string;
  unit: "min";
  distanceMeters: number;
  source: PoiTravelTimeSource;
}

export interface RankedPoiSuggestion {
  landmark: PoiLandmark;
  distanceMeters: number;
  suggestedValue: string;
  suggestedUnit: "min";
  crowFliesLabel: string;
  source?: PoiTravelTimeSource;
}

const SEED_TIMESTAMP = "2026-04-15T00:00:00.000Z";

export const DEFAULT_SEED_POI_LANDMARKS: readonly PoiLandmark[] = [
  {
    id: "10000000-0000-4000-8000-000000000001",
    name: "UNIS Hanoi",
    slug: "unis-hanoi",
    category: "Giáo dục & Tiện ích",
    status: "OPERATIONAL",
    address: "G9 Ciputra, Phú Thượng, Tây Hồ, Hà Nội",
    lat: 21.0762,
    lng: 105.8035,
    note: "Trường Quốc tế Liên Hợp Quốc Hà Nội (IB)",
    isRegional: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "10000000-0000-4000-8000-000000000002",
    name: "SIS Ciputra",
    slug: "sis-ciputra",
    category: "Giáo dục & Tiện ích",
    status: "OPERATIONAL",
    address: "Block C3 Ciputra, Phú Thượng, Tây Hồ, Hà Nội",
    lat: 21.0785,
    lng: 105.8012,
    note: "Trường Quốc tế Singapore tại Ciputra",
    isRegional: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "10000000-0000-4000-8000-000000000003",
    name: "Hanoi Academy",
    slug: "hanoi-academy",
    category: "Giáo dục & Tiện ích",
    status: "OPERATIONAL",
    address: "D45-D46 Ciputra, Phú Thượng, Tây Hồ, Hà Nội",
    lat: 21.0803,
    lng: 105.8068,
    note: "Trường Song ngữ Quốc tế Hanoi Academy",
    isRegional: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "10000000-0000-4000-8000-000000000004",
    name: "Lotte Mall West Lake",
    slug: "lotte-mall-west-lake",
    category: "Mua sắm & Giải trí",
    status: "OPERATIONAL",
    address: "272 Võ Chí Công, Phú Thượng, Tây Hồ, Hà Nội",
    lat: 21.0757,
    lng: 105.8135,
    note: "Tổ hợp TTTM, thủy cung và rạp phim lớn nhất Tây Hồ",
    isRegional: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "10000000-0000-4000-8000-000000000005",
    name: "Hồ Tây - Vườn hoa Lạc Long Quân",
    slug: "ho-tay-vuon-hoa-lac-long-quan",
    category: "Công viên & Cảnh quan",
    status: "OPERATIONAL",
    address: "614 Lạc Long Quân, Nhật Tân, Tây Hồ, Hà Nội",
    lat: 21.0725,
    lng: 105.8156,
    note: "Bờ Tây Hồ và tuyến dạo bộ Trịnh Công Sơn",
    isRegional: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "10000000-0000-4000-8000-000000000006",
    name: "Sân bay Quốc tế Nội Bài",
    slug: "san-bay-quoc-te-noi-bai",
    category: "Hạ tầng kết nối",
    status: "OPERATIONAL",
    address: "Phú Minh, Sóc Sơn, Hà Nội",
    lat: 21.2212,
    lng: 105.8072,
    note: "Kết nối thẳng qua trục Võ Chí Công - Cầu Nhật Tân",
    isRegional: true,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "10000000-0000-4000-8000-000000000007",
    name: "Cầu Nhật Tân",
    slug: "cau-nhat-tan",
    category: "Hạ tầng kết nối",
    status: "OPERATIONAL",
    address: "Võ Chí Công, Phú Thượng, Tây Hồ, Hà Nội",
    lat: 21.0938,
    lng: 105.8211,
    note: "Cửa ngõ phía Bắc kết nối Đông Anh và sân bay Nội Bài",
    isRegional: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "10000000-0000-4000-8000-000000000008",
    name: "Cầu Thăng Long",
    slug: "cau-thang-long",
    category: "Hạ tầng kết nối",
    status: "OPERATIONAL",
    address: "Phạm Văn Đồng, Đông Ngạc, Bắc Từ Liêm, Hà Nội",
    lat: 21.0975,
    lng: 105.7867,
    note: "Trục Vành đai 3 trên cao kết nối Bắc Thăng Long",
    isRegional: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "10000000-0000-4000-8000-000000000009",
    name: "Công viên Hòa Bình",
    slug: "cong-vien-hoa-binh",
    category: "Công viên & Cảnh quan",
    status: "OPERATIONAL",
    address: "Phạm Văn Đồng, Xuân Đỉnh, Bắc Từ Liêm, Hà Nội",
    lat: 21.0641,
    lng: 105.7878,
    note: "Công viên cây xanh và hồ điều hòa 20 ha",
    isRegional: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "10000000-0000-4000-8000-000000000010",
    name: "Công viên nước Hồ Tây",
    slug: "cong-vien-nuoc-ho-tay",
    category: "Mua sắm & Giải trí",
    status: "OPERATIONAL",
    address: "614 Lạc Long Quân, Nhật Tân, Tây Hồ, Hà Nội",
    lat: 21.0736,
    lng: 105.8184,
    note: "Tổ hợp vui chơi giải trí ven Hồ Tây",
    isRegional: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "10000000-0000-4000-8000-000000000011",
    name: "Samsung R&D Center Starlake",
    slug: "samsung-r-d-center-starlake",
    category: "Trung tâm & Hành chính",
    status: "OPERATIONAL",
    address: "Lô B1CC1, KĐT Tây Hồ Tây (Starlake), Bắc Từ Liêm, Hà Nội",
    lat: 21.0558,
    lng: 105.7924,
    note: "Trung tâm R&D lớn nhất Đông Nam Á của Samsung",
    isRegional: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "10000000-0000-4000-8000-000000000012",
    name: "Trung tâm Ngoại Giao Đoàn",
    slug: "trung-tam-ngoai-giao-doan",
    category: "Trung tâm & Hành chính",
    status: "OPERATIONAL",
    address: "Xuân Tảo, Bắc Từ Liêm, Hà Nội",
    lat: 21.0663,
    lng: 105.7966,
    note: "Khu đoàn ngoại giao và cụm đại sứ quán quốc tế",
    isRegional: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "10000000-0000-4000-8000-000000000013",
    name: "Hồ Hoàn Kiếm",
    slug: "ho-hoan-kiem",
    category: "Trung tâm & Hành chính",
    status: "OPERATIONAL",
    address: "Đinh Tiên Hoàng, Hoàn Kiếm, Hà Nội",
    lat: 21.0288,
    lng: 105.8525,
    note: "Trung tâm lịch sử và lõi hành chính Thủ đô",
    isRegional: true,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "10000000-0000-4000-8000-000000000014",
    name: "Bệnh viện Tim Hà Nội CS2",
    slug: "benh-vien-tim-ha-noi-cs2",
    category: "Y tế & Sức khỏe",
    status: "OPERATIONAL",
    address: "Võ Chí Công, Xuân La, Tây Hồ, Hà Nội",
    lat: 21.0638,
    lng: 105.8058,
    note: "Bệnh viện chuyên khoa tim mạch tuyến đầu",
    isRegional: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "10000000-0000-4000-8000-000000000015",
    name: "Bệnh viện E",
    slug: "benh-vien-e",
    category: "Y tế & Sức khỏe",
    status: "OPERATIONAL",
    address: "89 Trần Cung, Nghĩa Tân, Cầu Giấy, Hà Nội",
    lat: 21.0512,
    lng: 105.7888,
    note: "Bệnh viện đa khoa trung ương hạng I",
    isRegional: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "10000000-0000-4000-8000-000000000016",
    name: "Bệnh viện Thu Cúc Thụy Khuê",
    slug: "benh-vien-thu-cuc-thuy-khue",
    category: "Y tế & Sức khỏe",
    status: "OPERATIONAL",
    address: "286 Thụy Khuê, Bưởi, Tây Hồ, Hà Nội",
    lat: 21.0457,
    lng: 105.8142,
    note: "Bệnh viện đa khoa quốc tế ven Hồ Tây",
    isRegional: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "10000000-0000-4000-8000-000000000017",
    name: "Ga Metro số 2 Nam Thăng Long",
    slug: "ga-metro-so-2-nam-thang-long",
    category: "Hạ tầng kết nối",
    status: "OPERATIONAL",
    address: "KĐT Ciputra, Phú Thượng, Tây Hồ, Hà Nội",
    lat: 21.0734,
    lng: 105.7982,
    note: "Ga đầu tuyến Metro số 2 Nam Thăng Long - Trần Hưng Đạo",
    isRegional: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "10000000-0000-4000-8000-000000000018",
    name: "Sân Golf Ciputra",
    slug: "san-golf-ciputra",
    category: "Công viên & Cảnh quan",
    status: "OPERATIONAL",
    address: "Ciputra Club, Xuân Đỉnh, Bắc Từ Liêm, Hà Nội",
    lat: 21.0796,
    lng: 105.7989,
    note: "Sân tập golf và câu lạc bộ thể thao Ciputra Club",
    isRegional: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "10000000-0000-4000-8000-000000000019",
    name: "Phủ Tây Hồ",
    slug: "phu-tay-ho",
    category: "Công viên & Cảnh quan",
    status: "OPERATIONAL",
    address: "52 Đặng Thai Mai, Quảng An, Tây Hồ, Hà Nội",
    lat: 21.0579,
    lng: 105.8185,
    note: "Bán đảo Quảng An và không gian văn hóa Hồ Tây",
    isRegional: false,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
  {
    id: "10000000-0000-4000-8000-000000000020",
    name: "Lotte Center Liễu Giai",
    slug: "lotte-center-lieu-giai",
    category: "Mua sắm & Giải trí",
    status: "OPERATIONAL",
    address: "54 Liễu Giai, Cống Vị, Ba Đình, Hà Nội",
    lat: 21.0319,
    lng: 105.8126,
    note: "Tổ hợp văn phòng hạng A, khách sạn và TTTM Ba Đình",
    isRegional: true,
    createdAt: SEED_TIMESTAMP,
    updatedAt: SEED_TIMESTAMP,
  },
];

const URBAN_ROAD_CIRCUITY_MULTIPLIER = 1.35;
const INNER_CITY_SPEED_KMH = 28;
const ARTERIAL_SPEED_KMH = 32;
const CORRIDOR_SPEED_KMH = 35;

/**
 * Estimates realistic Hanoi driving time (in minutes, min 1) from crow-flies meters.
 * Uses a 1.35x urban road multiplier and monotonic piecewise marginal speeds (28–35 km/h).
 */
export function estimateDrivingMinutesFromMeters(
  crowFliesMeters: number,
): number {
  if (!Number.isFinite(crowFliesMeters) || crowFliesMeters <= 0) {
    return 1;
  }

  const roadKm = (crowFliesMeters * URBAN_ROAD_CIRCUITY_MULTIPLIER) / 1000;
  const firstLegKm = Math.min(roadKm, 5);
  const secondLegKm = Math.min(Math.max(roadKm - 5, 0), 7);
  const thirdLegKm = Math.max(roadKm - 12, 0);

  const hours =
    firstLegKm / INNER_CITY_SPEED_KMH +
    secondLegKm / ARTERIAL_SPEED_KMH +
    thirdLegKm / CORRIDOR_SPEED_KMH;

  return Math.max(1, Math.round(hours * 60));
}

/**
 * Ranks shared POI landmarks by crow-flies distance from a project coordinate.
 * Landmarks marked `isRegional: true` are always included regardless of `maxRadiusKm`.
 */
export function rankPoiSuggestionsForProject(
  projectCoords: GeoCoords,
  landmarks: readonly PoiLandmark[],
  options?: { maxRadiusKm?: number; limit?: number },
): RankedPoiSuggestion[] {
  const maxRadiusKm = options?.maxRadiusKm ?? 5;
  const maxRadiusMeters =
    Number.isFinite(maxRadiusKm) && maxRadiusKm > 0
      ? maxRadiusKm * 1000
      : Number.POSITIVE_INFINITY;

  const ranked = landmarks
    .map((landmark) => {
      const distanceMeters = calculateCrowFliesMeters(projectCoords, {
        lat: landmark.lat,
        lng: landmark.lng,
      });
      return {
        landmark,
        distanceMeters,
        suggestedValue: String(estimateDrivingMinutesFromMeters(distanceMeters)),
        suggestedUnit: "min" as const,
        crowFliesLabel: formatCrowFliesDistance(distanceMeters),
      };
    })
    .filter(
      (entry) =>
        entry.landmark.isRegional || entry.distanceMeters <= maxRadiusMeters,
    )
    .sort((a, b) => {
      if (a.distanceMeters !== b.distanceMeters) {
        return a.distanceMeters - b.distanceMeters;
      }
      return a.landmark.name.localeCompare(b.landmark.name, "vi");
    });

  if (options?.limit && options.limit > 0) {
    return ranked.slice(0, options.limit);
  }

  return ranked;
}
