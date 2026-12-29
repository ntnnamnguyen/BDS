import assert from "node:assert/strict";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const root = process.cwd();

async function readText(relPath) {
  return readFile(path.join(root, relPath), "utf8");
}

async function listTsxFiles(dirRelPath) {
  const dirAbsPath = path.join(root, dirRelPath);
  const results = [];

  async function walk(currentAbs) {
    const entries = await readdir(currentAbs, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(currentAbs, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (entry.isFile() && entry.name.endsWith(".tsx")) {
        results.push(path.relative(root, fullPath).split(path.sep).join("/"));
      }
    }
  }

  await walk(dirAbsPath);
  return results.sort();
}

function hasContainerOnSticky(source) {
  const classMatches = source.matchAll(/className\s*=\s*(?:"([^"]*)"|\{([\s\S]*?)\})/g);
  for (const match of classMatches) {
    const value = `${match[1] ?? ""} ${match[2] ?? ""}`;
    if (value.includes("@container") && /\bsticky\b/.test(value)) {
      return true;
    }
  }
  return false;
}

test("Foundation layout primitives keep fit variants, heights, and ActionBar auto-fit", async () => {
  const buttonSource = await readText("src/components/ui/button.tsx");
  const luxuryButtonSource = await readText("src/components/ui/luxury-button.tsx");
  const primitivesSource = await readText("src/components/ui/layout-primitives.tsx");

  for (const fit of ["nowrap:", "truncate:", "wrap:"]) {
    assert.ok(buttonSource.includes(fit), `button.tsx missing fit variant ${fit}`);
  }
  assert.ok(buttonSource.includes("data-fit="), "button.tsx missing data-fit attribute");

  assert.ok(
    luxuryButtonSource.includes("export type LuxuryButtonFit"),
    "luxury-button.tsx missing LuxuryButtonFit export",
  );
  for (const minHeight of ["min-h-9", "min-h-10", "min-h-11"]) {
    assert.ok(
      luxuryButtonSource.includes(minHeight),
      `luxury-button.tsx missing ${minHeight}`,
    );
  }

  const actionBarBlock =
    primitivesSource.split("export type ActionBarMobileLayout")[1] ?? "";
  for (const token of ['"auto-fit"', "items-stretch", "[&>*]:min-w-0"]) {
    assert.ok(actionBarBlock.includes(token), `ActionBar missing ${token}`);
  }
});

test("Layout compositions and DataTableShell uphold RSC and Editorial v4 invariants", async () => {
  const compositionsSource = await readText("src/components/ui/layout-compositions.tsx");
  const dataTableShellSource = await readText("src/components/ui/data-table-shell.tsx");

  assert.ok(
    !compositionsSource.includes('"use client"') &&
      !compositionsSource.includes("'use client'"),
    "layout-compositions.tsx must remain Server-Component-safe (no 'use client')",
  );

  for (const symbol of [
    "export function CtaPanel",
    "headingAs",
    "export function SplitPane",
    "export function SpecGrid",
    "export function RelatedLinksGrid",
  ]) {
    assert.ok(
      compositionsSource.includes(symbol),
      `layout-compositions.tsx missing ${symbol}`,
    );
  }

  for (const [name, source] of [
    ["layout-compositions.tsx", compositionsSource],
    ["data-table-shell.tsx", dataTableShellSource],
  ]) {
    for (const forbidden of ["text-white", "bg-white", "rounded-full"]) {
      assert.ok(
        !source.includes(forbidden),
        `${name} must not contain forbidden Editorial v4 token: ${forbidden}`,
      );
    }
    assert.ok(
      !hasContainerOnSticky(source),
      `${name} must not place @container on a sticky element`,
    );
  }
});

test("Public tables use DataTableShell except explicit sticky/print/legacy allowlist", async () => {
  const files = [
    ...(await listTsxFiles("src/features")),
    ...(await listTsxFiles("src/app/(public)")),
  ];

  const comparisonPath = "src/features/projects/components/compare/ComparisonTableGroups.tsx";
  const allowlist = new Set([
    comparisonPath,
    "src/features/investment/components/InvestmentReport.tsx",
  ]);

  const tableTagPattern = /<table\b|<Table(\s|>)/;

  for (const relPath of files) {
    if (relPath.endsWith("Pdf.tsx") || relPath.includes("/admin/")) {
      continue;
    }

    const source = await readText(relPath);
    if (!tableTagPattern.test(source)) {
      continue;
    }

    if (relPath === comparisonPath) {
      assert.ok(
        source.includes("overflow-x-clip"),
        `${comparisonPath} must keep overflow-x-clip for vertical sticky thead`,
      );
      assert.ok(
        !source.includes("DataTableShell"),
        `${comparisonPath} must not use DataTableShell`,
      );
      continue;
    }

    if (allowlist.has(relPath)) {
      continue;
    }

    assert.ok(
      source.includes("DataTableShell"),
      `Public table ${relPath} must wrap its table in DataTableShell`,
    );
  }
});

test("Share bars, CTA panels, and QuoteExportActions follow v5 contracts", async () => {
  const shareBarConsumers = [
    "src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx",
    "src/features/investment/components/ForwardCalculatorPanel.tsx",
    "src/features/investment/components/ReverseBudgetPanel.tsx",
  ];
  for (const relPath of shareBarConsumers) {
    const source = await readText(relPath);
    assert.ok(
      source.includes("ExportShareBar"),
      `${relPath} must use ExportShareBar`,
    );
    const headingMatch = source.match(/<ExportShareBar[\s\S]*?heading="([^"]+)"/);
    assert.ok(
      headingMatch && !/zalo/i.test(headingMatch[1]),
      `${relPath} must pass neutral heading= to ExportShareBar`,
    );
  }

  const ctaConsumers = [
    "src/features/projects/components/detail/ConsultationSidebar.tsx",
    "src/components/layout/FooterCtaBanner.tsx",
    "src/features/projects/components/ProjectComparisonMatrix.tsx",
    "src/features/insights/mdx/components/ContactCta.tsx",
  ];
  for (const relPath of ctaConsumers) {
    const source = await readText(relPath);
    assert.ok(source.includes("CtaPanel"), `${relPath} must use CtaPanel`);
  }

  const quoteExportSource = await readText(
    "src/features/quotes/components/QuoteExportActions.tsx",
  );
  assert.ok(
    quoteExportSource.includes("ExportShareBar"),
    "QuoteExportActions.tsx must use ExportShareBar",
  );
  assert.ok(
    !/zalo/i.test(quoteExportSource),
    "QuoteExportActions.tsx must not reference Zalo in share/export UI",
  );

  for (const prop of ["pdf", "image", "share"]) {
    const match = quoteExportSource.match(
      new RegExp(`${prop}=\\{\\{[\\s\\S]*?label:\\s*"([^"]*)"`),
    );
    assert.ok(match, `QuoteExportActions.tsx missing label string literal for ${prop}`);
    assert.ok(
      match[1].length <= 16,
      `QuoteExportActions.tsx ${prop}.label "${match[1]}" exceeds 16 chars (${match[1].length})`,
    );
  }
});

test("FloorPlanTowerHeader prevents spec overflow and FloorPlanViews uses SpecGrid", async () => {
  const towerHeaderSource = await readText(
    "src/features/projects/blocks/floor-plan/FloorPlanTowerHeader.tsx",
  );
  assert.ok(
    towerHeaderSource.includes("min-w-0"),
    "FloorPlanTowerHeader.tsx must apply min-w-0",
  );

  const specValueMatch = towerHeaderSource.match(
    /<p[^>]*className="([^"]*)"[^>]*>\s*\{spec\.value\}\s*<\/p>/,
  );
  assert.ok(specValueMatch, "FloorPlanTowerHeader.tsx missing <p>{spec.value}</p> block");
  assert.ok(
    !specValueMatch[1].includes("metric-value"),
    "FloorPlanTowerHeader.tsx must not attach metric-value to spec.value",
  );

  const floorPlanViewsSource = await readText(
    "src/features/projects/blocks/floor-plan/FloorPlanViews.tsx",
  );
  assert.ok(
    floorPlanViewsSource.includes("SpecGrid"),
    "FloorPlanViews.tsx must use SpecGrid",
  );
});

test("Public UI surfaces prevent free-text overflow and apply price-display SSOT on cards/popups", async () => {
  const mapCardsSource = await readText(
    "src/features/projects/components/map/MapPreviewCards.tsx",
  );
  for (const token of [
    "resolveProjectPriceDisplay",
    "formatSecondaryPriceLabel",
    "overflow-hidden",
    "line-clamp-2",
  ]) {
    assert.ok(
      mapCardsSource.includes(token),
      `MapPreviewCards.tsx must include ${token}`,
    );
  }
  assert.equal(
    /className="[^"]*metric-value[^"]*"[^>]*>\s*\{item\.project\.priceRange/.test(
      mapCardsSource,
    ),
    false,
    "MapPreviewCards.tsx must not render raw item.project.priceRange inside a .metric-value element",
  );

  const liveIndexSource = await readText(
    "src/features/home/components/HomeAudienceAndLiveIndex.tsx",
  );
  const legalSpanMatch = liveIndexSource.match(
    /<span[^>]*className="([^"]*)"[^>]*>\s*\{legalLabel\}\s*<\/span>/,
  );
  assert.ok(legalSpanMatch, "HomeAudienceAndLiveIndex.tsx missing <span>{legalLabel}</span>");
  assert.equal(
    legalSpanMatch[1].includes("metric-value"),
    false,
    "HomeAudienceAndLiveIndex.tsx must not attach metric-value to {legalLabel}",
  );
  assert.ok(
    legalSpanMatch[1].includes("truncate"),
    "HomeAudienceAndLiveIndex.tsx must truncate {legalLabel}",
  );

  const projectHeaderSource = await readText(
    "src/features/projects/components/detail/ProjectHeaderSection.tsx",
  );
  const kpiValueMatch = projectHeaderSource.match(
    /<span[^>]*className="([^"]*)"[^>]*>\s*\{kpi\.value\}\s*<\/span>/,
  );
  assert.ok(kpiValueMatch, "ProjectHeaderSection.tsx missing <span>{kpi.value}</span>");
  assert.equal(
    kpiValueMatch[1].includes("metric-value"),
    false,
    "ProjectHeaderSection.tsx must not attach metric-value to {kpi.value}",
  );
  assert.ok(
    kpiValueMatch[1].includes("tabular-nums") && kpiValueMatch[1].includes("break-words"),
    "ProjectHeaderSection.tsx {kpi.value} must use tabular-nums and break-words",
  );

  const projectHighlightSource = await readText(
    "src/features/insights/mdx/components/ProjectHighlight.tsx",
  );
  assert.ok(
    projectHighlightSource.includes("min-w-0"),
    "ProjectHighlight.tsx must apply min-w-0",
  );
  const highlightValMatch = projectHighlightSource.match(
    /<span[^>]*className="([^"]*)"[^>]*>\s*\{item\.value\}\s*<\/span>/,
  );
  assert.ok(highlightValMatch, "ProjectHighlight.tsx missing <span>{item.value}</span>");
  assert.equal(
    highlightValMatch[1].includes("metric-value"),
    false,
    "ProjectHighlight.tsx must not attach metric-value to {item.value}",
  );
  assert.ok(
    highlightValMatch[1].includes("tabular-nums") &&
      highlightValMatch[1].includes("break-words"),
    "ProjectHighlight.tsx {item.value} must use tabular-nums and break-words",
  );

  const floorPlanViewsSource = await readText(
    "src/features/projects/blocks/floor-plan/FloorPlanViews.tsx",
  );
  for (const field of ["currentPlan.areaNet", "currentPlan.areaGross"]) {
    const pattern = new RegExp(
      `<p[^>]*className="([^"]*)"[^>]*>\\s*\\{${field.replace(".", "\\.")}\\}\\s*<\\/p>`,
    );
    const match = floorPlanViewsSource.match(pattern);
    assert.ok(match, `FloorPlanViews.tsx missing <p>{${field}}</p>`);
    assert.equal(
      match[1].includes("metric-value"),
      false,
      `FloorPlanViews.tsx must not attach metric-value to {${field}}`,
    );
    assert.ok(
      match[1].includes("tabular-nums") && match[1].includes("break-words"),
      `FloorPlanViews.tsx {${field}} must use tabular-nums and break-words`,
    );
  }
});

async function listSourceFiles(dirRelPath) {
  const dirAbsPath = path.join(root, dirRelPath);
  const results = [];

  async function walk(currentAbs) {
    const entries = await readdir(currentAbs, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(currentAbs, entry.name);
      if (entry.isDirectory()) {
        await walk(fullPath);
      } else if (
        entry.isFile() &&
        (entry.name.endsWith(".ts") || entry.name.endsWith(".tsx"))
      ) {
        results.push(path.relative(root, fullPath).split(path.sep).join("/"));
      }
    }
  }

  await walk(dirAbsPath);
  return results.sort();
}

test("Shared Mapbox Engine enforces 3 architectural invariants, theme-following default, and semantic zoom contracts", async () => {
  // 1) Tier 1 files must not import from @/features/ or @/app/
  const tier1Files = [
    "src/lib/mapbox/types.ts",
    "src/lib/mapbox/styles.ts",
    "src/lib/mapbox/camera.ts",
    "src/lib/mapbox/layer-engine.ts",
    "src/lib/mapbox/use-mapbox-engine.ts",
    "src/components/map/MapboxCanvas.tsx",
  ];
  for (const relPath of tier1Files) {
    const source = await readText(relPath);
    assert.equal(
      source.includes("@/features/") || source.includes("@/app/"),
      false,
      `${relPath} must not import from @/features/ or @/app/`,
    );
  }

  // 2) Single WebGL writer & 3) Single style.load lifecycle across src/
  const allSrcFiles = await listSourceFiles("src");
  for (const relPath of allSrcFiles) {
    const source = await readText(relPath);
    if (relPath !== "src/lib/mapbox/layer-engine.ts") {
      assert.equal(
        /\.addSource\(|\.addLayer\(/.test(source),
        false,
        `${relPath} must delegate source/layer writes to src/lib/mapbox/layer-engine.ts`,
      );
    }
    if (relPath !== "src/lib/mapbox/use-mapbox-engine.ts") {
      assert.equal(
        source.includes("style.load"),
        false,
        `${relPath} must use onStyleReady instead of subscribing to style.load directly`,
      );
    }
  }

  // 4) All 4 map consumers follow dynamic theme mode (no hardcoded satellite default)
  const consumers = [
    "src/app/(admin)/admin/pois/_components/PoiOverviewMap.tsx",
    "src/app/(admin)/admin/pois/_components/PoiCoordinatePickerMap.tsx",
    "src/features/projects/blocks/location/useLocationMapbox.ts",
    "src/features/projects/components/ProjectMapLocator.tsx",
  ];
  for (const relPath of consumers) {
    const source = await readText(relPath);
    assert.ok(
      source.includes("DEFAULT_MAP_STYLE_MODE"),
      `${relPath} must use DEFAULT_MAP_STYLE_MODE`,
    );
    assert.ok(
      source.includes("useMapSurfaceTheme"),
      `${relPath} must use useMapSurfaceTheme`,
    );
    assert.equal(
      /useState(?:<[^>]+>)?\(\s*["']satellite["']\s*\)/.test(source),
      false,
      `${relPath} must not hardcode "satellite" as default map style state`,
    );
  }

  // 5) Public Location uses shared WebGL POI layers, dashed line engine, bounds fitter, and layer interactions
  const locationHookSource = await readText(
    "src/features/projects/blocks/location/useLocationMapbox.ts",
  );
  for (const token of [
    "syncLocationPoiLayers",
    "syncDashedLineLayer",
    "bindLayerInteractions",
    "fitCoordinatesBounds",
  ]) {
    assert.ok(
      locationHookSource.includes(token),
      `useLocationMapbox.ts must use ${token}`,
    );
  }

  // 6) Projects locator hybrid semantic zoom layer contract
  const mapMarkersSource = await readText(
    "src/features/projects/components/map/map-markers.ts",
  );
  for (const token of [
    "PROJECT_NAME_MIN_ZOOM = 13.2",
    "text-allow-overlap",
    "symbol-sort-key",
  ]) {
    assert.ok(
      mapMarkersSource.includes(token),
      `map-markers.ts must include ${token}`,
    );
  }
});

test("ProjectDetailTabs scrolls tab rail horizontally without triggering vertical window scroll on mount", async () => {
  const source = await readText(
    "src/features/projects/blocks/ProjectDetailTabs.tsx",
  );
  assert.equal(
    /activeTabEl\??\.scrollIntoView/.test(source),
    false,
    "ProjectDetailTabs.tsx must not call activeTabEl.scrollIntoView (which scrolls window vertically on mount)",
  );
  assert.ok(
    source.includes("scrollContainer.scrollTo({") &&
      source.includes("left: clampedLeft"),
    "ProjectDetailTabs.tsx must scroll the horizontal tab container with scrollContainer.scrollTo({ left: clampedLeft })",
  );
});

test("FeaturedUnitsSection renders all featured units in a horizontal snap-scroll rail without 3-unit cap", async () => {
  const featuredSectionSource = await readText(
    "src/features/projects/components/detail/FeaturedUnitsSection.tsx",
  );
  assert.equal(
    featuredSectionSource.includes(".slice(0, 3)"),
    false,
    "FeaturedUnitsSection.tsx must not slice featured units to 3",
  );
  for (const token of ["overflow-x-auto", "snap-x", "scrollBy"]) {
    assert.ok(
      featuredSectionSource.includes(token),
      `FeaturedUnitsSection.tsx must include ${token}`,
    );
  }
  for (const forbidden of ["rounded-full", "text-white", "bg-white"]) {
    assert.equal(
      featuredSectionSource.includes(forbidden),
      false,
      `FeaturedUnitsSection.tsx must not contain forbidden Editorial v4 token: ${forbidden}`,
    );
  }

  const floorPlanHelperSource = await readText(
    "src/features/projects/floor-plan.ts",
  );
  const featuredFnBody =
    floorPlanHelperSource.split("export function collectFeaturedFloorPlanUnits")[1] ?? "";
  assert.equal(
    featuredFnBody.includes(".slice(0, 3)"),
    false,
    "collectFeaturedFloorPlanUnits must not cap results with .slice(0, 3)",
  );

  const unitPlanCardSource = await readText(
    "src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/floor-plan/UnitPlanCard.tsx",
  );
  assert.equal(
    unitPlanCardSource.includes("tối đa 3 căn"),
    false,
    "UnitPlanCard.tsx label must no longer claim a 3-unit cap",
  );
});

test("SafeImageZoomModal and public media viewers render uncropped full-screen zoom and unique overview heading ID", async () => {
  const [
    zoomModalSrc,
    facilitiesBlockSrc,
    heroGallerySrc,
    floorPlanViewsSrc,
    timelineBlockSrc,
    overviewBlockSrc,
  ] = await Promise.all([
    readText("src/components/ui/SafeImageZoomModal.tsx"),
    readText("src/features/projects/blocks/FacilitiesBlock.tsx"),
    readText("src/features/projects/components/ProjectHeroGallery.tsx"),
    readText("src/features/projects/blocks/floor-plan/FloorPlanViews.tsx"),
    readText("src/features/projects/blocks/TimelineBlock.tsx"),
    readText("src/features/projects/blocks/ProjectOverviewBlock.tsx"),
  ]);

  for (const token of [
    "createPortal",
    "document.body.style.overflow",
    "wrapperClass",
    "contentClass",
    "max-h-[82dvh]",
    "max-w-[92vw]",
    "object-contain",
    'preset="original"',
  ]) {
    assert.ok(
      zoomModalSrc.includes(token),
      `SafeImageZoomModal.tsx must include ${token}`,
    );
  }
  assert.equal(
    zoomModalSrc.includes("blur-xl"),
    false,
    "SafeImageZoomModal.tsx must not render blur-xl backdrop behind HD image",
  );

  const facilitiesDialogBlock =
    facilitiesBlockSrc
      .split("<Dialog\n")[1]
      ?.split("</Dialog>")[0] ?? "";
  assert.ok(
    facilitiesDialogBlock.includes("object-contain") &&
      facilitiesDialogBlock.includes('preset="original"') &&
      !facilitiesDialogBlock.includes("object-cover") &&
      facilitiesBlockSrc.includes("open={isModalOpen && !isZoomOpen}"),
    "FacilitiesBlock.tsx modal must render uncropped object-contain original images and yield Dialog while zoom is open",
  );
  assert.ok(
    heroGallerySrc.includes("zoomIndex !== null"),
    "ProjectHeroGallery.tsx must ignore outer carousel arrow keys while zoom modal is open",
  );
  assert.equal(
    floorPlanViewsSrc.includes('window.addEventListener("keydown"') ||
      floorPlanViewsSrc.includes("window.addEventListener('keydown'"),
    false,
    "FloorPlanViews.tsx must remove duplicate window keydown listener handled by SafeImageZoomModal",
  );
  assert.equal(
    timelineBlockSrc.includes('window.addEventListener("keydown"') ||
      timelineBlockSrc.includes("window.addEventListener('keydown'"),
    false,
    "TimelineBlock.tsx must remove duplicate window keydown listener handled by SafeImageZoomModal",
  );
  for (const [name, src] of [
    ["FacilitiesBlock.tsx", facilitiesBlockSrc],
    ["ProjectHeroGallery.tsx", heroGallerySrc],
    ["FloorPlanViews.tsx", floorPlanViewsSrc],
    ["TimelineBlock.tsx", timelineBlockSrc],
  ]) {
    assert.ok(
      src.includes("SafeImageZoomModal"),
      `${name} must integrate SafeImageZoomModal for full-screen zoom`,
    );
  }

  assert.ok(
    overviewBlockSrc.includes("useId()") &&
      !overviewBlockSrc.includes('id="project-overview-heading"'),
    "ProjectOverviewBlock.tsx must use useId() instead of hardcoded heading id",
  );
});

test("ProjectDetailView omits redundant ProjectHighlightsSection and keeps core appraisal sections", async () => {
  const detailViewSrc = await readText(
    "src/features/projects/components/ProjectDetailView.tsx",
  );
  assert.equal(
    detailViewSrc.includes("ProjectHighlightsSection"),
    false,
    "ProjectDetailView.tsx must not render redundant ProjectHighlightsSection",
  );
  assert.equal(
    detailViewSrc.includes("#project-highlights"),
    false,
    "ProjectDetailView.tsx quick-nav must not link to removed #project-highlights",
  );
  for (const required of [
    "#legal-dossier-heading",
    "#advisor-assessment",
    "#featured-units",
    "#project-detail-tabs",
    "LegalDossierSection",
    "AdvisorAssessmentSection",
  ]) {
    assert.ok(
      detailViewSrc.includes(required),
      `ProjectDetailView.tsx must retain ${required}`,
    );
  }
});

test("field inspection summary, clean timeline photos, tab anchor scroll, and media provenance labels", async () => {
  const [
    detailViewSrc,
    fieldSummarySrc,
    timelineBlockSrc,
    detailTabsSrc,
    headerSectionSrc,
    heroGallerySrc,
    galleryBlockSrc,
  ] = await Promise.all([
    readText("src/features/projects/components/ProjectDetailView.tsx"),
    readText(
      "src/features/projects/components/detail/FieldInspectionSummarySection.tsx",
    ),
    readText("src/features/projects/blocks/TimelineBlock.tsx"),
    readText("src/features/projects/blocks/ProjectDetailTabs.tsx"),
    readText("src/features/projects/components/detail/ProjectHeaderSection.tsx"),
    readText("src/features/projects/components/ProjectHeroGallery.tsx"),
    readText("src/features/projects/blocks/GalleryBlock.tsx"),
  ]);

  const fieldComponentPos = detailViewSrc.indexOf("<FieldInspectionSummarySection");
  const legalComponentPos = detailViewSrc.indexOf("<LegalDossierSection");
  assert.ok(
    fieldComponentPos > 0 && legalComponentPos > fieldComponentPos,
    "ProjectDetailView.tsx must render FieldInspectionSummarySection before LegalDossierSection",
  );
  const fieldNavPos = detailViewSrc.indexOf("#field-inspection-summary");
  const legalNavPos = detailViewSrc.indexOf("#legal-dossier-heading");
  assert.ok(
    fieldNavPos > 0 && legalNavPos > fieldNavPos,
    "ProjectDetailView.tsx must place #field-inspection-summary before #legal-dossier-heading in quickNavItems",
  );

  assert.ok(fieldSummarySrc.includes('id="field-inspection-summary"'));
  assert.ok(fieldSummarySrc.includes("<ResponsiveImage"));
  assert.equal(/<img(?:\s|\/?>)/.test(fieldSummarySrc), false);
  assert.equal(fieldSummarySrc.includes("next/image"), false);
  assert.ok(
    fieldSummarySrc.includes("remainingCount") &&
      fieldSummarySrc.includes("displayedImages.length"),
    "FieldInspectionSummarySection.tsx must compute remainingCount from displayedImages.length",
  );

  assert.equal(
    timelineBlockSrc.includes("grayscale"),
    false,
    "TimelineBlock.tsx must not grayscale completed field photos",
  );
  assert.equal(
    timelineBlockSrc.includes("opacity-80"),
    false,
    "TimelineBlock.tsx must not dim completed field photos",
  );
  assert.equal(
    timelineBlockSrc.includes("<ZoomIn"),
    false,
    "TimelineBlock.tsx must not render corner ZoomIn overlay on photos",
  );
  for (const token of [
    'id="timeline-progress-section"',
    "timeline-step-",
    "scroll-mt-36",
  ]) {
    assert.ok(
      timelineBlockSrc.includes(token),
      `TimelineBlock.tsx must include ${token}`,
    );
  }

  for (const token of [
    "targetId",
    "requestAnimationFrame",
    "scrollRequestNonce",
    "hasSyncedInitialTabRef",
    "prefers-reduced-motion",
  ]) {
    assert.ok(
      detailTabsSrc.includes(token),
      `ProjectDetailTabs.tsx must include ${token}`,
    );
  }

  assert.ok(
    headerSectionSrc.includes("collectLatestFieldPhotos") &&
      headerSectionSrc.includes("resolveGallerySourceType") &&
      headerSectionSrc.includes("primarySourceType"),
    "ProjectHeaderSection.tsx must inherit sourceType for Slide 1 and inject latest field photos",
  );

  for (const [name, src] of [
    ["ProjectHeroGallery.tsx", heroGallerySrc],
    ["GalleryBlock.tsx", galleryBlockSrc],
  ]) {
    assert.ok(
      src.includes("Ảnh thực địa") && src.includes("Phối cảnh 3D"),
      `${name} must distinguish Ảnh thực địa and Phối cảnh 3D labels`,
    );
  }
});

test("project SEO P0 template contracts: legal summary, entity H2s, and hub-spoke related section", async () => {
  const [legalSrc, advisorSrc, relatedSrc, detailViewSrc] = await Promise.all([
    readText("src/features/projects/components/detail/LegalDossierSection.tsx"),
    readText(
      "src/features/projects/components/detail/AdvisorAssessmentSection.tsx",
    ),
    readText(
      "src/features/projects/components/detail/ProjectRelatedResourcesSection.tsx",
    ),
    readText("src/features/projects/components/ProjectDetailView.tsx"),
  ]);

  assert.ok(
    legalSrc.includes("projectName") &&
      legalSrc.includes("data-legal-verified-summary") &&
      legalSrc.includes("shortLabel"),
    "LegalDossierSection.tsx must accept projectName and expose visible verified milestone summary with shortLabel",
  );
  const docNumBlockMatch = legalSrc.match(
    /className="([^"]*)"[^>]*>\s*\{milestone\.documentNumber\}/,
  );
  assert.ok(
    docNumBlockMatch && !docNumBlockMatch[1].includes("metric-value"),
    "LegalDossierSection.tsx must not put .metric-value on free-form milestone.documentNumber",
  );

  assert.ok(
    advisorSrc.includes("project.name") && advisorSrc.includes("break-words"),
    "AdvisorAssessmentSection.tsx must include project.name and break-words in its H2",
  );

  for (const required of [
    "resolveProjectPriceDisplay",
    "buildCompareProjectsHref",
    "@/features/projects/related",
  ]) {
    assert.ok(
      relatedSrc.includes(required),
      `ProjectRelatedResourcesSection.tsx must reuse ${required}`,
    );
  }
  for (const forbidden of [
    "rounded-full",
    "text-white",
    "bg-white",
    "@/server/",
    "metric-value",
  ]) {
    assert.equal(
      relatedSrc.includes(forbidden),
      false,
      `ProjectRelatedResourcesSection.tsx must not contain ${forbidden}`,
    );
  }

  assert.ok(
    detailViewSrc.includes("projectName={project.name}") &&
      detailViewSrc.includes("<ProjectRelatedResourcesSection"),
    "ProjectDetailView.tsx must pass projectName to LegalDossierSection and render ProjectRelatedResourcesSection",
  );
});

test("project SEO P1 FAQ contracts: pure Server Component, Editorial v4 tokens, and quickNav order", async () => {
  const [faqSrc, detailViewSrc] = await Promise.all([
    readText("src/features/projects/components/detail/ProjectFaqSection.tsx"),
    readText("src/features/projects/components/ProjectDetailView.tsx"),
  ]);

  assert.equal(
    faqSrc.includes('"use client"'),
    false,
    "ProjectFaqSection.tsx must remain a pure Server Component",
  );
  for (const required of [
    'id="project-faq"',
    'id="project-faq-heading"',
    'data-project-faq="true"',
    "<details",
    "list-none",
    "text-tlc-body",
    "break-words",
    "normalizeProjectFaq",
  ]) {
    assert.ok(
      faqSrc.includes(required),
      `ProjectFaqSection.tsx must include ${required}`,
    );
  }
  for (const forbidden of [
    "rounded-full",
    "bg-white",
    "text-white",
    "metric-value",
  ]) {
    assert.equal(
      faqSrc.includes(forbidden),
      false,
      `ProjectFaqSection.tsx must not contain ${forbidden}`,
    );
  }

  const tabsNavPos = detailViewSrc.indexOf('href: "#project-detail-tabs"');
  const faqNavPos = detailViewSrc.indexOf('href: "#project-faq"');
  assert.ok(
    tabsNavPos > 0 && faqNavPos > tabsNavPos,
    "ProjectDetailView.tsx must place #project-faq after #project-detail-tabs in quickNavItems",
  );

  const tabsBlockPos = detailViewSrc.indexOf("<ProjectDetailTabs");
  const faqBlockPos = detailViewSrc.indexOf("<ProjectFaqSection");
  const relatedBlockPos = detailViewSrc.indexOf("<ProjectRelatedResourcesSection");
  assert.ok(
    tabsBlockPos > 0 && faqBlockPos > tabsBlockPos && relatedBlockPos > faqBlockPos,
    "ProjectDetailView.tsx must render ProjectFaqSection between ProjectDetailTabs and ProjectRelatedResourcesSection",
  );
});

test("project SEO P2 area hub contracts: Editorial v4, thin-content gate, React.cache, and contextual area link", async () => {
  const [areaViewSrc, areaPageSrc, relatedSrc] = await Promise.all([
    readText("src/features/projects/components/AreaLandingView.tsx"),
    readText("src/app/(public)/areas/[areaSlug]/page.tsx"),
    readText(
      "src/features/projects/components/detail/ProjectRelatedResourcesSection.tsx",
    ),
  ]);

  assert.equal(
    areaViewSrc.includes('"use client"'),
    false,
    "AreaLandingView.tsx must remain a pure Server Component",
  );
  for (const required of [
    "<SectionHeading",
    "<ProjectCard",
    "<ActionBar",
    'mobileLayout="stack"',
    "<RelatedLinksGrid",
    "getAreaPath",
    "buildCompareProjectsHref",
  ]) {
    assert.ok(
      areaViewSrc.includes(required),
      `AreaLandingView.tsx must include ${required}`,
    );
  }
  for (const forbidden of ["rounded-full", "bg-white", "text-white", "@/server/"]) {
    assert.equal(
      areaViewSrc.includes(forbidden),
      false,
      `AreaLandingView.tsx must not contain ${forbidden}`,
    );
  }

  for (const required of [
    "cache(",
    "permanentRedirect",
    "isAreaIndexable",
    "createCollectionPageSchema",
    "createBreadcrumbSchema",
    "noIndex: !isIndexable",
  ]) {
    assert.ok(
      areaPageSrc.includes(required),
      `areas/[areaSlug]/page.tsx must include ${required}`,
    );
  }

  for (const required of ["currentAreaKey", "getAreaPath"]) {
    assert.ok(
      relatedSrc.includes(required),
      `ProjectRelatedResourcesSection.tsx must include ${required}`,
    );
  }
  for (const forbidden of [
    "rounded-full",
    "text-white",
    "bg-white",
    "@/server/",
    "metric-value",
  ]) {
    assert.equal(
      relatedSrc.includes(forbidden),
      false,
      `ProjectRelatedResourcesSection.tsx must not contain ${forbidden}`,
    );
  }
});
