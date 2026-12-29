import {
  absoluteUrl,
  safeAbsoluteHttpUrl,
  siteConfig,
  type ResolvedSiteContact,
} from "@/config/site";
import type { ProjectSalesPolicyVersion } from "@/features/investment/policy-schema";
import { normalizeProjectFaq } from "@/features/projects/faq";
import {
  collectLatestFieldPhotos,
  resolveGallerySourceType,
} from "@/features/projects/field-log";
import { formatLegalDossierProgressLabel } from "@/features/projects/legal-dossier";
import {
  boundedCoord,
  extractCoordinatesFromBlocks,
} from "@/features/projects/location";
import type { ProjectDetail } from "@/features/projects/schemas";
import { isSafeNavigationHref } from "@/lib/format";
import { resolveSocialRasterImageUrl } from "@/lib/seo/metadata";

export interface BreadcrumbItem {
  name: string;
  path: string;
}

export interface CollectionItem {
  name: string;
  path: string;
  description?: string | null;
}

export function serializeJsonLd(value: unknown): string {
  return JSON.stringify(value).replace(/</g, "\\u003c");
}

export function resolveSafeSchemaImageUrl(
  path: string | null | undefined,
): string | null {
  const trimmed = path?.trim();
  if (!trimmed || trimmed.startsWith("//")) return null;
  return resolveSocialRasterImageUrl(trimmed);
}

const EDITORIAL_TEAM_AUTHOR_PATTERN =
  /^(?:ban|nhóm|phòng|đội ngũ|hồ sơ)\b/i;

export function resolveArticleAuthorType(
  authorName: string,
): "Organization" | "Person" {
  return EDITORIAL_TEAM_AUTHOR_PATTERN.test(authorName.trim())
    ? "Organization"
    : "Person";
}

export function createGlobalSiteGraphSchema(
  siteContact: ResolvedSiteContact,
) {
  return {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Organization",
        "@id": `${absoluteUrl("/")}#organization`,
        name: siteConfig.name,
        url: absoluteUrl("/"),
        description: siteConfig.description,
        telephone: siteContact.phoneE164,
        ...(siteContact.email ? { email: siteContact.email } : {}),
        areaServed: { "@type": "City", name: siteConfig.areaServed },
        knowsAbout: [
          "Pháp lý dự án chung cư",
          "Phân tích dòng tiền và Stress-Test lãi suất mua chung cư",
          "Đối chiếu tiến độ, mặt bằng và hạ tầng khu vực chung cư Hà Nội",
        ],
      },
      {
        "@type": "WebSite",
        "@id": `${absoluteUrl("/")}#website`,
        name: siteConfig.name,
        url: absoluteUrl("/"),
        inLanguage: siteConfig.language,
        publisher: { "@id": `${absoluteUrl("/")}#organization` },
      },
    ],
  };
}

/** Tạo BreadcrumbList JSON-LD chuẩn hoá dùng chung cho các route công khai. */
export function createBreadcrumbSchema(items: readonly BreadcrumbItem[]) {
  return {
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: items.map((item, index) => ({
      "@type": "ListItem",
      position: index + 1,
      name: item.name,
      item: absoluteUrl(item.path),
    })),
  };
}

/** Tạo CollectionPage + ItemList JSON-LD cho các trang danh mục nội dung. */
export function createCollectionPageSchema({
  name,
  description,
  path,
  items,
}: {
  name: string;
  description: string;
  path: string;
  items: readonly CollectionItem[];
}) {
  return {
    "@context": "https://schema.org",
    "@type": "CollectionPage",
    name,
    description,
    url: absoluteUrl(path),
    inLanguage: siteConfig.language,
    isPartOf: { "@id": `${absoluteUrl("/")}#website` },
    mainEntity: {
      "@type": "ItemList",
      numberOfItems: items.length,
      itemListElement: items.map((item, index) => ({
        "@type": "ListItem",
        position: index + 1,
        name: item.name,
        url: absoluteUrl(item.path),
        ...(item.description ? { description: item.description } : {}),
      })),
    },
  };
}

/** Tạo WebApplication JSON-LD cho công cụ tính dòng tiền & tầm giá an toàn tại /analysis. */
export function createAnalysisToolSchema(mode: "forward" | "reverse") {
  const isReverse = mode === "reverse";
  const path = isReverse ? "/analysis?mode=reverse" : "/analysis";
  return {
    "@context": "https://schema.org",
    "@type": "WebApplication",
    name: isReverse
      ? "Công cụ tính ngược tầm giá chung cư an toàn"
      : "Công cụ tính dòng tiền & Stress-Test lãi suất mua chung cư",
    description: isReverse
      ? "Xác định khung giá mua chung cư an toàn từ vốn tự có, mức trả góp tối đa hàng tháng, LTV ≤ 50% và 3 mốc Stress-Test lãi suất."
      : "Mô phỏng áp lực trả nợ sau khi hết ân hạn 0% tại 3 mức lãi suất (8,5% · 11,0% · 12,5%/năm) và tính dòng tiền cho thuê chung cư.",
    url: absoluteUrl(path),
    applicationCategory: "FinanceApplication",
    operatingSystem: "All",
    inLanguage: siteConfig.language,
    isAccessibleForFree: true,
    offers: {
      "@type": "Offer",
      price: "0",
      priceCurrency: "VND",
    },
    featureList: isReverse
      ? [
          "Tính khung giá mua chung cư an toàn theo vốn tự có",
          "Giới hạn tỷ lệ vay khuyến nghị LTV ≤ 50%",
          "Dự phòng thanh khoản & chi phí phát sinh",
          "Kiểm tra áp lực trả nợ ở 3 mốc lãi suất 8,5% · 11,0% · 12,5%/năm",
        ]
      : [
          "Mô phỏng dòng tiền trả góp & cho thuê chung cư",
          "Stress-Test 3 mốc lãi suất thả nổi 8,5% · 11,0% · 12,5%/năm",
          "Tính toán ROE dự phóng và khoản tiền cần bù hàng tháng",
          "Tạo đường dẫn chia sẻ kịch bản cá nhân hóa",
        ],
    provider: { "@id": `${absoluteUrl("/")}#organization` },
  };
}

const SCHEMA_OFFER_AVAILABILITY = {
  available: "https://schema.org/InStock",
  booking: "https://schema.org/PreOrder",
  "sold-out": "https://schema.org/SoldOut",
} as const;

function buildProjectOfferSchema(
  project: ProjectDetail,
  canonical: string,
) {
  const blocks = project.page?.blocks ?? [];
  const prices: number[] = [];
  const subOffers: Array<Record<string, unknown>> = [];

  for (const block of blocks) {
    if (block.type !== "PRICING_TABLE") continue;
    for (const item of block.data.priceList) {
      if (item.minPrice <= 0) continue;
      prices.push(item.minPrice);
      const hasMax = Boolean(item.maxPrice && item.maxPrice > item.minPrice);
      if (hasMax && item.maxPrice) {
        prices.push(item.maxPrice);
      }
      subOffers.push({
        "@type": "Offer",
        name: item.unitType,
        priceCurrency: "VND",
        ...(hasMax && item.maxPrice
          ? {
              priceSpecification: {
                "@type": "PriceSpecification",
                priceCurrency: "VND",
                minPrice: item.minPrice,
                maxPrice: item.maxPrice,
              },
            }
          : {
              price: item.minPrice,
            }),
        availability: SCHEMA_OFFER_AVAILABILITY[item.status],
        ...(project.priceAsOf ? { validFrom: project.priceAsOf } : {}),
        url: canonical,
      });
    }
  }

  if (prices.length === 0) return null;
  const lowPrice = Math.min(...prices);
  const highPrice = Math.max(...prices);
  return {
    "@type": "AggregateOffer",
    priceCurrency: "VND",
    lowPrice,
    ...(highPrice > lowPrice ? { highPrice } : {}),
    offerCount: subOffers.length,
    offers: subOffers,
  };
}

function buildProjectAdditionalProperties(
  project: ProjectDetail,
  activeSalesPolicy: ProjectSalesPolicyVersion | null,
): Array<{ "@type": "PropertyValue"; name: string; value: string }> {
  const props: Array<{ "@type": "PropertyValue"; name: string; value: string }> =
    [];
  const legalProgress = formatLegalDossierProgressLabel(project.legalDossier);
  if (legalProgress) {
    props.push({
      "@type": "PropertyValue",
      name: "Tiến độ pháp lý",
      value: legalProgress,
    });
  }
  if (project.priceAsOf) {
    props.push({
      "@type": "PropertyValue",
      name: "Thời điểm cập nhật giá",
      value: project.priceAsOf,
    });
  }
  if (project.legalCheckedAt) {
    props.push({
      "@type": "PropertyValue",
      name: "Ngày kiểm tra pháp lý",
      value: project.legalCheckedAt,
    });
  }
  const rawLegalSource = project.legalSourceUrl?.trim();
  const safeLegalSource =
    rawLegalSource && isSafeNavigationHref(rawLegalSource)
      ? safeAbsoluteHttpUrl(rawLegalSource)
      : null;
  if (safeLegalSource) {
    props.push({
      "@type": "PropertyValue",
      name: "Nguồn pháp lý gốc",
      value: safeLegalSource,
    });
  }
  if (activeSalesPolicy && activeSalesPolicy.status === "ACTIVE") {
    props.push({
      "@type": "PropertyValue",
      name: "Chính sách bán hàng áp dụng",
      value: `${activeSalesPolicy.versionCode} · ${activeSalesPolicy.title}`,
    });
    if (activeSalesPolicy.effectiveFrom || activeSalesPolicy.effectiveTo) {
      props.push({
        "@type": "PropertyValue",
        name: "Hiệu lực chính sách bán hàng",
        value: [
          activeSalesPolicy.effectiveFrom ?? "",
          activeSalesPolicy.effectiveTo ?? "",
        ]
          .filter(Boolean)
          .join(" → "),
      });
    }
  }
  return props;
}

/**
 * Collects unique, safe absolute raster image URLs for RealEstateListing JSON-LD.
 * Order: thumbnailUrl -> latest field photos -> gallery actual photos -> remaining gallery images.
 */
export function resolveSafeProjectSchemaImages(
  project: ProjectDetail,
  maxCount = 6,
): string[] {
  const limit = Math.max(1, maxCount);
  const collected: string[] = [];
  const seen = new Set<string>();

  const pushSafe = (raw: string | null | undefined) => {
    if (collected.length >= limit) return;
    const safeUrl = resolveSafeSchemaImageUrl(raw);
    if (!safeUrl || seen.has(safeUrl)) return;
    seen.add(safeUrl);
    collected.push(safeUrl);
  };

  pushSafe(project.thumbnailUrl);

  const blocks = project.page?.blocks;
  for (const fieldPhoto of collectLatestFieldPhotos(blocks, limit)) {
    pushSafe(fieldPhoto.src);
    if (collected.length >= limit) return collected;
  }

  const actualGalleryUrls: string[] = [];
  const otherGalleryUrls: string[] = [];
  if (Array.isArray(blocks)) {
    for (const block of blocks) {
      if (block.type !== "IMAGE_GALLERY") continue;
      for (const item of block.data.images) {
        if (!item?.url) continue;
        if (resolveGallerySourceType(item) === "actual") {
          actualGalleryUrls.push(item.url);
        } else {
          otherGalleryUrls.push(item.url);
        }
      }
    }
  }

  for (const url of [...actualGalleryUrls, ...otherGalleryUrls]) {
    pushSafe(url);
    if (collected.length >= limit) return collected;
  }

  return collected;
}

function resolveExactProjectGeoCoordinates(
  project: ProjectDetail,
): { "@type": "GeoCoordinates"; latitude: number; longitude: number } | null {
  const candidate =
    project.coordinates && project.coordinates.approximate !== true
      ? project.coordinates
      : extractCoordinatesFromBlocks(project.page?.blocks);

  if (!candidate) return null;
  const lat = boundedCoord(candidate.lat, -90, 90);
  const lng = boundedCoord(candidate.lng, -180, 180);
  if (lat === null || lng === null) return null;

  return {
    "@type": "GeoCoordinates",
    latitude: lat,
    longitude: lng,
  };
}

/** Tạo RealEstateListing JSON-LD đầy đủ kèm AggregateOffer/Offer, GeoCoordinates chính xác và mảng ảnh sạch. */
export function createProjectListingSchema({
  project,
  activeSalesPolicy = null,
}: {
  project: ProjectDetail;
  activeSalesPolicy?: ProjectSalesPolicyVersion | null;
}) {
  const canonical = absoluteUrl(`/projects/${project.slug}`);
  const offerRange = buildProjectOfferSchema(project, canonical);
  const listingImages = resolveSafeProjectSchemaImages(project);
  const imageField =
    listingImages.length === 1
      ? listingImages[0]
      : listingImages.length > 1
        ? listingImages
        : undefined;
  const geo = resolveExactProjectGeoCoordinates(project);
  const trimmedLocation = project.location?.trim() || "";
  const aboutEntity =
    trimmedLocation || geo
      ? {
          "@type":
            project.productType === "LOW_RISE"
              ? "Residence"
              : "ApartmentComplex",
          name: project.name,
          ...(trimmedLocation
            ? {
                address: {
                  "@type": "PostalAddress",
                  streetAddress: trimmedLocation,
                  addressLocality: siteConfig.areaServed,
                  addressCountry: "VN",
                },
              }
            : {}),
          ...(geo ? { geo } : {}),
        }
      : undefined;
  const additionalProperty = buildProjectAdditionalProperties(
    project,
    activeSalesPolicy,
  );

  return {
    "@context": "https://schema.org",
    "@type": "RealEstateListing",
    name: project.name,
    description: project.description ?? undefined,
    url: canonical,
    ...(imageField ? { image: imageField } : {}),
    ...(aboutEntity ? { about: aboutEntity } : {}),
    ...(offerRange ? { offers: offerRange } : {}),
    ...(additionalProperty.length > 0 ? { additionalProperty } : {}),
    ...(project.analystName?.trim()
      ? {
          author: {
            "@type": resolveArticleAuthorType(project.analystName),
            name: project.analystName.trim(),
          },
        }
      : {}),
    mainEntityOfPage: {
      "@type": "WebPage",
      "@id": canonical,
      ...(project.reviewerName?.trim()
        ? {
            reviewedBy: {
              "@type": resolveArticleAuthorType(project.reviewerName),
              name: project.reviewerName.trim(),
            },
          }
        : {}),
    },
    ...(project.publishedAt ? { datePosted: project.publishedAt } : {}),
    ...(project.updatedAt ? { dateModified: project.updatedAt } : {}),
    provider: { "@id": `${absoluteUrl("/")}#organization` },
  };
}

/**
 * Tạo Schema.org FAQPage tách biệt khỏi RealEstateListing cho các câu hỏi hiển thị trên trang.
 * Lưu ý kỹ thuật: Google đã thu hẹp FAQ rich results xuống các trang chính phủ/y tế uy tín
 * từ tháng 08/2023; markup này phục vụ ngữ nghĩa Schema.org cho AI Search, Knowledge Graph
 * và People Also Ask (không kỳ vọng FAQ rich result trên Google Search).
 */
export function createProjectFaqSchema(project: ProjectDetail) {
  const items = normalizeProjectFaq(project.analysis?.faq);
  if (items.length === 0) return null;

  return {
    "@context": "https://schema.org",
    "@type": "FAQPage",
    url: absoluteUrl(`/projects/${project.slug}#project-faq`),
    mainEntity: items.map((item) => ({
      "@type": "Question",
      name: item.question,
      acceptedAnswer: {
        "@type": "Answer",
        text: item.answer,
      },
    })),
  };
}
