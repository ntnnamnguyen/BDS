import {
  absoluteUrl,
  siteConfig,
  type ResolvedSiteContact,
} from "@/config/site";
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
