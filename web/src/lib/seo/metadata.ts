import type { Metadata } from "next";

import {
  absoluteUrl,
  safeAbsoluteHttpUrl,
  siteConfig,
} from "@/config/site";
import { STATIC_OG_IMAGE_PATH } from "@/lib/seo/social-image";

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
  follow?: boolean;
  omitCanonical?: boolean;
}

export function resolveSocialRasterImageUrl(
  image: string | null | undefined,
): string | null {
  if (!image) return null;
  const resolved = safeAbsoluteHttpUrl(image);
  if (!resolved) return null;
  try {
    const pathname = new URL(resolved).pathname.toLowerCase();
    if (pathname.endsWith(".svg")) return null;
    return resolved;
  } catch {
    return null;
  }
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
  follow,
  omitCanonical = false,
}: PageMetadataInput): Metadata {
  const canonical = absoluteUrl(path);
  const socialImage =
    resolveSocialRasterImageUrl(image) || absoluteUrl(STATIC_OG_IMAGE_PATH);
  const resolvedFollow = follow ?? !noIndex;
  const images = [
    {
      url: socialImage,
      width: 1200,
      height: 630,
      alt: imageAlt,
    },
  ];

  const baseOpenGraph = {
    title,
    description,
    url: canonical,
    siteName: siteConfig.name,
    locale: siteConfig.locale,
    images,
  };

  const openGraph: Metadata["openGraph"] =
    type === "article"
      ? {
          ...baseOpenGraph,
          type: "article",
          ...(publishedTime ? { publishedTime } : {}),
          ...(modifiedTime ? { modifiedTime } : {}),
          ...(authors?.length ? { authors } : {}),
        }
      : {
          ...baseOpenGraph,
          type: "website",
        };

  return {
    title: title
      .toLocaleLowerCase("vi")
      .includes(siteConfig.name.toLocaleLowerCase("vi"))
        ? { absolute: title }
        : title,
    description,
    ...(omitCanonical ? {} : { alternates: { canonical } }),
    openGraph,
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: [socialImage],
    },
    robots: noIndex
      ? { index: false, follow: resolvedFollow, nocache: true }
      : { index: true, follow: resolvedFollow },
  };
}
