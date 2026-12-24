import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";
import test from "node:test";

import {
  projectOverviewBlockDataSchema,
  salesPolicyBlockDataSchema,
} from "@/features/projects/schemas";
import { evaluateImageAspectMatch } from "@/lib/media/aspect-ratio";

const root = process.cwd();

function readSrc(relativePath: string): string {
  return fs.readFileSync(path.join(root, relativePath), "utf8");
}

test("evaluateImageAspectMatch validates landscape-16-10, contain-any, and invalid dimensions", () => {
  for (const [width, height] of [
    [2400, 1350],
    [1600, 1000],
    [1500, 1000],
  ] as const) {
    const result = evaluateImageAspectMatch(width, height, "landscape-16-10");
    assert.equal(result.status, "ok", `${width}x${height} should be ok for 16:10`);
    assert.equal(result.message, null);
  }

  for (const [width, height] of [
    [1000, 1000],
    [900, 1200],
    [2560, 800],
  ] as const) {
    const result = evaluateImageAspectMatch(width, height, "landscape-16-10");
    assert.equal(
      result.status,
      "mismatch",
      `${width}x${height} should mismatch 16:10`,
    );
    assert.ok(result.estimatedCropPercent > 20);
    assert.ok(
      typeof result.message === "string" && result.message.length > 0,
      "mismatch must return a Vietnamese warning message",
    );
  }

  for (const [width, height] of [
    [1000, 1000],
    [900, 1600],
    [2400, 1350],
  ] as const) {
    const result = evaluateImageAspectMatch(width, height, "contain-any");
    assert.equal(result.status, "ok");
    assert.equal(result.estimatedCropPercent, 0);
    assert.equal(result.message, null);
  }

  for (const [width, height] of [
    [0, 1000],
    [1600, 0],
    [-100, 500],
    [Number.NaN, 1000],
    [1600, Number.POSITIVE_INFINITY],
  ] as const) {
    const result = evaluateImageAspectMatch(width, height, "landscape-16-10");
    assert.equal(result.status, "unknown");
    assert.equal(result.naturalRatio, null);
    assert.equal(result.message, null);
  }
});

test("projectOverviewBlockDataSchema and salesPolicyBlockDataSchema support optional imageFit", () => {
  const baseOverview = { heading: "Tổng quan dự án" };
  assert.equal(
    projectOverviewBlockDataSchema.safeParse(baseOverview).success,
    true,
  );
  assert.equal(
    projectOverviewBlockDataSchema.safeParse({
      ...baseOverview,
      imageFit: "cover",
    }).success,
    true,
  );
  assert.equal(
    projectOverviewBlockDataSchema.safeParse({
      ...baseOverview,
      imageFit: "contain",
    }).success,
    true,
  );
  assert.equal(
    projectOverviewBlockDataSchema.safeParse({
      ...baseOverview,
      imageFit: "stretch",
    }).success,
    false,
  );

  const baseSalesPolicy = {
    heading: "Chính sách bán hàng",
    subHeading: "Áp dụng quý 4",
    policies: [],
  };
  assert.equal(
    salesPolicyBlockDataSchema.safeParse(baseSalesPolicy).success,
    true,
  );
  assert.equal(
    salesPolicyBlockDataSchema.safeParse({
      ...baseSalesPolicy,
      imageFit: "cover",
    }).success,
    true,
  );
  assert.equal(
    salesPolicyBlockDataSchema.safeParse({
      ...baseSalesPolicy,
      imageFit: "contain",
    }).success,
    true,
  );
  assert.equal(
    salesPolicyBlockDataSchema.safeParse({
      ...baseSalesPolicy,
      imageFit: "stretch",
    }).success,
    false,
  );
});

test("public project image components standardize on aspect-[16/10] and wire imageFit", () => {
  const heroGallery = readSrc(
    "src/features/projects/components/ProjectHeroGallery.tsx",
  );
  const projectCard = readSrc("src/features/projects/components/ProjectCard.tsx");
  const overviewBlock = readSrc(
    "src/features/projects/blocks/ProjectOverviewBlock.tsx",
  );
  const salesPolicyBlock = readSrc(
    "src/features/projects/blocks/SalesPolicyBlock.tsx",
  );

  assert.ok(!heroGallery.includes("sm:aspect-[4/3]"));
  assert.ok(!projectCard.includes("sm:aspect-[4/3]"));
  assert.ok(!salesPolicyBlock.includes("aspect-[4/5]"));

  for (const [label, source] of [
    ["ProjectHeroGallery", heroGallery],
    ["ProjectCard", projectCard],
    ["ProjectOverviewBlock", overviewBlock],
    ["SalesPolicyBlock", salesPolicyBlock],
  ] as const) {
    assert.ok(
      source.includes("aspect-[16/10]"),
      `${label} must use aspect-[16/10]`,
    );
  }

  for (const [label, source] of [
    ["ProjectOverviewBlock", overviewBlock],
    ["SalesPolicyBlock", salesPolicyBlock],
  ] as const) {
    assert.ok(
      source.includes("SafeImage"),
      `${label} must render SafeImage`,
    );
    assert.ok(
      source.includes("fit={imageFit}"),
      `${label} must pass fit={imageFit} to SafeImage`,
    );
  }
});

test("SafeImage supports dual cover/contain aspect modes without IntersectionObserver", () => {
  const safeImage = readSrc("src/components/ui/safe-image.tsx");

  assert.ok(safeImage.includes("aspectClassName"));
  assert.ok(safeImage.includes("fit?: \"cover\" | \"contain\""));
  assert.ok(safeImage.includes("object-contain"));
  assert.ok(safeImage.includes("fill"));
  assert.ok(!safeImage.includes("IntersectionObserver"));
});

test("admin media guidance and block editors wire recommendedAspect and imageFit", () => {
  const picker = readSrc("src/features/media/components/MediaPickerInput.tsx");
  const identityCard = readSrc(
    "src/app/(admin)/admin/projects/[id]/edit/_components/ProjectIdentityCard.tsx",
  );
  const overviewFields = readSrc(
    "src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/ProjectOverviewFields.tsx",
  );
  const salesPolicyFields = readSrc(
    "src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/SalesPolicyFields.tsx",
  );

  assert.ok(picker.includes("evaluateImageAspectMatch"));
  assert.ok(picker.includes("mismatch"));
  assert.ok(identityCard.includes('recommendedAspect="landscape-16-10"'));

  for (const [label, source] of [
    ["ProjectOverviewFields", overviewFields],
    ["SalesPolicyFields", salesPolicyFields],
  ] as const) {
    assert.ok(source.includes("imageFit"), `${label} must edit imageFit`);
    assert.ok(
      source.includes("recommendedAspect"),
      `${label} must pass recommendedAspect to MediaPickerInput`,
    );
  }
});
