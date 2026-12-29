import "server-only";

import { absoluteUrl, siteConfig } from "@/config/site";
import type { ProjectPaymentOptionKey } from "@/features/investment/payment-comparison";
import {
  buildLegacySalesPolicyFromFinancialLab,
  comparePolicySchemes,
} from "@/features/investment/policy-engine";
import type { ProjectSalesPolicyVersion } from "@/features/investment/policy-schema";
import { buildFinancialLabSharePath } from "@/features/investment/share-params";
import { getHanoiAreaLabel } from "@/features/projects/areas";
import {
  buildCompareProjectsHref,
  computeComparisonBenchmark,
  extractProjectComparisonMetrics,
  normalizeCompareSlugs,
} from "@/features/projects/compare";
import {
  computeCashflowWinners,
  evaluateComparisonItemCashflow,
  type ProjectComparisonCashflowResult,
} from "@/features/projects/compare-cashflow";
import { matchesProjectQueryFilters } from "@/features/projects/filters";
import { normalizeProjectFaq } from "@/features/projects/faq";
import { normalizeFloorPlanZones } from "@/features/projects/floor-plan";
import {
  formatProjectHandoverLabel,
  getProductTypeLabel,
  getSalesStatusLabel,
} from "@/features/projects/labels";
import {
  formatLegalDossierProgressLabel,
  normalizeLegalDossier,
} from "@/features/projects/legal-dossier";
import {
  isProjectBlock,
  type FinancialLabBlockData,
  type FloorPlanBlockData,
  type PricingBlockData,
  type SalesPolicyBlockData,
} from "@/features/projects/schemas";
import { ApiError } from "@/lib/api/errors";
import { normalizeVietnameseText } from "@/lib/format";
import type {
  CompareProjectsInput,
  GetProjectDossierInput,
  PublicMcpToolSpec,
  SearchInsightsInput,
  SearchProjectsInput,
  SimulateProjectPaymentOptionsInput,
} from "@/lib/mcp/public-tool-schemas";
import {
  GEO_REFERENCE_DISCLAIMER,
  MAX_LLMS_FULL_ARTICLE_CHARS,
  normalizeArticleContentForGeo,
  renderProjectMarkdown,
} from "@/lib/seo/geo-markdown";
import {
  getGeoArticleDataBySlug,
  getGeoProjectDataBySlug,
  getLlmsIndexData,
} from "@/server/geo/geo.service";

type PublicDiscoveryToolName = Extract<
  PublicMcpToolSpec["name"],
  | "search_projects"
  | "get_project_dossier"
  | "compare_projects"
  | "search_insights"
  | "simulate_project_payment_options"
>;

function sanitizePublicSalesPolicy(
  policy: ProjectSalesPolicyVersion | null | undefined,
) {
  if (!policy || policy.status !== "ACTIVE" || policy.schemes.length === 0) {
    return null;
  }
  return {
    versionCode: policy.versionCode,
    title: policy.title,
    status: policy.status,
    effectiveFrom: policy.effectiveFrom ?? null,
    effectiveTo: policy.effectiveTo ?? null,
    sourceDocumentUrl: policy.sourceDocumentUrl ?? null,
    sourceDocumentName: policy.sourceDocumentName ?? null,
    defaultParams: policy.defaultParams ?? null,
    schemes: policy.schemes,
  };
}

function buildExplorerUrl(input: SearchProjectsInput): string {
  const params = new URLSearchParams();
  if (input.search) params.set("search", input.search);
  if (input.area) params.set("area", input.area);
  if (input.productType) params.set("productType", input.productType);
  if (input.budget) params.set("budget", input.budget);
  if (input.minLegalMilestones) {
    params.set("minLegalMilestones", String(input.minLegalMilestones));
  }
  if (input.tag) params.set("tag", input.tag);
  const qs = params.toString();
  return absoluteUrl(qs ? `/projects?${qs}` : "/projects");
}

function mapCategoryToPaymentOptionKey(
  category: string | undefined,
): ProjectPaymentOptionKey {
  if (category === "EARLY_PAYMENT") return "early_payment";
  if (category === "INSTALLMENT") return "installment";
  return "htls_loan";
}

function pickRecommendedScheme(
  policy: ProjectSalesPolicyVersion,
  recommendedCode: string | null,
  lowestPvCode: string | null,
) {
  const targetCode = recommendedCode ?? lowestPvCode;
  if (targetCode) {
    const found = policy.schemes.find((s) => s.code === targetCode);
    if (found) return found;
  }
  return policy.schemes[0] ?? null;
}

export function createPublicDiscoveryToolHandlers(): Record<
  PublicDiscoveryToolName,
  (args: unknown) => Promise<unknown>
> {
  return {
    search_projects: async (rawArgs) => {
      const input = rawArgs as SearchProjectsInput;
      const { projects: publishedProjects } = await getLlmsIndexData();
      const matched = publishedProjects.filter((project) =>
        matchesProjectQueryFilters(project, {
          search: input.search,
          area: input.area,
          productType: input.productType,
          budget: input.budget,
          minLegalMilestones: input.minLegalMilestones,
          tag: input.tag,
        }),
      );

      const limited = matched.slice(0, Math.min(input.limit, 12));
      const items = limited.map((project) => ({
        slug: project.slug,
        name: project.name,
        areaKey: project.areaKey ?? null,
        areaLabel:
          getHanoiAreaLabel(project.areaKey) ?? project.location ?? "Hà Nội",
        location: project.location ?? null,
        productType: project.productType,
        productTypeLabel: getProductTypeLabel(project.productType),
        salesStatus: project.salesStatus,
        salesStatusLabel: getSalesStatusLabel(project.salesStatus),
        handoverLabel: formatProjectHandoverLabel({
          handoverTime: project.handoverTime,
          salesStatus: project.salesStatus,
          legalDossier: project.legalDossier,
        }),
        priceRange: project.priceRange ?? null,
        priceAsOf: project.priceAsOf ?? null,
        legalStatus: project.legalStatus ?? null,
        legalProgress: formatLegalDossierProgressLabel(project.legalDossier),
        legalCheckedAt: project.legalCheckedAt ?? null,
        tags: project.tags ?? [],
        url: absoluteUrl(`/projects/${project.slug}`),
        markdownUrl: absoluteUrl(`/projects/${project.slug}.md`),
        financialLabUrl: absoluteUrl(
          `/projects/${project.slug}?tab=financial-lab`,
        ),
      }));

      return {
        totalMatched: matched.length,
        returnedCount: items.length,
        projects: items,
        source: {
          name: siteConfig.name,
          url: absoluteUrl("/projects"),
        },
        disclaimer: GEO_REFERENCE_DISCLAIMER,
        deepLinks: {
          explorerUrl: buildExplorerUrl(input),
        },
      };
    },

    get_project_dossier: async (rawArgs) => {
      const input = rawArgs as GetProjectDossierInput;
      const data = await getGeoProjectDataBySlug(input.slug);
      if (!data) {
        throw new ApiError("Không tìm thấy hồ sơ dự án công khai đạt chuẩn.", {
          status: 404,
          code: "PROJECT_NOT_FOUND",
        });
      }

      if (input.format === "markdown") {
        return {
          content: [
            {
              type: "text" as const,
              text: renderProjectMarkdown(data),
            },
          ],
        };
      }

      const { project } = data;
      const safePolicy = sanitizePublicSalesPolicy(data.activeSalesPolicy);
      const safeBlocks = (project.page?.blocks ?? []).filter(isProjectBlock);

      const pricingBlocks = safeBlocks.filter(
        (block): block is { id: string; type: "PRICING_TABLE"; data: PricingBlockData } =>
          block.type === "PRICING_TABLE",
      );
      const floorPlanBlocks = safeBlocks.filter(
        (block): block is { id: string; type: "FLOOR_PLAN"; data: FloorPlanBlockData } =>
          block.type === "FLOOR_PLAN",
      );
      const salesPolicyBlocks = safeBlocks.filter(
        (block): block is { id: string; type: "SALES_POLICY"; data: SalesPolicyBlockData } =>
          block.type === "SALES_POLICY",
      );

      const pricingTable = pricingBlocks.map((block) => ({
        heading: block.data.heading,
        subHeading: block.data.subHeading,
        vatNote: block.data.vatNote ?? null,
        priceList: block.data.priceList,
      }));

      const floorPlanUnits = floorPlanBlocks.flatMap((block) =>
        normalizeFloorPlanZones(block.data).flatMap((zone) =>
          zone.towers.flatMap((tower) =>
            tower.plans.map((plan) => ({
              zoneName: zone.name,
              towerName: tower.name,
              id: plan.id,
              title: plan.title,
              unitCode: plan.unitCode ?? null,
              unitType: plan.unitType ?? null,
              areaNet: plan.areaNet,
              areaGross: plan.areaGross,
              bedroom: plan.bedroom,
              bathroom: plan.bathroom,
              direction: plan.direction,
              estimatedPrice: plan.estimatedPrice ?? null,
              pricePerSqm: plan.pricePerSqm ?? null,
              estimatedRentMonthly: plan.estimatedRentMonthly ?? null,
            })),
          ),
        ),
      );

      const salesPolicyHighlights = salesPolicyBlocks.flatMap((block) =>
        block.data.policies.map((item) => ({
          title: item.title,
          description: item.description,
        })),
      );

      const webUrl = absoluteUrl(`/projects/${project.slug}`);
      const markdownUrl = absoluteUrl(`/projects/${project.slug}.md`);

      return {
        project: {
          slug: project.slug,
          name: project.name,
          description: project.description,
          areaKey: project.areaKey ?? null,
          areaLabel:
            getHanoiAreaLabel(project.areaKey) ?? project.location ?? "Hà Nội",
          location: project.location ?? null,
          productType: project.productType,
          productTypeLabel: getProductTypeLabel(project.productType),
          salesStatus: project.salesStatus,
          salesStatusLabel: getSalesStatusLabel(project.salesStatus),
          handoverLabel: formatProjectHandoverLabel({
            handoverTime: project.handoverTime,
            salesStatus: project.salesStatus,
            legalDossier: project.legalDossier,
          }),
          priceRange: project.priceRange ?? null,
          tags: project.tags ?? [],
          features: project.features ?? [],
        },
        legalDossier: normalizeLegalDossier(project.legalDossier),
        legalProgress: formatLegalDossierProgressLabel(project.legalDossier),
        legalStatus: project.legalStatus ?? null,
        pricingTable,
        floorPlanUnits,
        salesPolicyHighlights,
        activeSalesPolicy: safePolicy,
        analysis: project.analysis ?? null,
        faq: normalizeProjectFaq(project.analysis?.faq),
        expectedYield: project.expectedYield ?? null,
        yieldAssumptions: project.yieldAssumptions ?? null,
        analystName: project.analystName ?? null,
        reviewerName: project.reviewerName ?? null,
        commercialDisclosure: project.commercialDisclosure ?? null,
        dataAsOf: {
          priceAsOf: project.priceAsOf ?? null,
          legalCheckedAt: project.legalCheckedAt ?? null,
          legalSourceUrl: project.legalSourceUrl ?? null,
          policyVersionCode: safePolicy?.versionCode ?? null,
          effectiveFrom: safePolicy?.effectiveFrom ?? null,
          effectiveTo: safePolicy?.effectiveTo ?? null,
        },
        source: {
          name: siteConfig.name,
          url: webUrl,
        },
        disclaimer: GEO_REFERENCE_DISCLAIMER,
        deepLinks: {
          webUrl,
          markdownUrl,
          financialLabUrl: absoluteUrl(
            `/projects/${project.slug}?tab=financial-lab`,
          ),
          compareUrl: absoluteUrl(buildCompareProjectsHref([project.slug])),
        },
      };
    },

    compare_projects: async (rawArgs) => {
      const input = rawArgs as CompareProjectsInput;
      const normalizedSlugs = normalizeCompareSlugs(input.slugs);
      if (normalizedSlugs.length < 2) {
        throw new ApiError("Cần ít nhất 2 dự án khác nhau để so sánh.", {
          status: 400,
          code: "COMPARE_MIN_PROJECTS",
        });
      }

      const loaded = await Promise.all(
        normalizedSlugs.map(async (slug) => ({
          slug,
          data: await getGeoProjectDataBySlug(slug),
        })),
      );

      const skippedSlugs: string[] = [];
      const matchedItems = [];
      for (const entry of loaded) {
        if (!entry.data) {
          skippedSlugs.push(entry.slug);
          continue;
        }
        const safePolicy = sanitizePublicSalesPolicy(
          entry.data.activeSalesPolicy,
        );
        matchedItems.push(
          extractProjectComparisonMetrics(
            entry.data.project,
            safePolicy && entry.data.activeSalesPolicy
              ? entry.data.activeSalesPolicy
              : null,
          ),
        );
      }

      if (matchedItems.length === 0) {
        throw new ApiError("Không tìm thấy dự án công khai phù hợp để so sánh.", {
          status: 404,
          code: "PROJECTS_NOT_FOUND",
        });
      }

      const benchmark = computeComparisonBenchmark(matchedItems);
      const shouldCompareCashflow =
        input.paymentMode !== "none" && input.unitCategory !== "all";
      const cashflowNote =
        input.paymentMode !== "none" && input.unitCategory === "all"
          ? "Vui lòng chọn unitCategory cụ thể (1pn, 2pn, 3pn, 4pn_plus hoặc low_rise) để đối chiếu dòng tiền theo phương án thanh toán."
          : null;

      const cashflowBySlug = new Map<string, ProjectComparisonCashflowResult>();
      if (shouldCompareCashflow && input.unitCategory !== "all") {
        const cashflowEntries: Array<{
          slug: string;
          cashflow: ProjectComparisonCashflowResult;
        }> = [];
        for (const item of matchedItems) {
          const breakdown = item.unitBreakdowns[input.unitCategory];
          const cashflow = evaluateComparisonItemCashflow({
            policySource: item.cashflowPolicySource,
            selectableUnits: breakdown?.selectableUnits ?? [],
            representativeUnitId: breakdown?.representativeUnitId ?? null,
            fallbackTotalPriceMin: breakdown?.totalPriceRange?.min ?? null,
            paymentMode: input.paymentMode as Exclude<
              CompareProjectsInput["paymentMode"],
              "none"
            >,
          });
          cashflowBySlug.set(item.slug, cashflow);
          cashflowEntries.push({ slug: item.slug, cashflow });
        }

        const winners = computeCashflowWinners(
          cashflowEntries,
          input.paymentMode,
        );
        const matchedSlugs = matchedItems.map((item) => item.slug);
        return {
          unitCategory: input.unitCategory,
          paymentMode: input.paymentMode,
          projects: matchedItems.map((item) => {
            const unitBreakdown =
              input.unitCategory !== "all"
                ? (item.unitBreakdowns[input.unitCategory] ?? null)
                : null;
            return {
              slug: item.slug,
              name: item.name,
              location: item.location,
              productTypeLabel: item.productTypeLabel,
              salesStatusLabel: item.salesStatusLabel,
              handoverLabel: item.handoverLabel,
              priceRange: item.priceRange,
              priceAsOf: item.priceAsOf,
              referencePricePerSqm: item.referencePricePerSqm,
              pricePerSqmRange: item.pricePerSqmRange,
              legalStatus: item.legalStatus,
              legalCheckedAt: item.legalCheckedAt,
              legalVerifiedCount: item.legalVerifiedCount,
              legalApplicableCount: item.legalApplicableCount,
              legalCompletionPercent: item.legalCompletionPercent,
              salesPolicySummary: item.salesPolicySummary,
              unitBreakdown,
              cashflow: cashflowBySlug.get(item.slug) ?? null,
              url: absoluteUrl(`/projects/${item.slug}`),
            };
          }),
          benchmark,
          cashflowWinners: winners,
          cashflowNote,
          skippedSlugs,
          source: {
            name: siteConfig.name,
            url: absoluteUrl("/projects/compare"),
          },
          disclaimer: GEO_REFERENCE_DISCLAIMER,
          deepLinks: {
            compareUrl: absoluteUrl(
              buildCompareProjectsHref(
                matchedSlugs,
                input.unitCategory,
                input.paymentMode,
              ),
            ),
          },
        };
      }

      const matchedSlugs = matchedItems.map((item) => item.slug);
      return {
        unitCategory: input.unitCategory,
        paymentMode: input.paymentMode,
        projects: matchedItems.map((item) => ({
          slug: item.slug,
          name: item.name,
          location: item.location,
          productTypeLabel: item.productTypeLabel,
          salesStatusLabel: item.salesStatusLabel,
          handoverLabel: item.handoverLabel,
          priceRange: item.priceRange,
          priceAsOf: item.priceAsOf,
          referencePricePerSqm: item.referencePricePerSqm,
          pricePerSqmRange: item.pricePerSqmRange,
          legalStatus: item.legalStatus,
          legalCheckedAt: item.legalCheckedAt,
          legalVerifiedCount: item.legalVerifiedCount,
          legalApplicableCount: item.legalApplicableCount,
          legalCompletionPercent: item.legalCompletionPercent,
          salesPolicySummary: item.salesPolicySummary,
          unitBreakdown:
            input.unitCategory !== "all"
              ? (item.unitBreakdowns[input.unitCategory] ?? null)
              : null,
          cashflow: null,
          url: absoluteUrl(`/projects/${item.slug}`),
        })),
        benchmark,
        cashflowWinners: null,
        cashflowNote,
        skippedSlugs,
        source: {
          name: siteConfig.name,
          url: absoluteUrl("/projects/compare"),
        },
        disclaimer: GEO_REFERENCE_DISCLAIMER,
        deepLinks: {
          compareUrl: absoluteUrl(
            buildCompareProjectsHref(
              matchedSlugs,
              input.unitCategory,
              input.paymentMode,
            ),
          ),
        },
      };
    },

    search_insights: async (rawArgs) => {
      const input = rawArgs as SearchInsightsInput;
      if (input.slug) {
        const article = await getGeoArticleDataBySlug(input.slug);
        if (!article) {
          throw new ApiError(
            "Không tìm thấy bài viết chuyên sâu công khai đạt chuẩn.",
            {
              status: 404,
              code: "ARTICLE_NOT_FOUND",
            },
          );
        }

        const normalizedContent = normalizeArticleContentForGeo(article.content);
        const truncated = normalizedContent.length > MAX_LLMS_FULL_ARTICLE_CHARS;
        const content = truncated
          ? `${normalizedContent.slice(0, MAX_LLMS_FULL_ARTICLE_CHARS).trimEnd()}\n\n[Nội dung được rút gọn — đọc toàn văn tại ${absoluteUrl(`/expert-insights/${article.slug}.md`)}]`
          : normalizedContent;
        const webUrl = absoluteUrl(`/expert-insights/${article.slug}`);
        const markdownUrl = absoluteUrl(`/expert-insights/${article.slug}.md`);

        return {
          mode: "detail" as const,
          slug: article.slug,
          ...article.metadata,
          content,
          truncated,
          url: webUrl,
          markdownUrl,
          source: {
            name: siteConfig.name,
            url: webUrl,
          },
          disclaimer: GEO_REFERENCE_DISCLAIMER,
        };
      }

      const { articles: publishedArticles } = await getLlmsIndexData();
      const needle = input.search ? normalizeVietnameseText(input.search) : "";
      const matched = publishedArticles.filter((article) => {
        if (input.category && article.category !== input.category) {
          return false;
        }
        if (needle) {
          const haystack = normalizeVietnameseText(
            `${article.title} ${article.excerpt} ${article.summary} ${article.category}`,
          );
          if (!haystack.includes(needle)) return false;
        }
        return true;
      });

      const limited = matched.slice(0, Math.min(input.limit, 12));
      return {
        mode: "list" as const,
        totalMatched: matched.length,
        returnedCount: limited.length,
        articles: limited.map((article) => ({
          slug: article.slug,
          title: article.title,
          category: article.category,
          date: article.date,
          updated: article.updated ?? null,
          readTime: article.readTime,
          author: article.author ?? null,
          reviewer: article.reviewer ?? null,
          excerpt: article.excerpt,
          url: absoluteUrl(`/expert-insights/${article.slug}`),
          markdownUrl: absoluteUrl(`/expert-insights/${article.slug}.md`),
        })),
        source: {
          name: siteConfig.name,
          url: absoluteUrl("/expert-insights"),
        },
        disclaimer: GEO_REFERENCE_DISCLAIMER,
        deepLinks: {
          insightsUrl: absoluteUrl("/expert-insights"),
        },
      };
    },

    simulate_project_payment_options: async (rawArgs) => {
      const input = rawArgs as SimulateProjectPaymentOptionsInput;
      const data = await getGeoProjectDataBySlug(input.projectSlug);
      if (!data) {
        throw new ApiError("Không tìm thấy hồ sơ dự án công khai đạt chuẩn.", {
          status: 404,
          code: "PROJECT_NOT_FOUND",
        });
      }

      const { project } = data;
      const safeBlocks = (project.page?.blocks ?? []).filter(isProjectBlock);
      const financialLabBlock = safeBlocks.find(
        (block): block is { id: string; type: "FINANCIAL_LAB"; data: FinancialLabBlockData } =>
          block.type === "FINANCIAL_LAB",
      );

      let policySource: "ACTIVE_POLICY" | "FINANCIAL_LAB" | null = null;
      let resolvedPolicy: ProjectSalesPolicyVersion | null = null;
      let policyNotice: string | null = null;

      if (
        data.activeSalesPolicy &&
        data.activeSalesPolicy.status === "ACTIVE" &&
        data.activeSalesPolicy.schemes.length > 0
      ) {
        policySource = "ACTIVE_POLICY";
        resolvedPolicy = data.activeSalesPolicy;
      } else if (financialLabBlock?.data.paymentOptions) {
        try {
          const legacyPolicy = buildLegacySalesPolicyFromFinancialLab(
            financialLabBlock.data,
          );
          if (legacyPolicy.schemes.length > 0) {
            policySource = "FINANCIAL_LAB";
            resolvedPolicy = legacyPolicy;
            policyNotice =
              "Ước tính sơ bộ dựa trên thông số Financial Lab của dự án, không phải Chính sách bán hàng chính thức đang hiệu lực.";
          }
        } catch {
          resolvedPolicy = null;
        }
      }

      if (!resolvedPolicy || !policySource) {
        throw new ApiError(
          "Dự án chưa có Chính sách bán hàng đang hiệu lực hoặc dữ liệu Financial Lab để mô phỏng.",
          {
            status: 404,
            code: "PROJECT_POLICY_UNAVAILABLE",
          },
        );
      }

      const fallbackMinPrice =
        project.minPriceBillion && project.minPriceBillion > 0
          ? Math.round(project.minPriceBillion * 1_000_000_000)
          : null;
      const listedPriceWithVat =
        input.listedPriceWithVat ??
        resolvedPolicy.defaultParams?.defaultPropertyPrice ??
        financialLabBlock?.data.defaultPropertyPrice ??
        fallbackMinPrice;

      if (
        typeof listedPriceWithVat !== "number" ||
        !Number.isFinite(listedPriceWithVat) ||
        listedPriceWithVat <= 0
      ) {
        throw new ApiError(
          "Vui lòng cung cấp listedPriceWithVat (VND) để mô phỏng phương án thanh toán.",
          {
            status: 400,
            code: "LISTED_PRICE_REQUIRED",
          },
        );
      }

      const defaultOpportunityRate =
        input.opportunityRatePercent ??
        resolvedPolicy.defaultParams?.defaultOpportunityRatePercent ??
        6;
      const defaultMonthlyRent =
        input.monthlyRent ??
        resolvedPolicy.defaultParams?.defaultMonthlyRent ??
        financialLabBlock?.data.defaultMonthlyRent ??
        0;

      const comparison = comparePolicySchemes({
        schemes: resolvedPolicy.schemes,
        listedPriceWithVat,
        unitType: input.unitType,
        opportunityRatePercent: defaultOpportunityRate,
        selectedLtvPercent: input.selectedLtvPercent,
        monthlyRent: defaultMonthlyRent,
        opexPercent: input.opexPercent,
        maxEquityBudget: input.maxEquityBudget,
        maxMonthlyPaymentBudget: input.maxMonthlyPaymentBudget,
        loanEvaluationMode: input.loanEvaluationMode,
      });

      const chosenScheme = pickRecommendedScheme(
        resolvedPolicy,
        comparison.recommendedFeasibleSchemeCode,
        comparison.lowestPvSchemeCode,
      );
      const earlyScheme = resolvedPolicy.schemes.find(
        (s) => s.category === "EARLY_PAYMENT",
      );
      const earlyDiscountPercent =
        earlyScheme?.discounts
          .filter((d) => d.kind === "PERCENT" && Number.isFinite(d.value))
          .reduce((sum, d) => sum + Math.max(0, d.value), 0) ??
        financialLabBlock?.data.paymentOptions.earlyDiscountPercent ??
        0;
      const loanScheme =
        chosenScheme?.loanConfig
          ? chosenScheme
          : resolvedPolicy.schemes.find((s) => s.loanConfig !== null);
      const loanCfg = loanScheme?.loanConfig ?? null;

      const projectUrl = absoluteUrl(`/projects/${project.slug}`);
      const financialLabUrl = absoluteUrl(
        buildFinancialLabSharePath(`/projects/${project.slug}`, {
          propertyPrice: listedPriceWithVat,
          monthlyRent: defaultMonthlyRent,
          ltvPercent:
            input.selectedLtvPercent ??
            loanCfg?.maxLtvPercent ??
            financialLabBlock?.data.paymentOptions.maxLtvPercent ??
            70,
          gracePeriodMonths:
            loanCfg?.htlsMonths ??
            financialLabBlock?.data.paymentOptions.gracePeriodMonths ??
            24,
          floatingInterestRate:
            loanCfg?.floatingInterestRate ??
            financialLabBlock?.data.paymentOptions.floatingInterestRate ??
            11,
          loanTermYears:
            loanCfg?.loanTermYears ??
            financialLabBlock?.data.paymentOptions.loanTermYears ??
            20,
          earlyDiscountPercent,
          operatingCostPercent: input.opexPercent,
          selectedOption: mapCategoryToPaymentOptionKey(chosenScheme?.category),
          ...(policySource === "ACTIVE_POLICY"
            ? { policyVersion: resolvedPolicy.versionCode }
            : {}),
          ...(chosenScheme ? { schemeCode: chosenScheme.code } : {}),
          opportunityRatePercent: comparison.opportunityRatePercent,
          loanEvaluationMode: input.loanEvaluationMode,
          ...(input.maxEquityBudget !== undefined
            ? { maxEquityBudget: input.maxEquityBudget }
            : {}),
          ...(input.maxMonthlyPaymentBudget !== undefined
            ? { maxMonthlyPaymentBudget: input.maxMonthlyPaymentBudget }
            : {}),
        }),
      );

      return {
        project: {
          slug: project.slug,
          name: project.name,
        },
        policySource,
        policyNotice,
        policyVersionCode: resolvedPolicy.versionCode,
        policyTitle: resolvedPolicy.title,
        dataAsOf: {
          priceAsOf: project.priceAsOf ?? null,
          legalCheckedAt: project.legalCheckedAt ?? null,
          legalSourceUrl: project.legalSourceUrl ?? null,
          policyVersionCode: resolvedPolicy.versionCode,
          effectiveFrom: resolvedPolicy.effectiveFrom ?? null,
          effectiveTo: resolvedPolicy.effectiveTo ?? null,
        },
        listedPriceWithVat,
        opportunityRatePercent: comparison.opportunityRatePercent,
        lowestPvSchemeCode: comparison.lowestPvSchemeCode,
        recommendedFeasibleSchemeCode: comparison.recommendedFeasibleSchemeCode,
        rankedFeasibleSchemeCodes: comparison.rankedFeasibleSchemeCodes,
        breakEvenBaselineSchemeCode: comparison.breakEvenBaselineSchemeCode,
        breakEvenRates: comparison.breakEvenRates,
        schemes: comparison.schemes.map((scheme) => ({
          schemeCode: scheme.schemeCode,
          schemeName: scheme.schemeName,
          category: scheme.category,
          isEligible: scheme.isEligible,
          ineligibleReason: scheme.ineligibleReason,
          isFeasible: scheme.isFeasible,
          infeasibleReasons: scheme.infeasibleReasons,
          pricing: {
            effectivePriceBeforeVat: scheme.pricing.effectivePriceBeforeVat,
            effectivePriceWithVat: scheme.pricing.effectivePriceWithVat,
            totalDiscountWithVat: scheme.pricing.totalDiscountWithVat,
            kpbtAmount: scheme.pricing.kpbtAmount,
            totalPayableWithKpbt: scheme.pricing.totalPayableWithKpbt,
          },
          totalBuyerEquity: scheme.totalBuyerEquity,
          equityRequiredUntilContract:
            scheme.equityRequiredUntilContract ?? null,
          equityRequiredUntilHandover: scheme.equityRequiredUntilHandover,
          pvCost: Math.round(scheme.pvCost),
          loan: scheme.loan
            ? {
                totalLoanAmount: Math.round(scheme.loan.totalLoanAmount),
                htlsMonths: scheme.loan.htlsMonths,
                htlsRate: scheme.loan.htlsRate,
                promoMonthlyPayment: Math.round(
                  scheme.loan.promoMonthlyPayment,
                ),
                postGraceMonthlyPayment: Math.round(
                  scheme.loan.postGraceBase.monthlyPayment,
                ),
                stressPlus2MonthlyPayment: Math.round(
                  scheme.loan.postGracePlus2.monthlyPayment,
                ),
              }
            : null,
        })),
        source: {
          name: siteConfig.name,
          url: projectUrl,
        },
        disclaimer: GEO_REFERENCE_DISCLAIMER,
        deepLinks: {
          projectUrl,
          financialLabUrl,
        },
      };
    },
  };
}
