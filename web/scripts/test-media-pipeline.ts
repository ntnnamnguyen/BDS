import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";
import { fileURLToPath } from "node:url";

import {
  CLIENT_COMPRESS_CONFIG,
  compressMediaFileForUpload,
} from "../src/features/media/client-compress";
import {
  buildCloudflareImageUrl,
  buildResponsiveImageAttrs,
  IMAGE_PRESET_QUALITY,
  IMAGE_PRESET_WIDTHS,
  isCloudflareTransformEnabled,
  isTransformableMediaUrl,
} from "../src/lib/media/image-url";

const root = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const CUSTOM_R2_BASE_URL = "https://media.hosochungcu.com";
const SAMPLE_R2_IMAGE = `${CUSTOM_R2_BASE_URL}/projects/tay-ho-villa/hero.webp`;

async function readText(relPath: string): Promise<string> {
  return readFile(path.join(root, relPath), "utf8");
}

test("1) IMAGE_PRESET_WIDTHS & buildResponsiveImageAttrs enforce bounded 1/2/3/0 widths", () => {
  assert.deepEqual([...IMAGE_PRESET_WIDTHS.thumb], [480]);
  assert.deepEqual([...IMAGE_PRESET_WIDTHS.card], [480, 960]);
  assert.deepEqual([...IMAGE_PRESET_WIDTHS.hero], [480, 960, 1920]);
  assert.deepEqual([...IMAGE_PRESET_WIDTHS.original], []);

  const thumb = buildResponsiveImageAttrs(SAMPLE_R2_IMAGE, {
    preset: "thumb",
    sizes: "72px",
    enabled: true,
    r2BaseUrl: CUSTOM_R2_BASE_URL,
  });
  assert.equal(thumb.transformed, true);
  assert.equal(thumb.fallbackSrc, SAMPLE_R2_IMAGE);
  assert.equal(thumb.sizes, "72px");
  assert.ok(thumb.srcSet, "thumb must emit srcSet");
  const thumbEntries = thumb.srcSet.split(", ");
  const [thumb480] = thumbEntries;
  assert.equal(thumbEntries.length, 1);
  assert.ok(thumb480);
  assert.ok(thumb480.endsWith(" 480w"));
  assert.equal(thumb.src, thumb480.replace(/ 480w$/, ""));

  const card = buildResponsiveImageAttrs(SAMPLE_R2_IMAGE, {
    preset: "card",
    sizes: "(min-width: 768px) 50vw, 100vw",
    enabled: true,
    r2BaseUrl: CUSTOM_R2_BASE_URL,
  });
  assert.equal(card.transformed, true);
  assert.ok(card.srcSet, "card must emit srcSet");
  const cardEntries = card.srcSet.split(", ");
  const [card480, card960] = cardEntries;
  assert.equal(cardEntries.length, 2);
  assert.ok(card480 && card960);
  assert.ok(card480.endsWith(" 480w"));
  assert.ok(card960.endsWith(" 960w"));
  assert.equal(card.src, card960.replace(/ 960w$/, ""));

  const hero = buildResponsiveImageAttrs(SAMPLE_R2_IMAGE, {
    preset: "hero",
    sizes: "100vw",
    enabled: true,
    r2BaseUrl: CUSTOM_R2_BASE_URL,
  });
  assert.equal(hero.transformed, true);
  assert.ok(hero.srcSet, "hero must emit srcSet");
  const heroEntries = hero.srcSet.split(", ");
  const [hero480, hero960, hero1920] = heroEntries;
  assert.equal(heroEntries.length, 3);
  assert.ok(hero480 && hero960 && hero1920);
  assert.ok(hero480.endsWith(" 480w"));
  assert.ok(hero960.endsWith(" 960w"));
  assert.ok(hero1920.endsWith(" 1920w"));
  assert.equal(hero.src, hero1920.replace(/ 1920w$/, ""));

  const original = buildResponsiveImageAttrs(SAMPLE_R2_IMAGE, {
    preset: "original",
    sizes: "100vw",
    enabled: true,
    r2BaseUrl: CUSTOM_R2_BASE_URL,
  });
  assert.equal(original.transformed, false);
  assert.equal(original.src, SAMPLE_R2_IMAGE);
  assert.equal(original.srcSet, undefined);
  assert.equal(original.sizes, undefined);
  assert.equal(original.fallbackSrc, SAMPLE_R2_IMAGE);
});

test("2) Cloudflare transform URLs include required flags and exact preset quality", () => {
  const sampleWithQuery = `${SAMPLE_R2_IMAGE}?v=2`;
  const directUrl = buildCloudflareImageUrl(sampleWithQuery, {
    width: 960,
    quality: IMAGE_PRESET_QUALITY.card,
  });
  assert.equal(
    directUrl,
    `${CUSTOM_R2_BASE_URL}/cdn-cgi/image/width=960,quality=82,format=auto,fit=scale-down,onerror=redirect/projects/tay-ho-villa/hero.webp?v=2`,
  );

  for (const preset of ["thumb", "card", "hero"] as const) {
    const expectedQuality = IMAGE_PRESET_QUALITY[preset];
    const attrs = buildResponsiveImageAttrs(SAMPLE_R2_IMAGE, {
      preset,
      enabled: true,
      r2BaseUrl: CUSTOM_R2_BASE_URL,
    });
    assert.equal(attrs.transformed, true);
    assert.ok(attrs.srcSet);

    for (const candidate of attrs.srcSet.split(", ")) {
      const [url] = candidate.split(" ");
      assert.ok(url, `${preset} srcSet entry must contain a URL`);
      assert.ok(
        url.startsWith(`${CUSTOM_R2_BASE_URL}/cdn-cgi/image/`),
        `${preset} URL must start with /cdn-cgi/image/ on custom R2 origin`,
      );
      assert.ok(url.includes("format=auto"), `${preset} must set format=auto`);
      assert.ok(
        url.includes("fit=scale-down"),
        `${preset} must set fit=scale-down`,
      );
      assert.ok(
        url.includes("onerror=redirect"),
        `${preset} must set onerror=redirect for quota fallback`,
      );
      assert.ok(
        url.includes(`quality=${expectedQuality}`),
        `${preset} must use quality=${expectedQuality}`,
      );
    }
  }

  assert.equal(IMAGE_PRESET_QUALITY.thumb, 75);
  assert.equal(IMAGE_PRESET_QUALITY.card, 82);
  assert.equal(IMAGE_PRESET_QUALITY.hero, 85);
});

test("3) Kill-switch disables Cloudflare transforms and returns original URL", () => {
  const disabled = buildResponsiveImageAttrs(SAMPLE_R2_IMAGE, {
    preset: "hero",
    sizes: "100vw",
    enabled: false,
    r2BaseUrl: CUSTOM_R2_BASE_URL,
  });
  assert.equal(disabled.transformed, false);
  assert.equal(disabled.src, SAMPLE_R2_IMAGE);
  assert.equal(disabled.srcSet, undefined);
  assert.equal(disabled.sizes, undefined);
  assert.equal(disabled.fallbackSrc, SAMPLE_R2_IMAGE);

  const prev = process.env.NEXT_PUBLIC_CF_IMAGE_TRANSFORM_ENABLED;
  try {
    delete process.env.NEXT_PUBLIC_CF_IMAGE_TRANSFORM_ENABLED;
    assert.equal(isCloudflareTransformEnabled(), false);

    process.env.NEXT_PUBLIC_CF_IMAGE_TRANSFORM_ENABLED = "false";
    assert.equal(isCloudflareTransformEnabled(), false);

    process.env.NEXT_PUBLIC_CF_IMAGE_TRANSFORM_ENABLED = "true";
    assert.equal(isCloudflareTransformEnabled(), true);
  } finally {
    if (prev === undefined) {
      delete process.env.NEXT_PUBLIC_CF_IMAGE_TRANSFORM_ENABLED;
    } else {
      process.env.NEXT_PUBLIC_CF_IMAGE_TRANSFORM_ENABLED = prev;
    }
  }
});

test("4) Quota/domain/format guards reject SVG, PDF, GIF, local/API, r2.dev, data/blob, mismatched origin, and pre-transformed URLs", () => {
  assert.equal(
    isTransformableMediaUrl(SAMPLE_R2_IMAGE, { r2BaseUrl: CUSTOM_R2_BASE_URL }),
    true,
  );

  const blockedCases: Array<{ label: string; src: string; r2BaseUrl?: string }> = [
    { label: "SVG lowercase", src: `${CUSTOM_R2_BASE_URL}/brand/logo.svg` },
    { label: "SVG uppercase with query", src: `${CUSTOM_R2_BASE_URL}/brand/logo.SVG?v=1` },
    { label: "PDF document", src: `${CUSTOM_R2_BASE_URL}/brochures/policy.pdf` },
    { label: "GIF animated", src: `${CUSTOM_R2_BASE_URL}/projects/anim.gif` },
    { label: "static /images/ path", src: "/images/project-fallback.svg" },
    { label: "proxy /api/media/ path", src: "/api/media/projects/hero.webp" },
    {
      label: "r2.dev public bucket",
      src: "https://pub-1234567890abcdef.r2.dev/projects/hero.webp",
      r2BaseUrl: "https://pub-1234567890abcdef.r2.dev",
    },
    { label: "data URI", src: "data:image/png;base64,iVBORw0KGgo=" },
    { label: "blob URI", src: "blob:https://hosochungcu.com/550e8400-e29b" },
    {
      label: "mismatched origin host",
      src: "https://cdn.other-domain.com/projects/hero.webp",
    },
    {
      label: "http downgraded origin",
      src: "http://media.hosochungcu.com/projects/hero.webp",
    },
    {
      label: "mismatched origin port",
      src: "https://media.hosochungcu.com:8443/projects/hero.webp",
    },
    {
      label: "already /cdn-cgi/image/",
      src: `${CUSTOM_R2_BASE_URL}/cdn-cgi/image/width=480,format=auto/projects/hero.webp`,
    },
  ];

  for (const item of blockedCases) {
    const r2BaseUrl = item.r2BaseUrl ?? CUSTOM_R2_BASE_URL;
    assert.equal(
      isTransformableMediaUrl(item.src, { r2BaseUrl }),
      false,
      `${item.label} must not be transformable`,
    );
    const attrs = buildResponsiveImageAttrs(item.src, {
      preset: "hero",
      enabled: true,
      r2BaseUrl,
    });
    assert.equal(attrs.transformed, false, `${item.label} must stay untransformed`);
    assert.equal(attrs.src, item.src, `${item.label} must preserve original src`);
    assert.equal(attrs.srcSet, undefined, `${item.label} must not emit srcSet`);
  }
});

test("5) Server upload route, /api/media serving route, and media.service satisfy security & usage contracts", async () => {
  const [uploadRoute, sameOriginHelper, mediaRoute, mediaService] = await Promise.all([
    readText("src/app/api/admin/media/upload/route.ts"),
    readText("src/lib/security/same-origin.ts"),
    readText("src/app/api/media/[...key]/route.ts"),
    readText("src/server/media/media.service.ts"),
  ]);

  // Dedicated admin upload route contracts
  assert.ok(
    /export async function POST\s*\(/.test(uploadRoute),
    "upload route must export POST handler",
  );
  assert.ok(
    uploadRoute.includes('from "@/lib/security/same-origin"') &&
      uploadRoute.includes("hasValidSameOrigin(request)") &&
      uploadRoute.includes("403") &&
      sameOriginHelper.includes("x-forwarded-host") &&
      sameOriginHelper.includes("origin"),
    "upload route must enforce Same-Origin CSRF check via shared helper returning 403",
  );
  assert.ok(
    uploadRoute.includes("isBasicAuthTransitionalMode") &&
      uploadRoute.includes("isValidAdminAuthorization"),
    "upload route must enforce Basic Auth verification when ADMIN_AUTH_MODE=basic",
  );
  assert.ok(
    uploadRoute.includes("uploadAdminMedia("),
    "upload route must delegate to uploadAdminMedia",
  );
  assert.ok(
    uploadRoute.includes("isSvgFile("),
    "upload route must reject SVG uploads",
  );
  assert.ok(
    uploadRoute.includes("MAX_MEDIA_FILE_SIZE_BYTES"),
    "upload route must enforce MAX_MEDIA_FILE_SIZE_BYTES",
  );
  assert.ok(
    uploadRoute.includes("private, no-store"),
    "upload route must set Cache-Control: private, no-store",
  );

  // R2 media serving route contracts
  assert.ok(
    /export async function HEAD\s*\(/.test(mediaRoute),
    "/api/media route must export HEAD handler",
  );
  assert.ok(
    mediaRoute.includes("if-none-match") && mediaRoute.includes("304"),
    "/api/media route must handle If-None-Match returning 304",
  );
  assert.ok(
    /cross-origin-resource-policy["']\s*,\s*["']cross-origin/i.test(mediaRoute),
    "/api/media route must set Cross-Origin-Resource-Policy: cross-origin",
  );
  assert.ok(
    mediaRoute.includes("access-control-allow-origin") &&
      mediaRoute.includes("vary"),
    "/api/media route must set Access-Control-Allow-Origin and Vary: Origin",
  );

  // Media service usage filtering & lazy loading contracts
  assert.ok(
    !mediaService.includes("loadMediaUsageTargets"),
    "media.service.ts must replace full-table loadMediaUsageTargets with MediaLink queries",
  );
  assert.ok(
    mediaService.includes("includeUsage") &&
      mediaService.includes("shouldLoadUsage"),
    "media.service.ts must support includeUsage option to skip usage scan",
  );
  assert.ok(
    /shouldLoadUsage[\s\S]{0,120}loadUsageCountMapByMediaIds\(prisma/.test(
      mediaService,
    ) && mediaService.includes("MediaLinkRole.USAGE"),
    "media.service.ts must guard MediaLink USAGE count loading behind shouldLoadUsage",
  );
  assert.ok(
    mediaService.includes('query.usage === "unused"') &&
      mediaService.includes('query.usage === "used"') &&
      /links:\s*\{\s*none:\s*\{\s*linkRole:\s*MediaLinkRole\.USAGE/.test(
        mediaService,
      ),
    "media.service.ts must filter unused/used items at SQL level via MediaLink",
  );
});

test("6) Public & Admin UI surfaces use ResponsiveImage with safe loading & 2-stage fallback", async () => {
  const responsiveImageSrc = await readText(
    "src/components/ui/responsive-image.tsx",
  );
  assert.ok(
    responsiveImageSrc.includes('"primary"') &&
      responsiveImageSrc.includes('"original"') &&
      responsiveImageSrc.includes('"fallback"') &&
      responsiveImageSrc.includes("onError") &&
      responsiveImageSrc.includes("attrs.transformed"),
    "ResponsiveImage must implement 2-stage onError fallback (primary -> original -> fallback)",
  );
  const disableMatches =
    responsiveImageSrc.match(
      /eslint-disable-next-line\s+@next\/next\/no-img-element/g,
    ) ?? [];
  assert.equal(
    disableMatches.length,
    1,
    "ResponsiveImage must contain the single spec-approved img eslint-disable comment",
  );

  const safeImageSrc = await readText("src/components/ui/safe-image.tsx");
  assert.ok(
    !safeImageSrc.includes("IntersectionObserver"),
    "SafeImage must not keep IntersectionObserver auto-preload for HD images",
  );
  for (const match of safeImageSrc.matchAll(/useEffect\s*\(/g)) {
    const start = match.index ?? 0;
    let depth = 0;
    let end = start;
    for (let i = safeImageSrc.indexOf("(", start); i < safeImageSrc.length; i += 1) {
      if (safeImageSrc[i] === "(") depth += 1;
      else if (safeImageSrc[i] === ")") {
        depth -= 1;
        if (depth === 0) {
          end = i + 1;
          break;
        }
      }
    }
    const effectBlock = safeImageSrc.slice(start, end);
    assert.ok(
      !effectBlock.includes("preloadHD"),
      "SafeImage must not invoke preloadHD inside useEffect auto-preload logic",
    );
  }
  const safeImageModalSrc = await readText(
    "src/components/ui/SafeImageZoomModal.tsx",
  );
  assert.ok(
    /preset\s*=\s*"hero"/.test(safeImageSrc),
    "SafeImage must use preset='hero' for standard view",
  );
  assert.ok(
    /preset\s*=\s*"original"/.test(safeImageModalSrc),
    "SafeImageZoomModal must use preset='original' inside Zoom view",
  );

  const projectCardSrc = await readText(
    "src/features/projects/components/ProjectCard.tsx",
  );
  assert.ok(
    !/loading\s*=\s*\{\s*safeImageIndex\s*===\s*0\s*\?\s*"eager"\s*:\s*"lazy"\s*\}/.test(
      projectCardSrc,
    ),
    "ProjectCard must not unconditionally set loading='eager' when safeImageIndex === 0",
  );

  const projectsExplorerSrc = await readText(
    "src/features/projects/components/ProjectsExplorerInteractive.tsx",
  );
  assert.ok(
    /priority\s*=\s*\{\s*index\s*<\s*2\s*\}/.test(projectsExplorerSrc),
    "ProjectsExplorerInteractive must only mark first 2 cards as priority",
  );

  const publicSurfaces = [
    "src/components/ui/safe-image.tsx",
    "src/components/ui/SafeImageZoomModal.tsx",
    "src/features/home/components/HomeHeroSlide.tsx",
    "src/features/projects/components/ProjectCard.tsx",
    "src/features/projects/components/ProjectHeroGallery.tsx",
    "src/features/projects/blocks/floor-plan/FloorPlanViews.tsx",
    "src/features/projects/blocks/FacilitiesBlock.tsx",
    "src/features/projects/blocks/TimelineBlock.tsx",
    "src/features/projects/components/detail/FeaturedUnitsSection.tsx",
    "src/features/projects/components/map/MapPreviewCards.tsx",
    "src/features/projects/components/compare/ComparisonTableGroups.tsx",
    "src/features/insights/components/InsightsExplorer.tsx",
  ];

  const safeImageWrappedSurfaces = [
    "src/features/projects/blocks/GalleryBlock.tsx",
    "src/features/projects/blocks/SalesPolicyBlock.tsx",
  ];

  const adminSurfaces = [
    "src/app/(admin)/admin/media/_components/MediaAssetCard.tsx",
    "src/features/media/components/MediaLibraryModal.tsx",
    "src/features/media/components/MediaPickerInput.tsx",
  ];

  for (const relPath of [...publicSurfaces, ...adminSurfaces]) {
    const source = await readText(relPath);
    assert.ok(
      /<ResponsiveImage\b/.test(source),
      `${relPath} must render <ResponsiveImage>`,
    );
    assert.ok(
      !source.includes("next/image"),
      `${relPath} must not import next/image`,
    );
    assert.ok(
      !/<img(?:\s|\/?>)/.test(source),
      `${relPath} must not render raw <img> for media`,
    );
  }

  for (const relPath of safeImageWrappedSurfaces) {
    const source = await readText(relPath);
    assert.ok(
      /<SafeImage\b/.test(source),
      `${relPath} must render <SafeImage> (wrapping <ResponsiveImage>)`,
    );
    assert.ok(
      !source.includes("next/image"),
      `${relPath} must not import next/image`,
    );
    assert.ok(
      !/<img(?:\s|\/?>)/.test(source),
      `${relPath} must not render raw <img> for media`,
    );
  }
});

test("7) SEO social-image and all 4 PDF templates never emit /cdn-cgi/image", async () => {
  const staticAssetTemplates = [
    "src/lib/seo/social-image.tsx",
    "src/features/insights/mdx/components/ArticleReportPdf.tsx",
    "src/features/projects/components/ComparisonReportPdf.tsx",
    "src/features/quotes/components/QuoteSheetPdf.tsx",
    "src/features/investment/components/InvestmentReport.tsx",
  ];

  for (const relPath of staticAssetTemplates) {
    const source = await readText(relPath);
    assert.ok(
      !source.includes("/cdn-cgi/image"),
      `${relPath} must not reference /cdn-cgi/image`,
    );
  }
});

test("8) Retina client compression thresholds and preserveOriginal bypass hold", async () => {
  assert.equal(CLIENT_COMPRESS_CONFIG.defaultMaxEdge, 2400);
  assert.equal(CLIENT_COMPRESS_CONFIG.defaultWebpQuality, 0.88);
  assert.equal(CLIENT_COMPRESS_CONFIG.floorPlanMaxEdge, 3600);
  assert.equal(CLIENT_COMPRESS_CONFIG.floorPlanWebpQuality, 0.94);
  assert.equal(
    CLIENT_COMPRESS_CONFIG.floorPlanPngKeepLimitBytes,
    2.5 * 1024 * 1024,
  );

  const sampleFile = new File([new Uint8Array(2048)], "master-plan.png", {
    type: "image/png",
  });
  const preserved = await compressMediaFileForUpload(sampleFile, "projects", {
    preserveOriginal: true,
  });
  assert.equal(preserved.skipped, true);
  assert.equal(preserved.file, sampleFile);
  assert.equal(preserved.savedBytes, 0);
  assert.equal(preserved.originalSize, sampleFile.size);
  assert.equal(preserved.compressedSize, sampleFile.size);

  const [dropzoneSrc, librarySrc] = await Promise.all([
    readText("src/app/(admin)/admin/media/_components/MediaUploadDropzone.tsx"),
    readText("src/app/(admin)/admin/media/_components/MediaLibraryClient.tsx"),
  ]);
  assert.ok(
    dropzoneSrc.includes("preserveOriginal") &&
      dropzoneSrc.includes("media-preserve-original") &&
      dropzoneSrc.includes('type="checkbox"'),
    "MediaUploadDropzone must expose preserveOriginal checkbox control",
  );
  assert.ok(
    librarySrc.includes("preserveOriginal") &&
      librarySrc.includes("onPreserveOriginalChange"),
    "MediaLibraryClient must wire preserveOriginal into upload flow",
  );
});
