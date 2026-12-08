import type { Metadata } from "next";

import {
  absoluteUrl,
  safeAbsoluteHttpUrl,
  siteConfig,
} from "@/config/site";

interface PageMetadataInput {
  title: string;
  description: string;
  path: string;
  type?: "website" | "article";
  image?: string | null;
  imageAlt?: string;
  publishedTime?: string;
  modifiedTime?: string;
  authors?: string[];
  noIndex?: boolean;
}

export function createPageMetadata({
  title,
  description,
  path,
  type = "website",
  image,
  imageAlt = title,
  publishedTime,
  modifiedTime,
  authors,
  noIndex = false,
}: PageMetadataInput): Metadata {
  const canonical = absoluteUrl(path);
  const socialImage =
    (image ? safeAbsoluteHttpUrl(image) : null) ||
    absoluteUrl("/opengraph-image");
  const images = [
    {
      url: socialImage,
      width: 1200,
      height: 630,
      alt: imageAlt,
    },
  ];

  const openGraph: Metadata["openGraph"] =
    type === "article"
      ? {
          title,
          description,
          url: canonical,
          siteName: siteConfig.name,
          locale: siteConfig.locale,
          type: "article",
          images,
          ...(publishedTime ? { publishedTime } : {}),
          ...(modifiedTime ? { modifiedTime } : {}),
          ...(authors?.length ? { authors } : {}),
        }
      : {
          title,
          description,
          url: canonical,
          siteName: siteConfig.name,
          locale: siteConfig.locale,
          type: "website",
          images,
        };

  return {
    title: title
      .toLocaleLowerCase("vi")
      .includes(siteConfig.name.toLocaleLowerCase("vi"))
        ? { absolute: title }
        : title,
    description,
    alternates: { canonical },
    openGraph,
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [socialImage],
    },
    robots: noIndex
      ? { index: false, follow: false, nocache: true }
      : { index: true, follow: true },
  };
}
