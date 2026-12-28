import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  CLIENT_COMPRESS_CONFIG,
  compressMediaFileForUpload,
  generateMediaPreviewForUpload,
  isHighDetailCompressionTarget,
  PREVIEW_COMPRESS_CONFIG,
} from "@/features/media/client-compress";

const root = process.cwd();

function readSrc(relPath: string): string {
  return fs.readFileSync(path.join(root, relPath), "utf8");
}

test("1. client-compress supports high-detail CHART_MAP/FLOOR_PLAN and safe 768px preview fallback", async () => {
  assert.equal(PREVIEW_COMPRESS_CONFIG.maxEdge, 768);
  assert.equal(PREVIEW_COMPRESS_CONFIG.webpQuality, 0.78);
  assert.equal(PREVIEW_COMPRESS_CONFIG.fallbackWebpQuality, 0.68);
  assert.equal(PREVIEW_COMPRESS_CONFIG.maxBytes, 512 * 1024);
  assert.equal(CLIENT_COMPRESS_CONFIG.floorPlanMaxEdge, 3600);
  assert.equal(CLIENT_COMPRESS_CONFIG.floorPlanWebpQuality, 0.94);

  assert.equal(isHighDetailCompressionTarget("FLOOR_PLAN"), true);
  assert.equal(isHighDetailCompressionTarget("CHART_MAP"), true);
  assert.equal(isHighDetailCompressionTarget("floor-plans"), true);
  assert.equal(isHighDetailCompressionTarget("ho-so-chung-cu/floor-plans"), true);
  assert.equal(isHighDetailCompressionTarget("RENDER"), false);
  assert.equal(isHighDetailCompressionTarget("projects"), false);

  const smallPng = new File([new Uint8Array(2048)], "chart.png", {
    type: "image/png",
  });
  for (const target of ["FLOOR_PLAN", "CHART_MAP"] as const) {
    const res = await compressMediaFileForUpload(smallPng, target);
    assert.equal(res.skipped, true, `${target} PNG <= 2.5MB must skip re-encoding`);
    assert.equal(res.file, smallPng);
  }

  const preserved = await compressMediaFileForUpload(smallPng, "RENDER", {
    preserveOriginal: true,
  });
  assert.equal(preserved.skipped, true);

  const pdfFile = new File([new Uint8Array(1024)], "policy.pdf", {
    type: "application/pdf",
  });
  const svgFile = new File([new Uint8Array(512)], "icon.svg", {
    type: "image/svg+xml",
  });
  const gifFile = new File([new Uint8Array(512)], "anim.gif", {
    type: "image/gif",
  });

  assert.equal(await generateMediaPreviewForUpload(pdfFile), null);
  assert.equal(await generateMediaPreviewForUpload(svgFile), null);
  assert.equal(await generateMediaPreviewForUpload(gifFile), null);
  // Node.js has no createImageBitmap, so preview generation must fail safely with null.
  assert.equal(await generateMediaPreviewForUpload(smallPng), null);
});

test("2. MediaPickerInput preserves legacy callers via resolveAssetKindFromFolder and wires scope/preview/onSelectAsset", () => {
  const pickerSrc = readSrc("src/features/media/components/MediaPickerInput.tsx");
  assert.ok(pickerSrc.includes("useMediaScope()"));
  assert.ok(pickerSrc.includes("resolveAssetKindFromFolder(folder)"));
  assert.ok(pickerSrc.includes("generateMediaPreviewForUpload(file)"));
  assert.ok(pickerSrc.includes('formData.append("assetKind", effectiveAssetKind)'));
  assert.ok(pickerSrc.includes('formData.append(\n          "scopes"'));
  assert.ok(pickerSrc.includes('formData.append("preview", preview)'));
  assert.ok(pickerSrc.includes("onSelectAsset?.(uploaded)"));
  assert.ok(pickerSrc.includes("result.deduplicated"));
});

test("3. MediaScopeProvider wraps Project/Article editors and dialogs auto-fill metadata conditionally", () => {
  const projectEditorSrc = readSrc(
    "src/app/(admin)/admin/projects/[id]/edit/_components/ProjectPageEditorClient.tsx",
  );
  assert.ok(projectEditorSrc.includes("<MediaScopeProvider"));
  assert.ok(projectEditorSrc.includes('entityType: "PROJECT"'));

  const articleEditorSrc = readSrc(
    "src/app/(admin)/admin/content/[id]/edit/_components/ArticleEditorClient.tsx",
  );
  assert.ok(articleEditorSrc.includes("<MediaScopeProvider"));
  assert.ok(articleEditorSrc.includes('entityType: "ARTICLE"'));

  const galleryFieldsSrc = readSrc(
    "src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/GalleryFields.tsx",
  );
  assert.ok(galleryFieldsSrc.includes('assetKind="RENDER"'));
  assert.ok(galleryFieldsSrc.includes("onSelectAsset="));
  assert.ok(galleryFieldsSrc.includes("Hình ảnh dự án"));

  const insertImageSrc = readSrc(
    "src/app/(admin)/admin/content/[id]/edit/_components/InsertImageDialog.tsx",
  );
  assert.ok(insertImageSrc.includes('assetKind="EDITORIAL"'));
  assert.ok(insertImageSrc.includes("onSelectAsset="));
  assert.ok(insertImageSrc.includes("!alt.trim()"));

  const policyMetaSrc = readSrc(
    "src/app/(admin)/admin/projects/[id]/edit/_components/sales-policies/PolicyVersionMetadataSection.tsx",
  );
  assert.ok(policyMetaSrc.includes("<MediaPickerInput"));
  assert.ok(policyMetaSrc.includes('accept="pdf"'));
  assert.ok(policyMetaSrc.includes('assetKind="SALES_DOC"'));
});

test("4. Admin Media Library wires multi-axis DAM filters, dedupe notice, batch assign, reconcile, and public-doc warning", () => {
  const librarySrc = readSrc(
    "src/app/(admin)/admin/media/_components/MediaLibraryClient.tsx",
  );
  for (const token of [
    "filterAssetKind",
    "filterAiStatus",
    "filterUsage",
    "filterScopeMode",
    "deduplicated",
    "batchAssignMediaScopeAction",
    "reconcileMediaUsageLinksAction",
    "<MediaMetadataDialog",
    "generateMediaPreviewForUpload",
  ]) {
    assert.ok(librarySrc.includes(token), `MediaLibraryClient missing ${token}`);
  }

  const dropzoneSrc = readSrc(
    "src/app/(admin)/admin/media/_components/MediaUploadDropzone.tsx",
  );
  assert.ok(dropzoneSrc.includes('selectedAssetKind === "LEGAL_DOC"'));
  assert.ok(dropzoneSrc.includes('selectedAssetKind === "SALES_DOC"'));
  assert.ok(dropzoneSrc.includes("link công khai"));

  const pageSrc = readSrc("src/app/(admin)/admin/media/page.tsx");
  assert.ok(pageSrc.includes("HANOI_AREAS"));
  assert.ok(pageSrc.includes("projectOptions="));
  assert.ok(pageSrc.includes("articleOptions="));
  assert.ok(!pageSrc.includes("rounded-full"));
});

test("5. MediaUsageDialog routes by entityType and MediaMetadataDialog allows human VERIFIED status", () => {
  const usageSrc = readSrc(
    "src/app/(admin)/admin/media/_components/MediaUsageDialog.tsx",
  );
  assert.ok(usageSrc.includes('reference.entityType === "ARTICLE"'));
  assert.ok(usageSrc.includes("/admin/content/${reference.projectId}/edit"));
  assert.ok(usageSrc.includes("/admin/projects/${reference.projectId}/edit"));
  assert.ok(usageSrc.includes("Mở bài viết"));
  assert.ok(usageSrc.includes("Mở dự án"));

  const metadataSrc = readSrc(
    "src/app/(admin)/admin/media/_components/MediaMetadataDialog.tsx",
  );
  assert.ok(metadataSrc.includes("MEDIA_AI_STATUSES"));
  assert.ok(metadataSrc.includes("VERIFIED"));
  assert.ok(metadataSrc.includes("updateMediaMetadataAction"));
  assert.ok(metadataSrc.includes("replaceScopes"));
});

test("6. Admin media surfaces preserve ResponsiveImage, preserveOriginal, and SVG blocks", () => {
  const imageSurfaces = [
    "src/app/(admin)/admin/media/_components/MediaAssetCard.tsx",
    "src/app/(admin)/admin/media/_components/MediaMetadataDialog.tsx",
    "src/features/media/components/MediaLibraryModal.tsx",
    "src/features/media/components/MediaPickerInput.tsx",
  ];
  for (const relPath of imageSurfaces) {
    const src = readSrc(relPath);
    assert.ok(/<ResponsiveImage\b/.test(src), `${relPath} must use <ResponsiveImage>`);
    assert.ok(!src.includes("next/image"), `${relPath} must not import next/image`);
    assert.ok(!/<img(?:\s|\/?>)/.test(src), `${relPath} must not use raw <img>`);
    assert.ok(!src.includes("node:crypto"), `${relPath} must not import node:crypto`);
    assert.ok(!src.includes("node:fs"), `${relPath} must not import node:fs`);
  }

  for (const relPath of [
    "src/app/(admin)/admin/media/_components/MediaUploadDropzone.tsx",
    "src/app/(admin)/admin/media/_components/MediaLibraryClient.tsx",
    "src/features/media/components/MediaPickerInput.tsx",
  ]) {
    const src = readSrc(relPath);
    assert.ok(
      !src.includes("image/svg+xml"),
      `${relPath} must not allow image/svg+xml`,
    );
  }

  const dropzoneSrc = readSrc(
    "src/app/(admin)/admin/media/_components/MediaUploadDropzone.tsx",
  );
  assert.ok(dropzoneSrc.includes("media-preserve-original"));
  const librarySrc = readSrc(
    "src/app/(admin)/admin/media/_components/MediaLibraryClient.tsx",
  );
  assert.ok(librarySrc.includes("preserveOriginal"));
});
