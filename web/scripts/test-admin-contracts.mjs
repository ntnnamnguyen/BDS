import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import path from "node:path";
import test from "node:test";

const root = process.cwd();

test("RBAC matrix covers simplified 2-role model without dangerous EDITOR defaults", async () => {
  const rbacSource = await readFile(
    path.join(root, "src/lib/rbac.ts"),
    "utf8",
  );
  for (const role of ["ADMIN", "EDITOR"]) {
    assert.ok(rbacSource.includes(role), `Missing role ${role}`);
  }
  const editorBlock = rbacSource.split("EDITOR:")[1]?.split("}")[0] ?? "";
  assert.ok(!editorBlock.includes(":publish"), "EDITOR must not have publish permission");
  assert.ok(!editorBlock.includes("users:manage"), "EDITOR must not manage users");
  assert.ok(!editorBlock.includes("audit:read"), "EDITOR must not read audit logs");
  assert.ok(!editorBlock.includes("leads:anonymize"), "EDITOR must not anonymize leads");
  assert.ok(!editorBlock.includes("pois:import"), "EDITOR must not bulk-import POIs");
});

test("block-defaults excludes unrendered HERO and RICH_TEXT types from CREATABLE_BLOCK_TYPES", async () => {
  const defaultsSource = await readFile(
    path.join(
      root,
      "src/app/(admin)/admin/projects/[id]/edit/_components/block-defaults.ts",
    ),
    "utf8",
  );
  const creatableSection =
    defaultsSource.split("export const CREATABLE_BLOCK_TYPES")[1]?.split("export function getBlockTitle")[0] ?? "";

  assert.ok(!creatableSection.includes('"HERO"'), "HERO must not be creatable");
  assert.ok(!creatableSection.includes('"RICH_TEXT"'), "RICH_TEXT must not be creatable");
});

test("Media upload UI disables SVG uploads", async () => {
  const librarySource = await readFile(
    path.join(
      root,
      "src/app/(admin)/admin/media/_components/MediaLibraryClient.tsx",
    ),
    "utf8",
  );
  const pickerSource = await readFile(
    path.join(root, "src/features/media/components/MediaPickerInput.tsx"),
    "utf8",
  );

  assert.ok(!librarySource.includes("image/svg+xml"), "MediaLibraryClient must not accept SVG");
  assert.ok(!pickerSource.includes("image/svg+xml"), "MediaPickerInput must not accept SVG");
});

test("Admin layout and navigation contain no dead /admin/settings route and implement real logout", async () => {
  const shellSource = await readFile(
    path.join(root, "src/components/admin/AdminShell.tsx"),
    "utf8",
  );
  assert.ok(!shellSource.includes("/admin/settings"), "Dead /admin/settings route must be removed");
  assert.ok(shellSource.includes("logoutAction"), "Real logoutAction must be wired");
  assert.ok(shellSource.includes("/admin/audit"), "Audit route must be linked");
  assert.ok(shellSource.includes("/admin/users"), "Users route must be linked");
});

test("Track B: atomic editor exposes featured, sortOrder, and features fields", async () => {
  const qualityEditor = await readFile(
    path.join(
      root,
      "src/app/(admin)/admin/projects/[id]/edit/_components/ProjectQualityEditor.tsx",
    ),
    "utf8",
  );
  const projectSchemas = await readFile(
    path.join(root, "src/features/projects/schemas.ts"),
    "utf8",
  );
  assert.ok(qualityEditor.includes("featured"), "featured control missing");
  assert.ok(qualityEditor.includes("sortOrder"), "sortOrder control missing");
  assert.ok(qualityEditor.includes("features"), "features control missing");
  assert.ok(projectSchemas.includes("featured: z.boolean()"), "featured schema missing");
  assert.ok(projectSchemas.includes("sortOrder: z.number()"), "sortOrder schema missing");
  assert.ok(projectSchemas.includes("features: z.array("), "features schema missing");
});

test("Track B: public /projects uses server search/filter/pagination and /analysis bridges interestData", async () => {
  const projectsPage = await readFile(
    path.join(root, "src/app/(public)/projects/page.tsx"),
    "utf8",
  );
  const explorer = await readFile(
    path.join(root, "src/features/projects/components/ProjectsExplorer.tsx"),
    "utf8",
  );
  const analysisClient = await readFile(
    path.join(root, "src/features/investment/components/AnalysisClient.tsx"),
    "utf8",
  );
  const leadActions = await readFile(
    path.join(root, "src/features/leads/actions.ts"),
    "utf8",
  );
  const leadDetail = await readFile(
    path.join(root, "src/app/(admin)/admin/leads/[id]/page.tsx"),
    "utf8",
  );

  assert.ok(projectsPage.includes("searchParams"), "/projects must accept searchParams");
  assert.ok(explorer.includes('action="/projects"'), "ProjectsExplorer must submit server search");
  assert.ok(explorer.includes("Phân trang danh mục dự án"), "ProjectsExplorer must include pagination");
  assert.ok(analysisClient.includes("interestData"), "AnalysisClient must pass interestData");
  assert.ok(leadActions.includes("leadInterestDataSchema"), "submitContact must validate interestData");
  assert.ok(leadDetail.includes("Kịch bản tài chính đính kèm"), "Admin lead detail must render interestData");
});

test("Cloudflare Workers migration: no NestJS BFF or runtime MDX eval remains", async () => {
  const cfConfig = await readFile(path.join(root, "cloudflare.config.ts"), "utf8");
  assert.ok(cfConfig.includes("bindings.d1"), "Missing D1 binding in cloudflare.config.ts");
  assert.ok(cfConfig.includes("bindings.r2"), "Missing R2 binding in cloudflare.config.ts");
  assert.ok(cfConfig.includes("observability"), "Missing observability config in cloudflare.config.ts");

  const insightsSlugPage = await readFile(
    path.join(root, "src/app/(public)/expert-insights/[slug]/page.tsx"),
    "utf8",
  );
  assert.ok(
    !insightsSlugPage.includes("next-mdx-remote"),
    "next-mdx-remote must not be imported in Workers runtime",
  );
  assert.ok(
    insightsSlugPage.includes("ArticleContentRenderer"),
    "Insights detail page must use ArticleContentRenderer",
  );

  const envServer = await readFile(path.join(root, "src/lib/env.server.ts"), "utf8");
  assert.ok(!envServer.includes("API_BASE_URL"), "Old API_BASE_URL BFF config must be removed");
  assert.ok(!envServer.includes("BACKEND_ADMIN_API_KEY"), "Old BACKEND_ADMIN_API_KEY must be removed");

  const nextConfig = await readFile(path.join(root, "next.config.ts"), "utf8");
  assert.ok(!nextConfig.includes("next-mdx-remote"), "next.config.ts must not transpile next-mdx-remote");
});

test("P0 Phase 01 & 02 contracts: FINANCIAL_LAB creatable, legalDossier/notSuitableFor editable, lead scenario formatted", async () => {
  const defaultsSource = await readFile(
    path.join(
      root,
      "src/app/(admin)/admin/projects/[id]/edit/_components/block-defaults.ts",
    ),
    "utf8",
  );
  const creatableSection =
    defaultsSource.split("export const CREATABLE_BLOCK_TYPES")[1]?.split("export function getBlockTitle")[0] ?? "";
  const unrenderedSection =
    defaultsSource.split("export const UNRENDERED_LEGACY_BLOCK_TYPES")[1]?.split("export const CREATABLE_BLOCK_TYPES")[0] ?? "";

  assert.ok(creatableSection.includes('"FINANCIAL_LAB"'), "FINANCIAL_LAB must be creatable");
  assert.ok(!unrenderedSection.includes('"FINANCIAL_LAB"'), "FINANCIAL_LAB must not be in UNRENDERED_LEGACY_BLOCK_TYPES");

  const qualityEditor = await readFile(
    path.join(
      root,
      "src/app/(admin)/admin/projects/[id]/edit/_components/ProjectQualityEditor.tsx",
    ),
    "utf8",
  );
  assert.ok(qualityEditor.includes("legalDossier"), "ProjectQualityEditor must edit legalDossier");
  assert.ok(qualityEditor.includes("notSuitableFor"), "ProjectQualityEditor must edit notSuitableFor");

  const leadDetail = await readFile(
    path.join(root, "src/app/(admin)/admin/leads/[id]/page.tsx"),
    "utf8",
  );
  assert.ok(
    leadDetail.includes("project_unit_financial_scenario"),
    "Admin lead detail must format project_unit_financial_scenario",
  );
  assert.ok(
    leadDetail.includes("project_comparison_scenario"),
    "Admin lead detail must format project_comparison_scenario",
  );
});

test("P1 Phase 03 contracts: /projects/compare is noindex and ProjectsExplorer enables compare tray", async () => {
  const comparePage = await readFile(
    path.join(root, "src/app/(public)/projects/compare/page.tsx"),
    "utf8",
  );
  assert.ok(comparePage.includes("index: false"), "/projects/compare must set index: false");
  assert.ok(comparePage.includes("follow: true"), "/projects/compare must set follow: true");

  const explorer = await readFile(
    path.join(root, "src/features/projects/components/ProjectsExplorer.tsx"),
    "utf8",
  );
  assert.ok(explorer.includes("enableCompare"), "ProjectsExplorer must enable compare on cards");
});

test("P1 Phase 04 contracts: subscribeProjectWatchlist verifies Turnstile and admin surfaces intent & demand", async () => {
  const leadActions = await readFile(
    path.join(root, "src/features/leads/actions.ts"),
    "utf8",
  );
  assert.ok(
    leadActions.includes("subscribeProjectWatchlist"),
    "Missing subscribeProjectWatchlist Server Action",
  );
  const watchlistBlock = leadActions.split("export async function subscribeProjectWatchlist")[1] ?? "";
  assert.ok(
    watchlistBlock.includes("verifyTurnstileToken"),
    "subscribeProjectWatchlist must verify Turnstile token",
  );
  assert.ok(
    watchlistBlock.includes('expectedAction: "watchlist"'),
    "subscribeProjectWatchlist must validate watchlist action",
  );

  const watchlistWidget = await readFile(
    path.join(root, "src/features/leads/components/ProjectWatchlistWidget.tsx"),
    "utf8",
  );
  assert.ok(
    watchlistWidget.includes('action="watchlist"'),
    "ProjectWatchlistWidget must mount TurnstileWidget with action=watchlist",
  );
  assert.ok(
    watchlistWidget.includes("/privacy"),
    "ProjectWatchlistWidget must link to /privacy",
  );

  const adminLeads = await readFile(
    path.join(root, "src/app/(admin)/admin/leads/page.tsx"),
    "utf8",
  );
  assert.ok(adminLeads.includes("LEAD_INTENTS"), "Admin leads page must filter by LEAD_INTENTS");

  const adminDashboard = await readFile(
    path.join(root, "src/app/(admin)/admin/page.tsx"),
    "utf8",
  );
  assert.ok(
    adminDashboard.includes("watchlistDemand"),
    "Admin dashboard must display watchlistDemand",
  );
});

test("QA regressions: LuxuryButton outline contrast, empty-D1 mock fallback, and MediaPickerInput preview guard", async () => {
  const luxuryButton = await readFile(
    path.join(root, "src/components/ui/luxury-button.tsx"),
    "utf8",
  );
  assert.ok(
    luxuryButton.includes("bg-transparent") && luxuryButton.includes("variant={"),
    "LuxuryButton must pass variant and keep outline background transparent",
  );

  const projectsApi = await readFile(
    path.join(root, "src/features/projects/api.server.ts"),
    "utf8",
  );
  assert.ok(
    projectsApi.includes("shouldServeMockProjects"),
    "projects api.server must fall back to mocks when D1 has 0 persisted projects",
  );

  const mediaPicker = await readFile(
    path.join(root, "src/features/media/components/MediaPickerInput.tsx"),
    "utf8",
  );
  assert.ok(
    mediaPicker.includes("isPreviewableImageUrl"),
    "MediaPickerInput must guard <img> preview rendering for non-image document URLs",
  );
});

test("PROJECT_OVERVIEW tab & editor contracts: creatable, registered in ProjectDetailTabs and BlockRenderer", async () => {
  const defaultsSource = await readFile(
    path.join(
      root,
      "src/app/(admin)/admin/projects/[id]/edit/_components/block-defaults.ts",
    ),
    "utf8",
  );
  const creatableSection =
    defaultsSource.split("export const CREATABLE_BLOCK_TYPES")[1]?.split("export function getBlockTitle")[0] ?? "";
  assert.ok(
    creatableSection.includes('"PROJECT_OVERVIEW"'),
    "PROJECT_OVERVIEW must be creatable",
  );

  const tabsSource = await readFile(
    path.join(root, "src/features/projects/blocks/ProjectDetailTabs.tsx"),
    "utf8",
  );
  assert.ok(
    tabsSource.includes("slug: 'overview'") && tabsSource.includes("'PROJECT_OVERVIEW'"),
    "ProjectDetailTabs must register overview tab for PROJECT_OVERVIEW",
  );

  const rendererSource = await readFile(
    path.join(root, "src/features/projects/blocks/BlockRenderer.tsx"),
    "utf8",
  );
  assert.ok(
    rendererSource.includes("case 'PROJECT_OVERVIEW'") &&
      rendererSource.includes("ProjectOverviewBlock"),
    "BlockRenderer must render ProjectOverviewBlock for PROJECT_OVERVIEW",
  );
});

test("Penpot v3 Dual-Theme, Tay Ho 4-axis filters & contact-channel preference contracts", async () => {
  const brandTokensCss = await readFile(
    path.join(root, "src/app/brand-tokens.css"),
    "utf8",
  );
  const globalsCss = await readFile(path.join(root, "src/app/globals.css"), "utf8");
  const rootLayout = await readFile(path.join(root, "src/app/layout.tsx"), "utf8");
  assert.ok(
    brandTokensCss.includes("#101211") &&
      brandTokensCss.includes("#183930") &&
      brandTokensCss.includes("#63A68D") &&
      brandTokensCss.includes("#D4AE76"),
    "brand-tokens.css must define Hồ Sơ Chung Cư Gallery Pine & Bronze palette (#101211 / #183930 / #63A68D / #D4AE76)",
  );
  assert.ok(
    globalsCss.includes('@import "./brand-tokens.css"') &&
      globalsCss.includes(".dark,") &&
      globalsCss.includes("var(--bg-canvas)") &&
      globalsCss.includes("var(--brand-primary)"),
    "globals.css must import brand-tokens.css and map semantic tokens to brand variables",
  );
  assert.ok(
    rootLayout.includes("Newsreader") &&
      rootLayout.includes("Hanken_Grotesk") &&
      rootLayout.includes("IBM_Plex_Mono") &&
      rootLayout.includes("--font-heading") &&
      rootLayout.includes("--font-hanken-grotesk") &&
      rootLayout.includes("--font-ibm-plex-mono"),
    "layout.tsx must load Newsreader, Hanken Grotesk, and IBM Plex Mono with matching CSS variables",
  );
  assert.ok(
    brandTokensCss.includes("'Newsreader'") &&
      brandTokensCss.includes("'Hanken Grotesk'") &&
      brandTokensCss.includes("'IBM Plex Mono'"),
    "brand-tokens.css must map --font-display, --font-body, and --font-mono to Newsreader, Hanken Grotesk, and IBM Plex Mono",
  );

  const publicLayout = await readFile(
    path.join(root, "src/app/(public)/layout.tsx"),
    "utf8",
  );
  assert.ok(
    publicLayout.includes("ThemeProvider"),
    "Public layout must wrap UI with next-themes ThemeProvider",
  );

  const headerSource = await readFile(
    path.join(root, "src/components/layout/header.tsx"),
    "utf8",
  );
  const toggleSource = await readFile(
    path.join(root, "src/components/layout/ThemeToggle.tsx"),
    "utf8",
  );
  assert.ok(headerSource.includes("ThemeToggle"), "Header must mount ThemeToggle");
  assert.ok(toggleSource.includes("useTheme"), "ThemeToggle must use next-themes");

  const luxuryButton = await readFile(
    path.join(root, "src/components/ui/luxury-button.tsx"),
    "utf8",
  );
  assert.ok(
    luxuryButton.includes("text-tlc-pine-on"),
    "LuxuryButton must pair Pine fill with text-tlc-pine-on contrast token",
  );

  const explorerSource = await readFile(
    path.join(root, "src/features/projects/components/ProjectsExplorer.tsx"),
    "utf8",
  );
  assert.ok(
    explorerSource.includes("PRODUCT_TYPE_FILTER_OPTIONS") &&
      explorerSource.includes("BUDGET_FILTER_OPTIONS") &&
      explorerSource.includes("LEGAL_MILESTONE_FILTER_OPTIONS"),
    "ProjectsExplorer must expose 4-axis Tay Ho filter options",
  );

  const contactClient = await readFile(
    path.join(root, "src/features/leads/components/ContactPageClient.tsx"),
    "utf8",
  );
  const leadDetail = await readFile(
    path.join(root, "src/app/(admin)/admin/leads/[id]/page.tsx"),
    "utf8",
  );
  assert.ok(
    contactClient.includes("preferredContactChannel") &&
      contactClient.includes("ZALO_PDF_ONLY") &&
      contactClient.includes("CALL_SCHEDULED"),
    "ContactPageClient must serialize contact channel preferences",
  );
  assert.ok(
    leadDetail.includes("preferredContactChannel") &&
      leadDetail.includes("ZALO_PDF_ONLY") &&
      leadDetail.includes("CALL_SCHEDULED"),
    "Admin lead detail must surface preferred contact channel and call window",
  );

  const adminShell = await readFile(
    path.join(root, "src/components/admin/AdminShell.tsx"),
    "utf8",
  );
  const adminLayout = await readFile(
    path.join(root, "src/app/(admin)/layout.tsx"),
    "utf8",
  );
  assert.ok(
    !adminShell.includes("indigo-") && adminLayout.includes('theme="light"'),
    "Admin must use Brand Pine styling and lock Toaster to light mode",
  );
});

test("PDF & Vite root-cause contracts: 1-click static-font PDFs and pre-scanned Vite client entries", async () => {
  const pdfHelper = await readFile(
    path.join(root, "src/lib/pdf/download-pdf.ts"),
    "utf8",
  );
  assert.ok(
    pdfHelper.includes("Newsreader-Regular.ttf") &&
      pdfHelper.includes("HankenGrotesk-Regular.ttf") &&
      pdfHelper.includes("HankenGrotesk-SemiBold.ttf") &&
      pdfHelper.includes("HankenGrotesk-Bold.ttf") &&
      pdfHelper.includes("IBMPlexMono-Regular.ttf") &&
      pdfHelper.includes("IBMPlexMono-Medium.ttf") &&
      pdfHelper.includes("window.location.origin"),
    "download-pdf.ts must register static Editorial v4 fonts (Newsreader, HankenGrotesk, IBMPlexMono) with absolute browser origin",
  );

  for (const fontFile of [
    "Newsreader-Regular.ttf",
    "Newsreader-SemiBold.ttf",
    "HankenGrotesk-Regular.ttf",
    "HankenGrotesk-SemiBold.ttf",
    "HankenGrotesk-Bold.ttf",
    "IBMPlexMono-Regular.ttf",
    "IBMPlexMono-Medium.ttf",
  ]) {
    const buf = await readFile(path.join(root, "public/fonts", fontFile));
    assert.ok(buf.byteLength > 50_000, `Static font ${fontFile} must be present`);
  }

  for (const relPath of [
    "src/features/investment/components/LazyReportDownloadButton.tsx",
    "src/features/projects/components/ComparisonPdfButton.tsx",
    "src/features/insights/mdx/components/DownloadPdfButton.tsx",
  ]) {
    const source = await readFile(path.join(root, relPath), "utf8");
    assert.ok(
      source.includes("downloadReactPdfDocument") &&
        !source.includes("PDFDownloadLink"),
      `${relPath} must use 1-click imperative downloadReactPdfDocument instead of 2-click PDFDownloadLink`,
    );
  }

  const viteConfig = await readFile(path.join(root, "vite.config.ts"), "utf8");
  assert.ok(
    viteConfig.includes("src/features/**/*.{ts,tsx}") &&
      viteConfig.includes("src/generated/prisma/**"),
    "vite.config.ts must scan src/features client entries upfront and ignore generated Prisma writes",
  );
});

test("Admin editors: project form layout is spacious and article editor supports pie chart & image insertion", async () => {
  const projectEditor = await readFile(
    path.join(
      root,
      "src/app/(admin)/admin/projects/[id]/edit/_components/ProjectPageEditorClient.tsx",
    ),
    "utf8",
  );
  assert.ok(
    projectEditor.includes("max-w-7xl") &&
      projectEditor.includes("lg:col-span-5") &&
      projectEditor.includes("lg:col-span-7"),
    "ProjectPageEditorClient must use spacious 12-column (5/7) layout",
  );
  assert.ok(
    projectEditor.includes("getProjectPublishReadinessIssues"),
    "ProjectPageEditorClient must evaluate non-PUBLISHED drafts with getProjectPublishReadinessIssues to avoid publishedAt deadlock",
  );

  const articleEditor = await readFile(
    path.join(
      root,
      "src/app/(admin)/admin/content/[id]/edit/_components/ArticleEditorClient.tsx",
    ),
    "utf8",
  );
  assert.ok(
    articleEditor.includes("type=\"pie\"") &&
      articleEditor.includes("+ Biểu đồ tròn") &&
      articleEditor.includes("+ Thêm ảnh") &&
      articleEditor.includes("<SafeImage") &&
      articleEditor.includes("insertAtCursor"),
    "ArticleEditorClient must provide pie chart and image insertion at cursor position",
  );
});


test("Project lifestyle tags: migration 0006, admin selector, deduplicated detail header, and /projects tag filter", async () => {
  const migration0006 = await readFile(
    path.join(root, "prisma/migrations/0006_project_lifestyle_tags.sql"),
    "utf8",
  );
  assert.ok(
    migration0006.includes('ADD COLUMN "tags"'),
    "Migration 0006 must add tags column to projects table",
  );

  const qualityEditor = await readFile(
    path.join(
      root,
      "src/app/(admin)/admin/projects/[id]/edit/_components/ProjectQualityEditor.tsx",
    ),
    "utf8",
  );
  assert.ok(
    qualityEditor.includes("PROJECT_LIFESTYLE_TAG_GROUPS") &&
      qualityEditor.includes("handleAddCustomTag"),
    "ProjectQualityEditor must support preset & custom lifestyle tags",
  );

  const detailView = await readFile(
    path.join(root, "src/features/projects/components/ProjectDetailView.tsx"),
    "utf8",
  );
  assert.ok(
    detailView.includes("/projects?tag=") &&
      !detailView.includes("· Thẩm định: ${project.analystName}"),
    "ProjectDetailView must render clickable lifestyle tags and omit redundant analyst line in hero",
  );

  const explorer = await readFile(
    path.join(root, "src/features/projects/components/ProjectsExplorer.tsx"),
    "utf8",
  );
  assert.ok(
    explorer.includes("activeTags") &&
      explorer.includes("activeAreas") &&
      explorer.includes("ProjectAreaMultiSelect") &&
      explorer.includes("ProjectTagMultiSelect") &&
      explorer.includes("orderAreaChipsWithActiveFirst") &&
      explorer.includes("orderLifestyleTagsWithActiveFirst") &&
      explorer.includes("Bỏ lọc khu vực") &&
      explorer.includes("Bỏ lọc nhu cầu") &&
      !explorer.includes("Tiểu khu") &&
      !explorer.includes("tiểu khu"),
    "ProjectsExplorer must support multi-area OR + multi-tag AND filters using 'Khu vực' labels",
  );

  const filterFields = await readFile(
    path.join(root, "src/features/projects/components/ProjectFilterFields.tsx"),
    "utf8",
  );
  assert.ok(
    filterFields.includes("function FilterMultiSelect(") &&
      filterFields.includes("export function ProjectAreaMultiSelect(") &&
      filterFields.includes("export function ProjectTagMultiSelect(") &&
      !filterFields.includes("Tiểu khu") &&
      !filterFields.includes("tiểu khu"),
    "ProjectFilterFields must share FilterMultiSelect between area and tag selectors",
  );

  const filterForm = await readFile(
    path.join(root, "src/features/projects/components/ProjectsFilterForm.tsx"),
    "utf8",
  );
  assert.ok(
    filterForm.includes("MobileFilterChecklist") &&
      filterForm.includes('legend="Khu vực"') &&
      filterForm.includes('legend="Nhu cầu"') &&
      !filterForm.includes("Tiểu khu") &&
      !filterForm.includes("tiểu khu"),
    "ProjectsFilterForm mobile sheet must support multi-select for Khu vực and Nhu cầu",
  );

  const mapLocator = await readFile(
    path.join(root, "src/features/projects/components/ProjectMapLocator.tsx"),
    "utf8",
  );
  assert.ok(
    mapLocator.includes('split: "h-[360px] lg:h-full lg:min-h-[340px]"'),
    "ProjectMapLocator split mode must use auto-fit lg:h-full lg:min-h-[340px]",
  );
});

test("Shared POI Catalog & Auto-Distance contracts: migration 0007, Prisma model, RBAC/audit, /admin/pois, and LocationFields picker", async () => {
  const migration0007 = await readFile(
    path.join(root, "prisma/migrations/0007_poi_landmarks.sql"),
    "utf8",
  );
  assert.ok(
    migration0007.includes('CREATE TABLE IF NOT EXISTS "poi_landmarks"') &&
      migration0007.includes('"poi_landmarks_slug_key"') &&
      migration0007.includes('"poi_landmarks_category_idx"') &&
      migration0007.includes('INSERT OR IGNORE INTO "poi_landmarks"'),
    "Migration 0007 must create poi_landmarks table, slug/category indexes, and idempotent seed rows",
  );

  const prismaSchema = await readFile(
    path.join(root, "prisma/schema.prisma"),
    "utf8",
  );
  assert.ok(
    prismaSchema.includes("model PoiLandmark") &&
      prismaSchema.includes('@@map("poi_landmarks")') &&
      prismaSchema.includes('@@index([category])') &&
      prismaSchema.includes('@map("is_regional")'),
    "prisma/schema.prisma must declare PoiLandmark model mapped to poi_landmarks",
  );

  const adminShell = await readFile(
    path.join(root, "src/components/admin/AdminShell.tsx"),
    "utf8",
  );
  assert.ok(
    adminShell.includes('href: "/admin/pois"') &&
      adminShell.includes("Kho địa điểm (POI)") &&
      adminShell.includes('permission: "projects:read"'),
    "AdminShell must expose /admin/pois nav entry guarded by projects:read",
  );

  const adminPoisPage = await readFile(
    path.join(root, "src/app/(admin)/admin/pois/page.tsx"),
    "utf8",
  );
  assert.ok(
    adminPoisPage.includes('requireAdminPermission("projects:read")') &&
      adminPoisPage.includes('hasAdminPermission(actor.role, "projects:write")') &&
      adminPoisPage.includes("listPoiLandmarks") &&
      adminPoisPage.includes("PoisManagerClient"),
    "/admin/pois page must enforce projects:read, compute canWrite via projects:write, and mount PoisManagerClient",
  );

  const poiActions = await readFile(
    path.join(root, "src/features/pois/actions.ts"),
    "utf8",
  );
  assert.ok(
    poiActions.includes('"use server"') &&
      poiActions.includes("listPoiLandmarksAction") &&
      poiActions.includes("createPoiLandmarkAction") &&
      poiActions.includes("updatePoiLandmarkAction") &&
      poiActions.includes("deletePoiLandmarkAction") &&
      poiActions.includes("suggestPoisForProjectAction") &&
      poiActions.includes("recalculateProjectPoiDistancesAction") &&
      poiActions.includes('requireAdminPermission("projects:read")') &&
      poiActions.includes('requireAdminPermission("projects:write")'),
    "POI Server Actions must enforce requireAdminPermission for read/write actions",
  );

  const poiService = await readFile(
    path.join(root, "src/server/pois/pois.service.ts"),
    "utf8",
  );
  assert.ok(
    poiService.includes("recordAudit") &&
      poiService.includes("POI_LANDMARK_CREATED") &&
      poiService.includes("POI_LANDMARK_UPDATED") &&
      poiService.includes("POI_LANDMARK_DELETED") &&
      poiService.includes("withMockFallback") &&
      poiService.includes("isApiMockFallbackEnabled") &&
      poiService.includes("MAPBOX_ACCESS_TOKEN") &&
      poiService.includes("AbortController"),
    "pois.service.ts must log audit trails, guard dev-only mock fallback, and gracefully handle Mapbox timeout/fallback",
  );

  const pickerDialog = await readFile(
    path.join(
      root,
      "src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/location/PoiCatalogPickerDialog.tsx",
    ),
    "utf8",
  );
  assert.ok(
    pickerDialog.includes("suggestPoisForProjectAction") &&
      pickerDialog.includes("mergeSelectedCatalogPois") &&
      pickerDialog.includes("useLiveRouting: true") &&
      pickerDialog.includes("Tính giờ thực tế (Mapbox)") &&
      pickerDialog.includes("Đã có trong dự án"),
    "PoiCatalogPickerDialog must load suggestions, support live Mapbox routing, and deduplicate existing project POIs",
  );

  const locationFields = await readFile(
    path.join(
      root,
      "src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/LocationFields.tsx",
    ),
    "utf8",
  );
  assert.ok(
    locationFields.includes("PoiCatalogPickerDialog") &&
      locationFields.includes("Chọn từ kho địa điểm") &&
      locationFields.includes("recalculateProjectPoiDistancesAction") &&
      locationFields.includes("Tự tính thời gian di chuyển"),
    "LocationFields must expose shared POI catalog picker and auto-distance recalculation actions",
  );

  const poiItemRow = await readFile(
    path.join(
      root,
      "src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/location/PoiItemRow.tsx",
    ),
    "utf8",
  );
  assert.ok(
    poiItemRow.includes("item.poiId") && poiItemRow.includes("Từ kho POI"),
    "PoiItemRow must indicate catalog-linked items while keeping fields editable per project",
  );

  assert.ok(
    adminPoisPage.includes('hasAdminPermission(actor.role, "pois:import")') &&
      adminPoisPage.includes("canBulkImport={canBulkImport}"),
    "/admin/pois page must compute ADMIN-only canBulkImport via pois:import",
  );

  assert.ok(
    poiActions.includes("verifyPoiCoordinateAction") &&
      poiActions.includes("searchPoiPlaceCandidatesAction") &&
      poiActions.includes("bulkImportPoiLandmarksAction") &&
      poiActions.includes('requireAdminPermission("pois:import")'),
    "POI Server Actions must expose coordinate verification, place search, and ADMIN-only bulk import",
  );

  assert.ok(
    poiService.includes("verifyPoiCoordinateQuality") &&
      poiService.includes("bulkImportPoiLandmarks") &&
      poiService.includes("POI_LANDMARKS_BULK_IMPORTED"),
    "pois.service.ts must implement coordinate quality check and bulk import audit logging",
  );

  const poiEditorDialog = await readFile(
    path.join(
      root,
      "src/app/(admin)/admin/pois/_components/PoiEditorDialog.tsx",
    ),
    "utf8",
  );
  const poisManagerClient = await readFile(
    path.join(
      root,
      "src/app/(admin)/admin/pois/_components/PoisManagerClient.tsx",
    ),
    "utf8",
  );
  assert.ok(
    poiEditorDialog.includes("PoiCoordinatePickerMap") &&
      poiEditorDialog.includes("POI_OPERATIONAL_STATUSES") &&
      poisManagerClient.includes("PoiOverviewMap") &&
      poisManagerClient.includes("canBulkImport && importOpen"),
    "/admin/pois UI must integrate interactive coordinate picker, status selector, overview map, and ADMIN-gated bulk import",
  );

  const migration0014 = await readFile(
    path.join(root, "prisma/migrations/0014_poi_operational_status.sql"),
    "utf8",
  );
  assert.ok(
    migration0014.includes('ADD COLUMN "status"') &&
      migration0014.includes("UNDER_CONSTRUCTION") &&
      migration0014.includes("PLANNED") &&
      migration0014.includes("[Đang triển khai]"),
    "Migration 0014 must add status column and backfill planned/under-construction POIs",
  );

  const locationPoiPanel = await readFile(
    path.join(root, "src/features/projects/blocks/location/LocationPoiPanel.tsx"),
    "utf8",
  );
  const locationMapViewport = await readFile(
    path.join(root, "src/features/projects/blocks/location/LocationMapViewport.tsx"),
    "utf8",
  );
  assert.ok(
    locationPoiPanel.includes("PoiStatusDot") &&
      locationPoiPanel.includes("Chỉ hiện hữu") &&
      locationMapViewport.includes("MapStatusLegendItems") &&
      !locationPoiPanel.includes("text-white") &&
      !locationMapViewport.includes("text-white") &&
      !locationPoiPanel.includes("bg-white") &&
      !locationMapViewport.includes("bg-white"),
    "Public LocationPoiPanel & LocationMapViewport must render 2-channel POI visuals using Editorial v4 semantic tokens",
  );
});

test("FinancialLab 100% HTLS LTV, dual-theme alignment, and shared ScenarioShareBar contracts hold", async () => {
  const adminPaymentFields = await readFile(
    path.join(
      root,
      "src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/financial-lab/FinancialPaymentOptionsFields.tsx",
    ),
    "utf8",
  );
  assert.ok(
    adminPaymentFields.includes('key: "maxLtvPercent"') &&
      adminPaymentFields.includes("max: 100"),
    "Admin FinancialPaymentOptionsFields must allow configuring maxLtvPercent up to 100%",
  );

  const shareBar = await readFile(
    path.join(root, "src/components/ui/scenario-share-bar.tsx"),
    "utf8",
  );
  assert.ok(
    shareBar.includes("export function ScenarioShareBar") &&
      shareBar.includes("ExportShareBar"),
    "ScenarioShareBar must remain a thin compatibility wrapper forwarding to ExportShareBar",
  );

  const exportShareBar = await readFile(
    path.join(root, "src/components/ui/export-share-bar.tsx"),
    "utf8",
  );
  assert.ok(
    exportShareBar.includes("export function ExportShareBar") &&
      exportShareBar.includes("ActionBar") &&
      exportShareBar.includes("ShareButton") &&
      exportShareBar.includes("SummaryImageButton"),
    "ExportShareBar must wrap ActionBar, SummaryImageButton, and ShareButton as a reusable component",
  );

  const forwardPanel = await readFile(
    path.join(
      root,
      "src/features/investment/components/ForwardCalculatorPanel.tsx",
    ),
    "utf8",
  );
  const reversePanel = await readFile(
    path.join(
      root,
      "src/features/investment/components/ReverseBudgetPanel.tsx",
    ),
    "utf8",
  );
  const resultsPanel = await readFile(
    path.join(
      root,
      "src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx",
    ),
    "utf8",
  );
  assert.ok(
    forwardPanel.includes("ExportShareBar") &&
      !forwardPanel.includes("<ZaloShareButton") &&
      !forwardPanel.includes("<ScenarioShareBar"),
    "ForwardCalculatorPanel must reuse ExportShareBar instead of legacy share wrappers",
  );
  assert.ok(
    reversePanel.includes("ExportShareBar") &&
      !reversePanel.includes("<ZaloShareButton") &&
      !reversePanel.includes("<ScenarioShareBar"),
    "ReverseBudgetPanel must reuse ExportShareBar instead of legacy share wrappers",
  );
  assert.ok(
    resultsPanel.includes("ExportShareBar") &&
      !resultsPanel.includes("<ZaloShareButton") &&
      !resultsPanel.includes("<ScenarioShareBar"),
    "FinancialLabResultsPanel must integrate ExportShareBar",
  );

  const controlsPanel = await readFile(
    path.join(
      root,
      "src/features/projects/blocks/financial-lab/FinancialLabControlsPanel.tsx",
    ),
    "utf8",
  );
  assert.ok(
    controlsPanel.includes("max={100}") &&
      controlsPanel.includes("Vượt mức chuẩn dự án") &&
      controlsPanel.includes("bg-tlc-pine-tint") &&
      !controlsPanel.includes("text-white") &&
      !controlsPanel.includes("bg-white"),
    "FinancialLabControlsPanel must enable 100% LTV slider with project-cap badge and dual-theme TLC tokens",
  );

  const labBlock = await readFile(
    path.join(root, "src/features/projects/blocks/FinancialLabBlock.tsx"),
    "utf8",
  );
  assert.ok(
    labBlock.includes("parseFinancialLabSearchParams") &&
      labBlock.includes("buildFinancialLabSharePath") &&
      labBlock.includes("buildFinancialLabZaloSummary"),
    "FinancialLabBlock must initialize from URL params and build shareable links + Zalo summary",
  );
});

test("Admin Quotes /admin/quotes: nav entry, RBAC gates, and client-safe component imports", async () => {
  const adminShell = await readFile(
    path.join(root, "src/components/admin/AdminShell.tsx"),
    "utf8",
  );
  assert.ok(
    adminShell.includes('href: "/admin/quotes"') &&
      adminShell.includes('label: "Phiếu tính giá"') &&
      adminShell.includes('permission: "projects:read"'),
    "AdminShell must include /admin/quotes nav item gated on projects:read",
  );

  const quotesPage = await readFile(
    path.join(root, "src/app/(admin)/admin/quotes/page.tsx"),
    "utf8",
  );
  assert.ok(
    quotesPage.includes('export const dynamic = "force-dynamic"') &&
      quotesPage.includes('requireAdminPermission("projects:read")') &&
      quotesPage.includes('hasAdminPermission(actor.role, "projects:write")') &&
      quotesPage.includes('hasAdminPermission(actor.role, "projects:delete_draft")') &&
      quotesPage.includes("AdminErrorAlert"),
    "/admin/quotes/page.tsx must enforce RBAC, dynamic rendering, and AdminErrorAlert fallback",
  );

  const managerClient = await readFile(
    path.join(
      root,
      "src/app/(admin)/admin/quotes/_components/QuotesManagerClient.tsx",
    ),
    "utf8",
  );
  assert.ok(
    managerClient.includes("canWrite") &&
      managerClient.includes("canDelete") &&
      managerClient.includes('quote.status === "REVOKED"') &&
      managerClient.includes("Tạo phiếu mới"),
    "QuotesManagerClient must gate create/revoke/restore on canWrite and delete on canDelete + REVOKED",
  );

  for (const relPath of [
    "src/app/(admin)/admin/quotes/_components/CreateQuoteForm.tsx",
    "src/app/(admin)/admin/quotes/_components/QuoteLivePreviewCard.tsx",
    "src/app/(admin)/admin/quotes/_components/QuotesManagerClient.tsx",
  ]) {
    const source = await readFile(path.join(root, relPath), "utf8");
    const hasServerValueImport =
      /import\s+(?!type\s)[^;]*from\s+["']@\/server\//.test(source);
    assert.ok(
      !hasServerValueImport,
      `${relPath} must not value-import from @/server/`,
    );
  }
});

test("SPEC L1 foundation: button fit variants, ActionBar auto-fit, layout compositions, DataTableShell, ScenarioShareBar, and DESIGN_SYSTEM §6", async () => {
  const buttonSrc = await readFile(
    path.join(root, "src/components/ui/button.tsx"),
    "utf8",
  );
  assert.ok(
    buttonSrc.includes("fit: {") &&
      buttonSrc.includes("nowrap:") &&
      buttonSrc.includes("truncate:") &&
      buttonSrc.includes("wrap:") &&
      buttonSrc.includes('fit: "nowrap"') &&
      buttonSrc.includes("data-fit="),
    "button.tsx must define fit variants (nowrap/truncate/wrap) defaulting to nowrap with data-fit",
  );

  const luxuryButtonSrc = await readFile(
    path.join(root, "src/components/ui/luxury-button.tsx"),
    "utf8",
  );
  assert.ok(
    luxuryButtonSrc.includes("export type LuxuryButtonFit") &&
      luxuryButtonSrc.includes("fit={fit}") &&
      luxuryButtonSrc.includes("min-h-9") &&
      luxuryButtonSrc.includes("min-h-10") &&
      luxuryButtonSrc.includes("min-h-11") &&
      luxuryButtonSrc.includes("bg-transparent") &&
      luxuryButtonSrc.includes("variant={") &&
      luxuryButtonSrc.includes("text-tlc-pine-on"),
    "luxury-button.tsx must support LuxuryButtonFit with min-h-* wrap sizes and preserve legacy contracts",
  );

  const layoutPrimitivesSrc = await readFile(
    path.join(root, "src/components/ui/layout-primitives.tsx"),
    "utf8",
  );
  assert.ok(
    layoutPrimitivesSrc.includes('"auto-fit"') &&
      layoutPrimitivesSrc.includes("items-stretch") &&
      layoutPrimitivesSrc.includes("[&>*]:min-w-0") &&
      layoutPrimitivesSrc.includes("[&>*]:max-w-full"),
    "layout-primitives.tsx ActionBar must support auto-fit with min-w-0, max-w-full, and items-stretch",
  );

  const compositionsSrc = await readFile(
    path.join(root, "src/components/ui/layout-compositions.tsx"),
    "utf8",
  );
  assert.ok(
    !compositionsSrc.includes('"use client"') &&
      compositionsSrc.includes("export function CtaPanel") &&
      compositionsSrc.includes("export function SplitPane") &&
      compositionsSrc.includes("export function SpecGrid") &&
      compositionsSrc.includes("export function RelatedLinksGrid") &&
      compositionsSrc.includes("@container/cta") &&
      compositionsSrc.includes("@container/split") &&
      compositionsSrc.includes("@container/spec") &&
      !compositionsSrc.includes("text-white") &&
      !compositionsSrc.includes("bg-white") &&
      !compositionsSrc.includes("rounded-full"),
    "layout-compositions.tsx must be Server-Component-safe, export 4 compositions with @container, and satisfy Editorial v4",
  );

  const dataTableShellSrc = await readFile(
    path.join(root, "src/components/ui/data-table-shell.tsx"),
    "utf8",
  );
  assert.ok(
    dataTableShellSrc.includes('"use client"') &&
      dataTableShellSrc.includes("export function DataTableShell") &&
      dataTableShellSrc.includes("ResizeObserver") &&
      dataTableShellSrc.includes("data-table-sticky-first") &&
      !dataTableShellSrc.includes("text-white") &&
      !dataTableShellSrc.includes("bg-white") &&
      !dataTableShellSrc.includes("rounded-full"),
    "data-table-shell.tsx must be a client component using ResizeObserver and Editorial v4 tokens",
  );

  const shareBarSrc = await readFile(
    path.join(root, "src/components/ui/scenario-share-bar.tsx"),
    "utf8",
  );
  const exportShareBarSrc = await readFile(
    path.join(root, "src/components/ui/export-share-bar.tsx"),
    "utf8",
  );
  const shareButtonSrc = await readFile(
    path.join(root, "src/components/ui/share-button.tsx"),
    "utf8",
  );
  const copyLabelMatch = shareBarSrc.match(/copyLabel\s*=\s*"([^"]+)"/);
  const shareDefaultLabelMatch = shareButtonSrc.match(/label\s*=\s*"([^"]+)"/);
  assert.ok(
    copyLabelMatch &&
      copyLabelMatch[1] === "Chia sẻ" &&
      copyLabelMatch[1].length <= 16 &&
      !/zalo/i.test(copyLabelMatch[1]),
    "ScenarioShareBar default copyLabel must be neutral 'Chia sẻ' (<= 16 chars)",
  );
  assert.ok(
    shareDefaultLabelMatch &&
      shareDefaultLabelMatch[1] === "Chia sẻ" &&
      shareDefaultLabelMatch[1].length <= 16 &&
      !/zalo/i.test(shareDefaultLabelMatch[1]),
    "ShareButton default label must be neutral 'Chia sẻ' (<= 16 chars)",
  );
  assert.ok(
    shareBarSrc.includes("export function ScenarioShareBar") &&
      shareBarSrc.includes("ExportShareBar") &&
      shareBarSrc.includes("heading?: string") &&
      shareBarSrc.includes("bordered?: boolean"),
    "ScenarioShareBar must forward heading/bordered props to ExportShareBar",
  );
  assert.ok(
    exportShareBarSrc.includes("export function ExportShareBar") &&
      exportShareBarSrc.includes("ActionBar") &&
      exportShareBarSrc.includes("ShareButton") &&
      exportShareBarSrc.includes("heading?: string") &&
      exportShareBarSrc.includes("bordered?: boolean") &&
      exportShareBarSrc.includes("@container/share"),
    "ExportShareBar must wrap ActionBar/ShareButton and keep heading, bordered, and @container/share",
  );

  const globalsCss = await readFile(
    path.join(root, "src/app/globals.css"),
    "utf8",
  );
  assert.ok(
    globalsCss.includes(".data-table-sticky-first") &&
      globalsCss.includes("--data-table-sticky-bg"),
    "globals.css must define .data-table-sticky-first using --data-table-sticky-bg",
  );

  const designSystem = await readFile(
    path.join(root, "..", "DESIGN_SYSTEM.md"),
    "utf8",
  );
  assert.ok(
    designSystem.includes("## 6.") &&
      designSystem.includes("Copy Budget") &&
      designSystem.includes("CtaPanel") &&
      designSystem.includes("DataTableShell"),
    "DESIGN_SYSTEM.md must document §6 Layout Compositions v5 and Copy Budget",
  );
});

test("SPEC L2 Lane 2: Calculator, Financial Lab & Quote share/action bars use unified LuxuryButton and ScenarioShareBar", async () => {
  const privateContact = await readFile(
    path.join(root, "src/features/leads/components/PrivateContactFormClient.tsx"),
    "utf8",
  );
  assert.ok(
    privateContact.includes("triggerSize?: LuxuryButtonSize") &&
      privateContact.includes("triggerFit?: LuxuryButtonFit") &&
      privateContact.includes("size={triggerSize}") &&
      privateContact.includes("fit={triggerFit}"),
    "PrivateContactFormClient must accept and forward triggerSize and triggerFit",
  );

  const lazyPdfBtn = await readFile(
    path.join(
      root,
      "src/features/investment/components/LazyReportDownloadButton.tsx",
    ),
    "utf8",
  );
  assert.ok(
    lazyPdfBtn.includes("<LuxuryButton") &&
      lazyPdfBtn.includes("downloadReactPdfDocument") &&
      !lazyPdfBtn.includes("PDFDownloadLink") &&
      lazyPdfBtn.includes("size={size}") &&
      lazyPdfBtn.includes("fit={fit}"),
    "LazyReportDownloadButton must use LuxuryButton and keep downloadReactPdfDocument",
  );

  const forwardPanel = await readFile(
    path.join(
      root,
      "src/features/investment/components/ForwardCalculatorPanel.tsx",
    ),
    "utf8",
  );
  const forwardPngLabel = forwardPanel.match(/label:\s*"(Lưu ảnh)"/);
  const forwardShareLabel = forwardPanel.match(/label:\s*"(Chia sẻ)"/);
  const forwardCtaLabel = forwardPanel.match(/triggerLabel="(Gửi bảng tính)"/);
  assert.ok(
    forwardPanel.includes('size="md"') &&
      forwardPanel.includes('triggerSize="md"') &&
      forwardPanel.includes('triggerFit="truncate"') &&
      forwardPanel.includes("<ExportShareBar") &&
      forwardPanel.includes('heading="Chia sẻ kịch bản"') &&
      forwardPngLabel &&
      forwardPngLabel[1].length <= 16 &&
      forwardShareLabel &&
      forwardShareLabel[1].length <= 16 &&
      forwardCtaLabel &&
      forwardCtaLabel[1].length <= 16 &&
      !forwardPanel.includes("<ZaloShareButton") &&
      !forwardPanel.includes("<ScenarioShareBar"),
    "ForwardCalculatorPanel must align buttons to size='md', keep <=16 char neutral labels, and use ExportShareBar heading",
  );

  const reversePanel = await readFile(
    path.join(
      root,
      "src/features/investment/components/ReverseBudgetPanel.tsx",
    ),
    "utf8",
  );
  const reversePngLabel = reversePanel.match(/label:\s*"(Lưu ảnh)"/);
  const reverseShareLabel = reversePanel.match(/label:\s*"(Chia sẻ)"/);
  assert.ok(
    reversePanel.includes("<ExportShareBar") &&
      reversePanel.includes('heading="Chia sẻ bài toán"') &&
      reversePanel.includes("image={{") &&
      reversePanel.includes("share={{") &&
      reversePanel.includes('triggerLabel="Nhận gợi ý dự án"') &&
      reversePanel.includes('triggerSize="md"') &&
      reversePngLabel &&
      reversePngLabel[1].length <= 16 &&
      reverseShareLabel &&
      reverseShareLabel[1].length <= 16 &&
      !reversePanel.includes("sm:flex-row sm:items-center sm:justify-between") &&
      !reversePanel.includes("<ZaloShareButton") &&
      !reversePanel.includes("<ScenarioShareBar"),
    "ReverseBudgetPanel must split ExportShareBar (with heading+image+share) and PrivateContactFormClient into 2 tiers",
  );

  const resultsPanel = await readFile(
    path.join(
      root,
      "src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx",
    ),
    "utf8",
  );
  assert.ok(
    resultsPanel.includes("<ExportShareBar") &&
      resultsPanel.includes('heading="Chia sẻ kịch bản"') &&
      resultsPanel.includes("image={{") &&
      resultsPanel.includes("share={{") &&
      resultsPanel.includes("bordered") &&
      !resultsPanel.includes("<ZaloShareButton") &&
      !resultsPanel.includes("<ScenarioShareBar"),
    "FinancialLabResultsPanel must use ExportShareBar with neutral heading, image, and share",
  );

  const quoteActions = await readFile(
    path.join(root, "src/features/quotes/components/QuoteExportActions.tsx"),
    "utf8",
  );
  const quoteLabels = [...quoteActions.matchAll(/label:\s*"([^"]+)"/g)].map(
    (m) => m[1],
  );
  assert.ok(
    quoteActions.includes("<ExportShareBar") &&
      quoteActions.includes('size="sm"') &&
      quoteLabels.length >= 3 &&
      quoteLabels.every((lbl) => lbl.length <= 16 && !/zalo/i.test(lbl)) &&
      !/zalo/i.test(quoteActions) &&
      !quoteActions.includes("text-white") &&
      !quoteActions.includes("bg-white") &&
      !quoteActions.includes("rounded-full") &&
      !quoteActions.includes("@/server/"),
    "QuoteExportActions must use unified ExportShareBar, keep neutral labels <=16 chars, and avoid forbidden tokens/imports",
  );
});

test("22) SPEC L3 Lane 1: public horizontal tables use DataTableShell while ComparisonTableGroups preserves overflow-x-clip sticky thead", async () => {
  const dataTableFiles = [
    "src/features/projects/blocks/financial-lab/FinancialLabResultsPanel.tsx",
    "src/features/projects/blocks/financial-lab/FinancialLabPolicyScheduleCard.tsx",
    "src/features/quotes/components/PublicQuoteView.tsx",
    "src/features/insights/components/markdown-blocks.tsx",
  ];

  for (const relPath of dataTableFiles) {
    const content = await readFile(path.join(root, relPath), "utf8");
    assert.ok(
      content.includes('from "@/components/ui/data-table-shell"') &&
        content.includes("<DataTableShell"),
      `${relPath} must import and render <DataTableShell>`,
    );
  }

  const compareSrc = await readFile(
    path.join(
      root,
      "src/features/projects/components/compare/ComparisonTableGroups.tsx",
    ),
    "utf8",
  );
  assert.ok(
    compareSrc.includes("overflow-x-clip") &&
      compareSrc.includes("sticky top-[68px]") &&
      !compareSrc.includes("data-table-shell") &&
      !compareSrc.includes("<DataTableShell"),
    "ComparisonTableGroups.tsx must keep overflow-x-clip and sticky top-[68px] without DataTableShell",
  );
});

test("Site contact settings (ADMIN-only RBAC + audit) and work_feedback Turnstile flow hold", async () => {
  const rbacSource = await readFile(path.join(root, "src/lib/rbac.ts"), "utf8");
  const permissionsBlock = rbacSource.split("ROLE_PERMISSIONS")[1] ?? "";
  const adminBlock =
    permissionsBlock.split("ADMIN:")[1]?.split("EDITOR:")[0] ?? "";
  const editorBlock =
    permissionsBlock.split("EDITOR:")[1]?.split("]")[0] ?? "";
  assert.ok(adminBlock.includes("site_contact:manage"), "ADMIN must have site_contact:manage");
  assert.ok(!editorBlock.includes("site_contact:manage"), "EDITOR must not have site_contact:manage");

  const shellSource = await readFile(
    path.join(root, "src/components/admin/AdminShell.tsx"),
    "utf8",
  );
  assert.ok(
    shellSource.includes("/admin/contact-settings") &&
      shellSource.includes("site_contact:manage") &&
      !shellSource.includes("/admin/settings"),
    "AdminShell must expose /admin/contact-settings gated on site_contact:manage without /admin/settings",
  );

  const siteContactAction = await readFile(
    path.join(root, "src/features/site-contact/actions.ts"),
    "utf8",
  );
  const siteContactService = await readFile(
    path.join(root, "src/server/site/contact-settings.service.ts"),
    "utf8",
  );
  assert.ok(
    siteContactAction.includes('requireAdminPermission("site_contact:manage")'),
    "updateSiteContactSettingsAction must enforce ADMIN permission",
  );
  assert.ok(
    siteContactService.includes("recordAudit") &&
      siteContactService.includes("site_contact.update"),
    "updateSiteContactSettings must write audit log",
  );

  const leadActions = await readFile(
    path.join(root, "src/features/leads/actions.ts"),
    "utf8",
  );
  const workFeedbackBlock =
    leadActions.split("export async function submitWorkFeedback")[1] ?? "";
  assert.ok(
    workFeedbackBlock.includes("verifyTurnstileToken") &&
      workFeedbackBlock.includes('expectedAction: "work_feedback"'),
    "submitWorkFeedback must verify Turnstile work_feedback action",
  );
});

test("Pre-release security contracts: bootstrap secret, login throttling, draft ?pv= block, media allowlist, and edge cache invalidation", async () => {
  const [
    proxySrc,
    accessSrc,
    authServiceSrc,
    projectDetailPageSrc,
    projectsMutationsSrc,
    articlesServiceSrc,
    mediaServeSrc,
    mediaUploadSrc,
    publicLayoutSrc,
    viteConfigSrc,
    cloudflareConfigSrc,
    siteContactActionsSrc,
  ] = await Promise.all([
    readFile(path.join(root, "src/proxy.ts"), "utf8"),
    readFile(path.join(root, "src/lib/admin-access.server.ts"), "utf8"),
    readFile(path.join(root, "src/server/auth/auth.service.ts"), "utf8"),
    readFile(path.join(root, "src/app/(public)/projects/[slug]/page.tsx"), "utf8"),
    readFile(path.join(root, "src/server/projects/projects.mutations.ts"), "utf8"),
    readFile(path.join(root, "src/server/articles/articles.service.ts"), "utf8"),
    readFile(path.join(root, "src/app/api/media/[...key]/route.ts"), "utf8"),
    readFile(path.join(root, "src/app/api/admin/media/upload/route.ts"), "utf8"),
    readFile(path.join(root, "src/app/(public)/layout.tsx"), "utf8"),
    readFile(path.join(root, "vite.config.ts"), "utf8"),
    readFile(path.join(root, "cloudflare.config.ts"), "utf8"),
    readFile(path.join(root, "src/features/site-contact/actions.ts"), "utf8"),
  ]);

  assert.ok(
    proxySrc.includes('"/api/admin/:path*"') &&
      proxySrc.includes("isStructurallyValidSessionCookie") &&
      proxySrc.includes("x-frame-options"),
    "proxy.ts must guard /api/admin/*, validate session cookie structure, and set security headers",
  );
  assert.ok(
    accessSrc.includes("isValidAdminAuthorization") &&
      !accessSrc.includes("DEV_FALLBACK_ADMIN_ACTOR"),
    "admin-access.server.ts must verify Basic Auth directly and never fail open to dev fallback",
  );
  assert.ok(
    authServiceSrc.includes("verifyBootstrapSecret") &&
      authServiceSrc.includes("WHERE NOT EXISTS") &&
      authServiceSrc.includes("assertLoginNotRateLimited") &&
      authServiceSrc.includes("getDummyPasswordHash"),
    "auth.service.ts must enforce bootstrap secret, atomic bootstrap SQL, login rate limit, and constant-time dummy hash",
  );
  assert.ok(
    projectDetailPageSrc.includes("getPublicProjectSalesPolicyByVersionCode") &&
      !projectDetailPageSrc.includes("getProjectSalesPolicyByVersionCode("),
    "Public project page must not load DRAFT sales policies via ?pv=",
  );
  assert.ok(
    projectsMutationsSrc.includes('hasAdminPermission(actor.role, "projects:publish")') &&
      projectsMutationsSrc.includes("transition.publicationStatus === PublicationStatus.PUBLISHED"),
    "projects.mutations.ts must gate edits to PUBLISHED projects and run completeness check on all PUBLISHED saves",
  );
  const transitionFnStart = projectsMutationsSrc.indexOf(
    "async function transitionProjectPublication",
  );
  assert.ok(
    transitionFnStart >= 0,
    "projects.mutations.ts must define transitionProjectPublication",
  );
  const transitionFnBody = projectsMutationsSrc.slice(transitionFnStart);
  const resolveTransitionIdx = transitionFnBody.indexOf(
    "resolvePublicationTransition(",
  );
  const assertCompletenessIdx = transitionFnBody.indexOf(
    "assertProjectCompletenessForPublish(",
  );
  assert.ok(
    resolveTransitionIdx > 0 && assertCompletenessIdx > resolveTransitionIdx,
    "transitionProjectPublication must compute resolvePublicationTransition before assertProjectCompletenessForPublish",
  );
  assert.ok(
    articlesServiceSrc.includes('hasAdminPermission(actor.role, "content:publish")'),
    "articles.service.ts must gate edits to PUBLISHED articles on content:publish",
  );
  assert.ok(
    mediaServeSrc.includes("ALLOWED_SERVED_CONTENT_TYPES") &&
      mediaServeSrc.includes('startsWith("ho-so-chung-cu/")') &&
      mediaServeSrc.includes("sandbox; default-src 'none'"),
    "/api/media/[...key] must enforce Content-Type allowlist, upload prefix, and PDF CSP sandbox",
  );
  const authIdx = mediaUploadSrc.indexOf('requireAdminPermission("media:write")');
  const formIdx = mediaUploadSrc.indexOf("request.formData()");
  assert.ok(
    authIdx > 0 && formIdx > authIdx,
    "/api/admin/media/upload must authenticate before reading 15MB formData()",
  );
  assert.ok(
    viteConfigSrc.includes("workersCacheCdnAdapter") &&
      cloudflareConfigSrc.includes("createWorkersCacheConfig") &&
      !/export\s+const\s+dynamic\s*=\s*["']force-dynamic["']/.test(publicLayoutSrc) &&
      /export\s+const\s+revalidate\s*=\s*[1-9]\d*/.test(publicLayoutSrc) &&
      siteContactActionsSrc.includes('revalidatePath("/", "layout")'),
    "(public)/layout.tsx must use workersCacheCdnAdapter ISR revalidate paired with layout cache invalidation when site contact settings change",
  );
});

test("Singleton block guard and PresetOrCustomSelect category editors stay wired", async () => {
  const [
    blockDefaultsSrc,
    addBlockDialogSrc,
    pageEditorSrc,
    presetSelectSrc,
    facilitiesFieldsSrc,
    locationFieldsSrc,
    poiGroupCardSrc,
    poiItemRowSrc,
    poiEditorDialogSrc,
  ] = await Promise.all([
    readFile(
      path.join(
        root,
        "src/app/(admin)/admin/projects/[id]/edit/_components/block-defaults.ts",
      ),
      "utf8",
    ),
    readFile(
      path.join(
        root,
        "src/app/(admin)/admin/projects/[id]/edit/_components/AddBlockDialog.tsx",
      ),
      "utf8",
    ),
    readFile(
      path.join(
        root,
        "src/app/(admin)/admin/projects/[id]/edit/_components/ProjectPageEditorClient.tsx",
      ),
      "utf8",
    ),
    readFile(
      path.join(root, "src/components/admin/PresetOrCustomSelect.tsx"),
      "utf8",
    ),
    readFile(
      path.join(
        root,
        "src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/FacilitiesFields.tsx",
      ),
      "utf8",
    ),
    readFile(
      path.join(
        root,
        "src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/LocationFields.tsx",
      ),
      "utf8",
    ),
    readFile(
      path.join(
        root,
        "src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/location/PoiGroupCard.tsx",
      ),
      "utf8",
    ),
    readFile(
      path.join(
        root,
        "src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/location/PoiItemRow.tsx",
      ),
      "utf8",
    ),
    readFile(
      path.join(
        root,
        "src/app/(admin)/admin/pois/_components/PoiEditorDialog.tsx",
      ),
      "utf8",
    ),
  ]);

  assert.ok(
    blockDefaultsSrc.includes("export const SINGLETON_BLOCK_TYPES") &&
      blockDefaultsSrc.includes("export function isSingletonBlockPresent") &&
      blockDefaultsSrc.includes("export function findExistingSingletonBlockIndex") &&
      blockDefaultsSrc.includes('"LOCATION_MAP"') &&
      blockDefaultsSrc.includes('groupName: "Hạ tầng kết nối"') &&
      blockDefaultsSrc.includes('category: "Sức khỏe & Thể thao"'),
    "block-defaults.ts must export singleton helpers with LOCATION_MAP alias and canonical default presets",
  );
  assert.ok(
    addBlockDialogSrc.includes("SINGLETON_BLOCK_TYPES") &&
      addBlockDialogSrc.includes("isSingletonBlockPresent") &&
      addBlockDialogSrc.includes("Đã có · Bấm để mở sửa") &&
      pageEditorSrc.includes("SINGLETON_BLOCK_TYPES.has(type)") &&
      pageEditorSrc.includes("findExistingSingletonBlockIndex(blocks, type)") &&
      pageEditorSrc.includes("setEditingIndex(existingIndex)") &&
      pageEditorSrc.includes("existingBlockTypes={existingBlockTypes}"),
    "AddBlockDialog and ProjectPageEditorClient must guard singleton blocks and open existing blocks for editing",
  );

  assert.ok(
    presetSelectSrc.includes("CUSTOM_PRESET_OPTION_VALUE") &&
      presetSelectSrc.includes("Khác (tự nhập)...") &&
      presetSelectSrc.includes("forceCustomMode") &&
      presetSelectSrc.includes("id={id}"),
    "PresetOrCustomSelect.tsx must keep stable custom mode state, wire id prop, and provide free-text escape hatch",
  );

  for (const [name, src] of [
    ["FacilitiesFields.tsx", facilitiesFieldsSrc],
    ["PoiGroupCard.tsx", poiGroupCardSrc],
    ["PoiItemRow.tsx", poiItemRowSrc],
    ["PoiEditorDialog.tsx", poiEditorDialogSrc],
  ]) {
    assert.ok(
      src.includes("PresetOrCustomSelect"),
      `${name} must use PresetOrCustomSelect`,
    );
  }

  assert.ok(
    facilitiesFieldsSrc.includes("FACILITY_CATEGORY_PRESETS") &&
      facilitiesFieldsSrc.includes("FACILITY_ICON_OPTIONS"),
    "FacilitiesFields.tsx must consume FACILITY_CATEGORY_PRESETS and FACILITY_ICON_OPTIONS",
  );
  assert.ok(
    locationFieldsSrc.includes("POI_CATEGORIES.find("),
    "LocationFields.tsx must suggest the first unused canonical POI category when adding a new group",
  );
  assert.ok(
    poiItemRowSrc.includes('emptyOptionLabel="Theo tên nhóm"') &&
      poiItemRowSrc.includes("maxLength={80}"),
    "PoiItemRow.tsx must expose optional POI category selector defaulting to group name with maxLength={80}",
  );
  assert.ok(
    poiEditorDialogSrc.includes("if (!trimmedCategory)") &&
      !poiEditorDialogSrc.includes("categoryOptions"),
    "PoiEditorDialog.tsx must validate non-empty custom category and remove unused categoryOptions",
  );
});

test("TimelineFields, GalleryFields, and block-defaults wire field-log media, sourceType, and canonical gallery presets", async () => {
  const [timelineFieldsSrc, galleryFieldsSrc, blockDefaultsSrc] =
    await Promise.all([
      readFile(
        path.join(
          root,
          "src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/TimelineFields.tsx",
        ),
        "utf8",
      ),
      readFile(
        path.join(
          root,
          "src/app/(admin)/admin/projects/[id]/edit/_components/block-editors/GalleryFields.tsx",
        ),
        "utf8",
      ),
      readFile(
        path.join(
          root,
          "src/app/(admin)/admin/projects/[id]/edit/_components/block-defaults.ts",
        ),
        "utf8",
      ),
    ]);

  for (const token of [
    "MediaPickerInput",
    "ACTUAL_PHOTO",
    "<textarea",
    "setOptionalProp",
    "field_log",
  ]) {
    assert.ok(
      timelineFieldsSrc.includes(token),
      `TimelineFields.tsx must contain ${token}`,
    );
  }
  assert.ok(
    timelineFieldsSrc.includes('setOptionalProp(item, "image", undefined)'),
    "TimelineFields.tsx must clear legacy step.image when editing images[]",
  );

  for (const token of [
    "PresetOrCustomSelect",
    "GALLERY_CATEGORY_PRESETS",
    "sourceType",
    "capturedAt",
    "setOptionalProp",
    'assetKind="RENDER"',
  ]) {
    assert.ok(
      galleryFieldsSrc.includes(token),
      `GalleryFields.tsx must contain ${token}`,
    );
  }

  assert.ok(
    blockDefaultsSrc.includes('category: "Ngoại khu & Cảnh quan"'),
    'block-defaults.ts must use canonical "Ngoại khu & Cảnh quan" category for IMAGE_GALLERY',
  );
});

test("project SEO P1 FAQ admin editor, metadata payload, ZodError action message, and D1 normalization contracts", async () => {
  const [qualityEditorSrc, metadataSrc, actionsSrc, serializationSrc] =
    await Promise.all([
      readFile(
        path.join(
          root,
          "src/app/(admin)/admin/projects/[id]/edit/_components/ProjectQualityEditor.tsx",
        ),
        "utf8",
      ),
      readFile(
        path.join(
          root,
          "src/app/(admin)/admin/projects/[id]/edit/_components/project-metadata.ts",
        ),
        "utf8",
      ),
      readFile(path.join(root, "src/features/projects/actions.ts"), "utf8"),
      readFile(
        path.join(root, "src/server/projects/projects.serialization.ts"),
        "utf8",
      ),
    ]);

  for (const token of [
    "ProjectFaqEditorSection",
    "faq: ProjectFaqItem[]",
    '["faq", "Hỏi – Đáp"]',
    "5. SEO, Thứ tự hiển thị & Giá trị độc bản",
  ]) {
    assert.ok(
      qualityEditorSrc.includes(token),
      `ProjectQualityEditor.tsx must include ${token}`,
    );
  }

  for (const token of ["normalizeProjectFaq", "cleanDraftFaqRowsForSubmit"]) {
    assert.ok(
      metadataSrc.includes(token),
      `project-metadata.ts must include ${token}`,
    );
  }

  assert.ok(
    actionsSrc.includes("ZodError") && actionsSrc.includes("error.issues[0]?.message"),
    "actions.ts must surface the first ZodError issue message from saveProjectPageAction",
  );

  assert.ok(
    serializationSrc.includes("normalizeProjectFaq"),
    "projects.serialization.ts must normalize analysis.faq via normalizeProjectFaq",
  );
});
