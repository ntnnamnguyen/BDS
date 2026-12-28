import "server-only";

import {
  comparePolicySchemes,
  evaluatePaymentScheme,
} from "@/features/investment/policy-engine";
import {
  cloneProjectSalesPolicyInputSchema,
  createProjectSalesPolicyDraftInputSchema,
  paymentSchemeSchema,
  updateProjectSalesPolicyDraftInputSchema,
} from "@/features/investment/policy-schema";
import {
  getProjectCompletenessIssues,
  getProjectPublishReadinessIssues,
} from "@/features/projects/completeness";
import { formatLegalDossierProgressLabel } from "@/features/projects/legal-dossier";
import {
  projectBlocksSchema,
  projectSummarySchema,
  updateProjectMetadataInputSchema,
  type ProjectSummary,
} from "@/features/projects/schemas";
import { ApiError } from "@/lib/api/errors";
import {
  assertDraftOnlyStatus,
  assertNoForbiddenProjectBlocksOrSvg,
} from "@/lib/mcp/internal-guards";
import {
  checkProjectCompletenessInputSchema,
  createProjectDraftInputSchema,
  createSalesPolicyDraftInputSchema,
  getProjectDossierInputSchema,
  listProjectSalesPoliciesInputSchema,
  listProjectsInputSchema,
  updateProjectDraftInputSchema,
  updateSalesPolicyDraftInputSchema,
  validateSalesPolicyMathInputSchema,
} from "@/lib/mcp/internal-tool-schemas";
import type { AdminActorProfile } from "@/lib/rbac";
import { getPrisma } from "@/server/db/prisma";
import {
  findAdminProjectById,
  findAdminProjects,
} from "@/server/projects/projects.queries";
import {
  createProject,
  updateProjectEditor,
} from "@/server/projects/projects.mutations";
import {
  cloneProjectSalesPolicy,
  createProjectSalesPolicyDraft,
  listProjectSalesPolicies,
  updateProjectSalesPolicyDraft,
} from "@/server/projects/sales-policy.service";

export interface InternalMcpContext {
  actor: AdminActorProfile;
}

const DEFAULT_CANDIDATE_SUMMARY: ProjectSummary = {
  id: "candidate",
  name: "",
  slug: "",
  description: null,
  thumbnailUrl: null,
  publicationStatus: "DRAFT",
  contentVersion: 1,
  productType: "APARTMENT",
  salesStatus: "COMING_SOON",
  location: null,
  areaKey: null,
  priceRange: null,
  minPriceBillion: null,
  maxPriceBillion: null,
  photoTakenAt: null,
  legalStatus: null,
  legalSourceUrl: null,
  legalCheckedAt: null,
  legalDossier: null,
  priceAsOf: null,
  expectedYield: null,
  yieldAssumptions: null,
  analystName: null,
  reviewerName: null,
  commercialDisclosure: null,
  imageRightsConfirmed: false,
  features: [],
  tags: [],
  analysis: null,
  featured: false,
  sortOrder: 0,
  seoTitle: null,
  seoDescription: null,
  publishedAt: null,
  updatedAt: undefined,
};

export function createProjectToolHandlers(): Record<
  string,
  (args: unknown, context: InternalMcpContext) => Promise<unknown>
> {
  return {
    list_projects: async (rawArgs) => {
      const input = listProjectsInputSchema.parse(rawArgs);
      return findAdminProjects({
        publicationStatus: input.publicationStatus,
        completeness: input.completeness,
        search: input.search,
        area: input.area,
        productType: input.productType,
        page: input.page,
        limit: input.limit,
      });
    },

    get_project_dossier: async (rawArgs) => {
      const input = getProjectDossierInputSchema.parse(rawArgs);
      const [project, salesPolicies] = await Promise.all([
        findAdminProjectById(input.projectId),
        listProjectSalesPolicies(input.projectId),
      ]);
      const completenessIssues =
        project.publicationStatus === "PUBLISHED"
          ? getProjectCompletenessIssues(project)
          : getProjectPublishReadinessIssues(project);
      return {
        project,
        versions: {
          projectContentVersion: project.contentVersion ?? 1,
          pageVersion: project.page?.version ?? 1,
        },
        completeness: {
          complete: completenessIssues.length === 0,
          issues: completenessIssues,
          legalProgress: formatLegalDossierProgressLabel(project.legalDossier),
        },
        salesPolicies,
        adminEditUrl: `/admin/projects/${project.id}/edit`,
      };
    },

    check_project_completeness: async (rawArgs) => {
      const input = checkProjectCompletenessInputSchema.parse(rawArgs);
      const candidate: ProjectSummary = input.projectId
        ? await findAdminProjectById(input.projectId)
        : projectSummarySchema.parse({
            ...DEFAULT_CANDIDATE_SUMMARY,
            ...input.candidate,
          });
      const issues =
        candidate.publicationStatus === "PUBLISHED"
          ? getProjectCompletenessIssues(candidate)
          : getProjectPublishReadinessIssues(candidate);
      return {
        complete: issues.length === 0,
        issues,
        legalProgress: formatLegalDossierProgressLabel(candidate.legalDossier),
      };
    },

    create_project_draft: async (rawArgs, context) => {
      const input = createProjectDraftInputSchema.parse(rawArgs);
      const project = await createProject({ name: input.name }, context.actor);
      return {
        project,
        adminEditUrl: `/admin/projects/${project.id}/edit`,
      };
    },

    update_project_draft: async (rawArgs, context) => {
      const input = updateProjectDraftInputSchema.parse(rawArgs);
      const current = await findAdminProjectById(input.projectId);
      assertDraftOnlyStatus(current.publicationStatus, "dự án");

      const nextMetadata = input.metadata
        ? updateProjectMetadataInputSchema.parse(input.metadata)
        : undefined;
      const nextBlocksRaw =
        input.blocks !== undefined ? input.blocks : (current.page?.blocks ?? []);

      assertNoForbiddenProjectBlocksOrSvg(
        nextBlocksRaw,
        nextMetadata as Record<string, unknown> | undefined,
      );

      const validatedBlocks = projectBlocksSchema.parse(nextBlocksRaw);
      const updated = await updateProjectEditor(
        input.projectId,
        {
          expectedProjectVersion: input.expectedProjectVersion,
          expectedPageVersion: input.expectedPageVersion,
          blocks: validatedBlocks,
          metadata: nextMetadata,
          requestedPublicationAction: "NONE",
        },
        context.actor,
      );
      const completenessIssues = getProjectPublishReadinessIssues(updated);

      return {
        project: updated,
        completenessIssues,
        adminEditUrl: `/admin/projects/${updated.id}/edit`,
      };
    },

    list_project_sales_policies: async (rawArgs) => {
      const input = listProjectSalesPoliciesInputSchema.parse(rawArgs);
      const policies = await listProjectSalesPolicies(input.projectId);
      return { projectId: input.projectId, count: policies.length, policies };
    },

    validate_sales_policy_math: async (rawArgs) => {
      const input = validateSalesPolicyMathInputSchema.parse(rawArgs);
      const schemes = paymentSchemeSchema.array().min(1).max(20).parse(input.schemes);

      const percentChecks = schemes.map((scheme) => {
        const buyerPercentSum = scheme.installments.reduce(
          (sum, row) => sum + row.buyerPercent,
          0,
        );
        const bankPercentSum = scheme.installments.reduce(
          (sum, row) => sum + row.bankPercent,
          0,
        );
        const totalPercent = Number((buyerPercentSum + bankPercentSum).toFixed(4));
        const hasPercentMismatch = Math.abs(totalPercent - 100) > 0.01;
        return {
          schemeCode: scheme.code,
          schemeName: scheme.name,
          buyerPercentSum: Number(buyerPercentSum.toFixed(4)),
          bankPercentSum: Number(bankPercentSum.toFixed(4)),
          totalPercent,
          hasPercentMismatch,
          kpbtMarkedInstallments: scheme.installments
            .filter((row) => row.includeKpbt)
            .map((row) => row.order),
        };
      });

      const warnings = percentChecks
        .filter((check) => check.hasPercentMismatch)
        .map(
          (check) =>
            `Phương án '${check.schemeCode}' có tổng buyerPercent + bankPercent = ${check.totalPercent}% (khác 100%; lưu ý không cộng 2% KPBT vào tổng 100%).`,
        );

      const evaluated = schemes.map((scheme) =>
        evaluatePaymentScheme({
          scheme,
          listedPriceWithVat: input.listedPriceWithVat,
          unitType: input.unitType ?? null,
          opportunityRatePercent: input.opportunityRatePercent,
          referenceDate: input.referenceDate ?? null,
        }),
      );
      const comparison = comparePolicySchemes({
        schemes,
        listedPriceWithVat: input.listedPriceWithVat,
        unitType: input.unitType ?? null,
        opportunityRatePercent: input.opportunityRatePercent,
        referenceDate: input.referenceDate ?? null,
      });

      return {
        allInstallmentsSumTo100: warnings.length === 0,
        warnings,
        percentChecks,
        opportunityRatePercent: comparison.opportunityRatePercent,
        lowestPvSchemeCode: comparison.lowestPvSchemeCode,
        recommendedFeasibleSchemeCode: comparison.recommendedFeasibleSchemeCode,
        breakEvenRates: comparison.breakEvenRates,
        schemes: evaluated.map((item) => ({
          schemeCode: item.schemeCode,
          schemeName: item.schemeName,
          category: item.category,
          isEligible: item.isEligible,
          isFeasible: item.isFeasible,
          infeasibleReasons: item.infeasibleReasons,
          netPriceBeforeVat: item.pricing.effectivePriceBeforeVat,
          netPriceWithVat: item.pricing.effectivePriceWithVat,
          kpbtAmount: item.pricing.kpbtAmount,
          totalDiscountAmount: item.pricing.totalDiscountWithVat,
          totalPayableWithKpbt: item.pricing.totalPayableWithKpbt,
          equityRequiredUntilHandover: item.equityRequiredUntilHandover,
          totalBuyerEquity: item.totalBuyerEquity,
          pvCost: item.pvCost,
          loanAmount: item.loan?.totalLoanAmount ?? 0,
          monthlyPaymentDuringHtls: item.loan?.promoMonthlyPayment ?? 0,
          monthlyPaymentAfterHtls: item.loan?.postGraceBase.monthlyPayment ?? 0,
        })),
      };
    },

    create_sales_policy_draft: async (rawArgs, context) => {
      const input = createSalesPolicyDraftInputSchema.parse(rawArgs);
      const project = await findAdminProjectById(input.projectId);
      if (project.publicationStatus === "ARCHIVED") {
        throw new ApiError(
          "Không được tạo CSBH nháp trên dự án đang ở trạng thái ARCHIVED.",
          { status: 403, code: "MCP_DRAFT_ONLY_VIOLATION" },
        );
      }

      if (input.cloneFromPolicyId) {
        const sourcePolicy = await getPrisma().projectSalesPolicy.findUnique({
          where: { id: input.cloneFromPolicyId },
          select: { id: true, projectId: true },
        });
        if (!sourcePolicy) {
          throw new ApiError("Không tìm thấy phiên bản CSBH nguồn để nhân bản.", {
            status: 404,
            code: "SALES_POLICY_NOT_FOUND",
          });
        }
        if (sourcePolicy.projectId !== input.projectId) {
          throw new ApiError(
            "Phiên bản CSBH nguồn không thuộc dự án đã chọn.",
            {
              status: 400,
              code: "SALES_POLICY_PROJECT_MISMATCH",
              details: {
                sourcePolicyId: sourcePolicy.id,
                sourceProjectId: sourcePolicy.projectId,
                targetProjectId: input.projectId,
              },
            },
          );
        }

        const cloneInput = cloneProjectSalesPolicyInputSchema.parse({
          versionCode: input.versionCode,
          title: input.title,
          note: input.note,
        });
        const result = await cloneProjectSalesPolicy(
          input.cloneFromPolicyId,
          cloneInput,
          context.actor,
        );
        return {
          ...result,
          adminEditUrl: `/admin/projects/${project.id}/edit`,
        };
      }

      if (!input.schemes || input.schemes.length === 0) {
        throw new ApiError(
          "Bắt buộc truyền 'schemes' khi tạo CSBH nháp mới (hoặc truyền 'cloneFromPolicyId').",
          { status: 400, code: "MCP_INVALID_ARGUMENTS" },
        );
      }

      const createInput = createProjectSalesPolicyDraftInputSchema.parse({
        projectId: input.projectId,
        versionCode: input.versionCode,
        title: input.title,
        effectiveFrom: input.effectiveFrom,
        effectiveTo: input.effectiveTo,
        sourceDocumentUrl: input.sourceDocumentUrl,
        sourceDocumentName: input.sourceDocumentName,
        note: input.note,
        schemes: input.schemes,
        defaultParams: input.defaultParams,
      });

      const result = await createProjectSalesPolicyDraft(
        createInput,
        context.actor,
      );
      return {
        ...result,
        adminEditUrl: `/admin/projects/${project.id}/edit`,
      };
    },

    update_sales_policy_draft: async (rawArgs, context) => {
      const input = updateSalesPolicyDraftInputSchema.parse(rawArgs);
      const updatePayload = updateProjectSalesPolicyDraftInputSchema.parse({
        versionCode: input.versionCode,
        title: input.title,
        effectiveFrom: input.effectiveFrom,
        effectiveTo: input.effectiveTo,
        sourceDocumentUrl: input.sourceDocumentUrl,
        sourceDocumentName: input.sourceDocumentName,
        note: input.note,
        schemes: input.schemes,
        defaultParams: input.defaultParams,
      });

      const result = await updateProjectSalesPolicyDraft(
        input.policyId,
        updatePayload,
        context.actor,
      );
      return {
        ...result,
        adminEditUrl: `/admin/projects/${result.policy.projectId}/edit`,
      };
    },
  };
}
