import {
  HANOI_AREA_GROUPS,
  HANOI_AREAS,
  type HanoiAreaDefinition,
  type HanoiAreaKey,
} from "@/features/projects/areas";
import { isProjectComplete } from "@/features/projects/completeness";
import { matchesProjectArea } from "@/features/projects/filters";
import { summarizeLegalDossier } from "@/features/projects/legal-dossier";
import type { ProjectSummary } from "@/features/projects/schemas";

export const AREA_INDEXABLE_MIN_PROJECTS = 3;

export interface ResolvedAreaRoute {
  area: HanoiAreaDefinition;
  canonicalSlug: string;
  needsRedirect: boolean;
}

export interface IndexableAreaEntry {
  area: HanoiAreaDefinition;
  canonicalSlug: string;
  path: string;
  projectCount: number;
  lastModified: string | null;
}

export interface AreaMarketSummary {
  totalProjects: number;
  completeProjectCount: number;
  indexable: boolean;
  apartmentCount: number;
  lowRiseCount: number;
  minPriceBillion: number | null;
  maxPriceBillion: number | null;
  verifiedLegalMajorityCount: number;
  avgVerifiedMilestones: number | null;
  latestPriceAsOf: string | null;
  topTags: string[];
  compareSlugs: string[];
}

export interface AreaEditorialProfile {
  summary: string;
  dueDiligenceFocus: string;
}

export const AREA_EDITORIAL_PROFILES: Readonly<
  Record<HanoiAreaKey, AreaEditorialProfile>
> = {
  tay_ho: {
    summary:
      "Khu vực ven Hồ Tây gồm Quảng An, Xuân Diệu, Nhật Tân và Phú Thượng với nguồn cung căn hộ hạn chế và cộng đồng thuê quốc tế ổn định.",
    dueDiligenceFocus:
      "Kiểm tra hạn mức bán cho người nước ngoài, quy hoạch chỉ giới mở đường ven hồ và cam kết tầm nhìn trong hợp đồng mua bán.",
  },
  starlake: {
    summary:
      "Lõi đô thị Tây Hồ Tây do THT & Daewoo E&C phát triển, tập trung hạ tầng đồng bộ, cụm bộ ngành và các tổ hợp thương mại mới.",
    dueDiligenceFocus:
      "Đối chiếu tiến độ thông xe các tuyến đường nội khu 40m, phí quản lý có bao gồm bể bơi/gym hay không và thời hạn thanh toán khi ký HĐMB.",
  },
  ciputra: {
    summary:
      "Khu đô thị Nam Thăng Long quy mô lớn với mật độ cây xanh rộng, trường quốc tế UNIS/SIS và quỹ căn hộ lẫn thấp tầng nhiều giai đoạn.",
    dueDiligenceFocus:
      "Kiểm tra khoảng cách tòa tới Vành đai 2.5, phí sử dụng tiện ích chung Ciputra theo từng phân khu và điều khoản chuyển nhượng trước HĐMB.",
  },
  ngoai_giao_doan: {
    summary:
      "Khu tổ hợp cao tầng tiếp giáp Starlake và Công viên Hòa Bình, thu hút gia đình ở thực nhờ mặt bằng rộng và giá mềm hơn lõi Tây Hồ Tây.",
    dueDiligenceFocus:
      "Rà soát tiến độ cấp sổ hồng từng tòa, tỷ lệ chỗ đỗ ô tô thực tế dưới hầm và trạng thái hạ tầng kết nối Xuân Tảo – Nguyễn Văn Huyên.",
  },
  ba_dinh: {
    summary:
      "Quận trung tâm hành chính gồm Kim Mã, Liễu Giai, Giảng Võ và Ngọc Khánh với quỹ đất nội đô rất hạn chế.",
    dueDiligenceFocus:
      "Xác minh nguồn gốc pháp lý đất, mật độ thang máy giờ cao điểm và chi phí gửi xe do khu vực nội đô lõi thường thiếu chỗ đỗ ô tô.",
  },
  hoan_kiem: {
    summary:
      "Trung tâm lịch sử Hà Nội với rất ít dự án căn hộ mới, chủ yếu là quỹ căn boutique diện tích lớn và sản phẩm tích sản dài hạn.",
    dueDiligenceFocus:
      "Kiểm tra kỹ thời hạn sở hữu đất (lâu dài hay 50 năm), hồ sơ PCCC cải tạo và giới hạn chiều cao/giao thông khu vực phố cổ.",
  },
  dong_da: {
    summary:
      "Khu nội đô lâu đời quanh Láng Hạ, Thái Hà, Nguyễn Chí Thanh và Xã Đàn với nhu cầu ở thực cao và thanh khoản ổn định.",
    dueDiligenceFocus:
      "Chú ý mức độ ùn tắc trục giờ cao điểm, tỷ lệ chỗ đỗ xe hầm và hồ sơ pháp lý đối với các dự án chuyển đổi mục đích đất cũ.",
  },
  hai_ba_trung: {
    summary:
      "Trục Minh Khai, Bà Triệu, Phố Huế kết nối nhanh vào lõi Hoàn Kiếm, đa dạng từ chung cư cũ đến các đại đô thị tích hợp.",
    dueDiligenceFocus:
      "So sánh chênh lệch giá giữa các tòa cùng cụm, tiếng ồn mặt đường Vành đai 2 trên cao và chất lượng vận hành ban quản lý.",
  },
  cau_giay: {
    summary:
      "Trung tâm văn phòng và giáo dục phía Tây (Trung Hòa, Dịch Vọng, Yên Hòa) có thanh khoản mua bán lẫn cho thuê thuộc nhóm cao nhất Hà Nội.",
    dueDiligenceFocus:
      "Kiểm tra pháp lý sổ hồng các tòa cũ, lưu lượng thang máy, suất đỗ ô tô cố định và khả năng chịu áp lực giao thông trục Trần Duy Hưng.",
  },
  nam_tu_liem: {
    summary:
      "Tập trung nguồn cung lớn quanh Mỹ Đình, Mễ Trì, Tây Mỗ và Đại Mỗ với nhiều dự án cao tầng quy mô đại đô thị.",
    dueDiligenceFocus:
      "Đánh giá cạnh tranh nguồn cung thứ cấp trong cùng khu đô thị, tốc độ lấp đầy thực tế và tổng chi phí vay sau thời gian ân hạn 0%.",
  },
  bac_tu_liem: {
    summary:
      "Khu vực cửa ngõ Tây Bắc (Cổ Nhuế, Phú Diễn, Đông Ngạc) sở hữu mặt bằng giá dễ tiếp cận hơn so với lõi Tây Hồ Tây liền kề.",
    dueDiligenceFocus:
      "Rà soát quy hoạch mở đường trục Tây Thăng Long, nghĩa vụ tài chính đất và tiến độ bàn giao tiện ích ngoại khu cam kết.",
  },
  thanh_xuan: {
    summary:
      "Trục Nguyễn Tuân, Lê Văn Lương, Khuất Duy Tiến tập trung mật độ căn hộ cao với lợi thế gần trung tâm và tuyến đường sắt trên cao.",
    dueDiligenceFocus:
      "Kiểm tra mật độ căn/tầng, tỷ lệ thiếu hụt chỗ đỗ xe, quỹ đất công viên nội khu thực tế và tranh chấp quỹ bảo trì 2% nếu mua thứ cấp.",
  },
  ha_dong: {
    summary:
      "Quận phía Tây Nam (Văn Quán, Văn Phú, Mỗ Lao, Dương Nội) phù hợp ngân sách ở thực tầm trung với tuyến tàu điện Cát Linh – Hà Đông.",
    dueDiligenceFocus:
      "Đối chiếu thời gian di chuyển thực tế vào nội đô giờ cao điểm, hồ sơ nghiệm thu PCCC và chất lượng bàn giao thực tế của từng chủ đầu tư.",
  },
  hoai_duc: {
    summary:
      "Vành đai mở rộng phía Tây (An Khánh, Vân Canh, Kim Chung) tập trung nhiều khu đô thị mới và sản phẩm thấp tầng xen kẽ cao tầng.",
    dueDiligenceFocus:
      "Kiểm tra hạ tầng thoát nước, trường học – bệnh viện đã hoạt động thật hay còn trên quy hoạch và tiến độ thông xe Vành đai 3.5.",
  },
  long_bien: {
    summary:
      "Khu Đông sông Hồng (Việt Hưng, Sài Đồng, Bồ Đề, Ngọc Thụy) nổi bật nhờ quỹ đất rộng, mật độ thấp và hạ tầng đường lớn thông thoáng.",
    dueDiligenceFocus:
      "Tính toán kịch bản di chuyển qua cầu Chương Dương/Vĩnh Tuy giờ cao điểm, tiến độ cầu mới và chênh lệch phí dịch vụ theo phân khu.",
  },
  gia_lam: {
    summary:
      "Khu vực phía Đông (Trâu Quỳ, Đa Tốn, Kiêu Kỵ) có nguồn cung căn hộ rất dồi dào từ các đại đô thị quy mô lớn.",
    dueDiligenceFocus:
      "Phân tích kỹ tỷ suất cho thuê thực tế sau khi trừ phí quản lý/gửi xe và rủi ro cạnh tranh giá với quỹ căn chuyển nhượng lớn.",
  },
  dong_anh: {
    summary:
      "Khu Bắc sông Hồng (Cổ Loa, Vĩnh Ngọc, Hải Bối) đang phát triển mạnh về hạ tầng giao thông, trung tâm triển lãm và đô thị mới.",
    dueDiligenceFocus:
      "Theo dõi mốc phê duyệt quy hoạch thực tế, văn bản đủ điều kiện bán nhà ở hình thành trong tương lai và tránh mua theo kỳ vọng ngắn hạn.",
  },
  hoang_mai: {
    summary:
      "Quận phía Nam (Linh Đàm, Yên Sở, Định Công, Tam Trinh) có lượng dân cư đông và mặt bằng giá cạnh tranh cho nhóm mua ở thực.",
    dueDiligenceFocus:
      "Kiểm tra tiến độ mở rộng đường Tam Trinh, mật độ cư dân/thang máy và tình trạng ngập úng cục bộ sau mưa lớn tại từng tuyến phố.",
  },
};

export function getAreaSlugFromKey(areaKey: HanoiAreaKey): string {
  return areaKey.replace(/_/g, "-");
}

export function getAreaPath(areaKey: HanoiAreaKey): string {
  return `/areas/${getAreaSlugFromKey(areaKey)}`;
}

const AREA_BY_CANONICAL_SLUG = new Map<string, HanoiAreaDefinition>();
const AREA_BY_UNDERSCORE_KEY = new Map<string, HanoiAreaDefinition>();

for (const area of HANOI_AREAS) {
  const canonicalSlug = getAreaSlugFromKey(area.key);
  AREA_BY_CANONICAL_SLUG.set(canonicalSlug, area);
  if (area.key.includes("_")) {
    AREA_BY_UNDERSCORE_KEY.set(area.key.toLowerCase(), area);
  }
}

/**
 * Resolves a route slug strictly against the 18 canonical Hanoi areas.
 * Hyphen lowercase slugs match directly; underscore keys or uppercase variants redirect (308).
 * Unknown strings and secondary aliases return `null` (404) to prevent doorway pages.
 */
export function findHanoiAreaByRouteSlug(
  rawSlug: string,
): ResolvedAreaRoute | null {
  const trimmed = rawSlug.trim();
  if (!trimmed) return null;

  const normalized = trimmed.toLowerCase();
  const bySlug = AREA_BY_CANONICAL_SLUG.get(normalized);
  if (bySlug) {
    const canonicalSlug = getAreaSlugFromKey(bySlug.key);
    return {
      area: bySlug,
      canonicalSlug,
      needsRedirect: trimmed !== canonicalSlug,
    };
  }

  const byKey = AREA_BY_UNDERSCORE_KEY.get(normalized);
  if (byKey) {
    return {
      area: byKey,
      canonicalSlug: getAreaSlugFromKey(byKey.key),
      needsRedirect: true,
    };
  }

  return null;
}

export function getSiblingAreasInGroup(
  areaKey: HanoiAreaKey,
): readonly HanoiAreaDefinition[] {
  const group = HANOI_AREA_GROUPS.find((entry) =>
    entry.areas.some((area) => area.key === areaKey),
  );
  if (!group) return [];
  return group.areas.filter((area) => area.key !== areaKey);
}

export function isAreaIndexable(completePublishedCount: number): boolean {
  return completePublishedCount >= AREA_INDEXABLE_MIN_PROJECTS;
}

function getLatestIsoTimestamp(
  values: readonly (string | null | undefined)[],
): string | null {
  let bestIso: string | null = null;
  let bestTime = Number.NEGATIVE_INFINITY;

  for (const raw of values) {
    if (!raw) continue;
    const parsed = Date.parse(raw);
    if (Number.isNaN(parsed)) continue;
    if (parsed > bestTime) {
      bestTime = parsed;
      bestIso = raw;
    }
  }

  return bestIso;
}

/**
 * Returns only areas that meet the thin-content gate (>= 3 PUBLISHED complete projects),
 * suitable for `sitemap.xml` and indexable hub reporting.
 */
export function collectIndexableAreas(
  projects: readonly ProjectSummary[],
): IndexableAreaEntry[] {
  const completePublished = projects.filter(
    (project) =>
      project.publicationStatus === "PUBLISHED" && isProjectComplete(project),
  );

  const entries: Array<IndexableAreaEntry & { orderIndex: number }> = [];

  for (let orderIndex = 0; orderIndex < HANOI_AREAS.length; orderIndex += 1) {
    const area = HANOI_AREAS[orderIndex];
    if (!area) continue;

    const matched = completePublished.filter((project) =>
      matchesProjectArea(project, area.label),
    );
    if (!isAreaIndexable(matched.length)) continue;

    const canonicalSlug = getAreaSlugFromKey(area.key);
    entries.push({
      area,
      canonicalSlug,
      path: `/areas/${canonicalSlug}`,
      projectCount: matched.length,
      lastModified: getLatestIsoTimestamp(matched.map((item) => item.updatedAt)),
      orderIndex,
    });
  }

  entries.sort((a, b) => {
    if (b.projectCount !== a.projectCount) {
      return b.projectCount - a.projectCount;
    }
    return a.orderIndex - b.orderIndex;
  });

  return entries.map((entry) => ({
    area: entry.area,
    canonicalSlug: entry.canonicalSlug,
    path: entry.path,
    projectCount: entry.projectCount,
    lastModified: entry.lastModified,
  }));
}

/** Aggregates first-party market metrics strictly from PUBLISHED complete projects. */
export function summarizeAreaMarketData(
  projects: readonly ProjectSummary[],
): AreaMarketSummary {
  const completeProjects = projects.filter(
    (project) =>
      project.publicationStatus === "PUBLISHED" && isProjectComplete(project),
  );

  let apartmentCount = 0;
  let lowRiseCount = 0;
  let minPriceBillion: number | null = null;
  let maxPriceBillion: number | null = null;
  let verifiedLegalMajorityCount = 0;
  let dossierSampleCount = 0;
  let verifiedSum = 0;

  const tagCounts = new Map<string, { count: number; firstIndex: number }>();
  let tagIndex = 0;

  for (const project of completeProjects) {
    if (project.productType === "LOW_RISE") {
      lowRiseCount += 1;
    } else {
      apartmentCount += 1;
    }

    for (const candidate of [project.minPriceBillion, project.maxPriceBillion]) {
      if (
        typeof candidate === "number" &&
        Number.isFinite(candidate) &&
        candidate > 0
      ) {
        minPriceBillion =
          minPriceBillion === null ? candidate : Math.min(minPriceBillion, candidate);
        maxPriceBillion =
          maxPriceBillion === null ? candidate : Math.max(maxPriceBillion, candidate);
      }
    }

    if (project.legalDossier && project.legalDossier.milestones.length > 0) {
      const summary = summarizeLegalDossier(project.legalDossier);
      dossierSampleCount += 1;
      verifiedSum += summary.verifiedCount;
      if (summary.verifiedCount >= 4) {
        verifiedLegalMajorityCount += 1;
      }
    }

    for (const rawTag of project.tags ?? []) {
      const tag = rawTag.trim();
      if (!tag) continue;
      const existing = tagCounts.get(tag);
      if (existing) {
        existing.count += 1;
      } else {
        tagCounts.set(tag, { count: 1, firstIndex: tagIndex });
        tagIndex += 1;
      }
    }
  }

  const topTags = Array.from(tagCounts.entries())
    .sort((a, b) => {
      if (b[1].count !== a[1].count) return b[1].count - a[1].count;
      return a[1].firstIndex - b[1].firstIndex;
    })
    .slice(0, 4)
    .map(([tag]) => tag);

  return {
    totalProjects: projects.length,
    completeProjectCount: completeProjects.length,
    indexable: isAreaIndexable(completeProjects.length),
    apartmentCount,
    lowRiseCount,
    minPriceBillion,
    maxPriceBillion,
    verifiedLegalMajorityCount,
    avgVerifiedMilestones:
      dossierSampleCount > 0
        ? Math.round((verifiedSum / dossierSampleCount) * 10) / 10
        : null,
    latestPriceAsOf: getLatestIsoTimestamp(
      completeProjects.map((project) => project.priceAsOf),
    ),
    topTags,
    compareSlugs: completeProjects.slice(0, 3).map((project) => project.slug),
  };
}

function formatBillionValue(value: number): string {
  const formatted = Number.isInteger(value)
    ? String(value)
    : value.toFixed(1).replace(/\.0$/, "");
  return formatted.replace(".", ",");
}

export function buildAreaPageHeading(area: HanoiAreaDefinition): string {
  return `Dự án ${area.shortLabel ?? area.label}`;
}

export function buildAreaSeoTitle(area: HanoiAreaDefinition): string {
  return `Thẩm định chung cư ${area.shortLabel ?? area.label}`;
}

export function buildAreaSeoDescription(
  area: HanoiAreaDefinition,
  market: AreaMarketSummary,
): string {
  const displayName = area.label;
  if (market.completeProjectCount === 0) {
    return `${displayName}: ${AREA_EDITORIAL_PROFILES[area.key].dueDiligenceFocus}`;
  }

  const parts: string[] = [
    `Tổng hợp ${market.completeProjectCount} hồ sơ đã kiểm chứng tại ${displayName}`,
  ];

  if (market.minPriceBillion !== null && market.maxPriceBillion !== null) {
    const priceLabel =
      market.minPriceBillion === market.maxPriceBillion
        ? `quanh ${formatBillionValue(market.minPriceBillion)} tỷ`
        : `${formatBillionValue(market.minPriceBillion)}–${formatBillionValue(market.maxPriceBillion)} tỷ`;
    parts.push(`khung giá ${priceLabel}`);
  }

  if (market.verifiedLegalMajorityCount > 0) {
    parts.push(
      `${market.verifiedLegalMajorityCount}/${market.completeProjectCount} dự án đạt từ 4/6 mốc pháp lý`,
    );
  } else {
    parts.push("đối chiếu 6 mốc pháp lý, điểm trừ & dòng tiền thực");
  }

  return `${parts.join(", ")}.`;
}
