import {
  absoluteUrl,
  safeAbsoluteHttpUrl,
  siteConfig,
  type ResolvedSiteContact,
} from "@/config/site";
import type { ProjectSalesPolicyVersion } from "@/features/investment/policy-schema";
import { formatLegalDossierProgressLabel } from "@/features/projects/legal-dossier";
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
  return resolveSocialRasterImageUrl(path);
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

/** Tạo RealEstateListing JSON-LD đầy đủ kèm AggregateOffer/Offer và thuộc tính kiểm chứng. */
export function createProjectListingSchema({
  project,
  activeSalesPolicy = null,
}: {
  project: ProjectDetail;
  activeSalesPolicy?: ProjectSalesPolicyVersion | null;
}) {
  const canonical = absoluteUrl(`/projects/${project.slug}`);
  const offerRange = buildProjectOfferSchema(project, canonical);
  const listingImage = resolveSafeSchemaImageUrl(project.thumbnailUrl);
  const aboutEntity = project.location?.trim()
    ? {
        "@type":
          project.productType === "LOW_RISE" ? "Residence" : "ApartmentComplex",
        name: project.name,
        address: {
          "@type": "PostalAddress",
          streetAddress: project.location.trim(),
          addressLocality: siteConfig.areaServed,
          addressCountry: "VN",
        },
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
    ...(listingImage ? { image: listingImage } : {}),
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
