import "server-only";

import { buildLegacySalesPolicyFromFinancialLab } from "@/features/investment/policy-engine";
import {
  paymentSchemeSchema,
  type PaymentScheme,
  type SalesPolicyStatus,
} from "@/features/investment/policy-schema";
import {
  financialLabBlockDataSchema,
  projectBlocksSchema,
} from "@/features/projects/schemas";
import { getPrisma } from "@/server/db/prisma";

export interface QuotePolicyOption {
  id: string | null;
  versionCode: string;
  title: string;
  status: SalesPolicyStatus;
  isLegacy: boolean;
  defaultOpportunityRatePercent: number;
  defaultReferenceDate: string | null;
  schemes: PaymentScheme[];
}

export interface QuoteProjectOption {
  id: string;
  name: string;
  slug: string;
  defaultPropertyPrice: number | null;
  policies: QuotePolicyOption[];
}

const POLICY_STATUS_RANK: Record<SalesPolicyStatus, number> = {
  ACTIVE: 0,
  DRAFT: 1,
  ARCHIVED: 2,
};

function parseDefaultParams(raw: unknown): {
  defaultOpportunityRatePercent: number;
  defaultReferenceDate: string | null;
} {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) {
    return { defaultOpportunityRatePercent: 6, defaultReferenceDate: null };
  }
  const obj = raw as Record<string, unknown>;
  const rate =
    typeof obj.defaultOpportunityRatePercent === "number" &&
    Number.isFinite(obj.defaultOpportunityRatePercent)
      ? obj.defaultOpportunityRatePercent
      : 6;
  const refDate =
    typeof obj.defaultReferenceDate === "string" &&
    /^\d{4}-\d{2}-\d{2}$/.test(obj.defaultReferenceDate)
      ? obj.defaultReferenceDate
      : null;
  return {
    defaultOpportunityRatePercent: rate,
    defaultReferenceDate: refDate,
  };
}

function buildLegacyOptionFromBlocks(rawBlocks: unknown): {
  legacyPolicy: QuotePolicyOption;
  defaultPropertyPrice: number | null;
} {
  const parsedBlocks = projectBlocksSchema.safeParse(rawBlocks ?? []);
  const financialBlock = parsedBlocks.success
    ? parsedBlocks.data.find((block) => block.type === "FINANCIAL_LAB")
    : undefined;
  const legacyData = financialBlock
    ? financialBlock.data
    : financialLabBlockDataSchema.parse({});
  const legacy = buildLegacySalesPolicyFromFinancialLab(legacyData);
  const rawPrice = legacyData.defaultPropertyPrice;
  const defaultPropertyPrice =
    typeof rawPrice === "number" && Number.isFinite(rawPrice) && rawPrice > 0
      ? rawPrice
      : null;

  return {
    defaultPropertyPrice,
    legacyPolicy: {
      id: null,
      versionCode: legacy.versionCode,
      title: legacy.title,
      status: legacy.status,
      isLegacy: true,
      defaultOpportunityRatePercent:
        legacy.defaultParams?.defaultOpportunityRatePercent ?? 6,
      defaultReferenceDate: legacy.defaultParams?.defaultReferenceDate ?? null,
      schemes: legacy.schemes,
    },
  };
}

/**
 * Loads projects and their selectable sales policy versions (ordered ACTIVE -> DRAFT -> ARCHIVED)
 * plus a legacy FINANCIAL_LAB fallback matching createProjectQuoteSnapshot in SPEC 2A.
 */
export async function loadAdminQuoteProjectOptions(): Promise<
  QuoteProjectOption[]
> {
  const prisma = getPrisma();
  const projects = await prisma.project.findMany({
    select: {
      id: true,
      name: true,
      slug: true,
      page: { select: { blocks: true } },
      salesPolicies: {
        select: {
          id: true,
          versionCode: true,
          title: true,
          status: true,
          schemes: true,
          defaultParams: true,
          updatedAt: true,
        },
        orderBy: [{ updatedAt: "desc" }],
      },
    },
    orderBy: [{ name: "asc" }],
  });

  return projects.map((project) => {
    const { legacyPolicy, defaultPropertyPrice } = buildLegacyOptionFromBlocks(
      project.page?.blocks,
    );

    const parsedPolicies: QuotePolicyOption[] = [];
    for (const row of project.salesPolicies) {
      const parsedSchemes = paymentSchemeSchema.array().safeParse(row.schemes);
      if (!parsedSchemes.success || parsedSchemes.data.length === 0) {
        continue;
      }
      const status: SalesPolicyStatus =
        row.status === "ACTIVE" ||
        row.status === "DRAFT" ||
        row.status === "ARCHIVED"
          ? row.status
          : "DRAFT";
      const defaults = parseDefaultParams(row.defaultParams);
      parsedPolicies.push({
        id: row.id,
        versionCode: row.versionCode,
        title: row.title,
        status,
        isLegacy: false,
        defaultOpportunityRatePercent: defaults.defaultOpportunityRatePercent,
        defaultReferenceDate: defaults.defaultReferenceDate,
        schemes: parsedSchemes.data,
      });
    }

    parsedPolicies.sort(
      (a, b) => POLICY_STATUS_RANK[a.status] - POLICY_STATUS_RANK[b.status],
    );

    const hasActivePolicy = parsedPolicies.some(
      (policy) => policy.status === "ACTIVE",
    );
    const policies = hasActivePolicy
      ? parsedPolicies
      : [legacyPolicy, ...parsedPolicies];

    return {
      id: project.id,
      name: project.name,
      slug: project.slug,
      defaultPropertyPrice,
      policies,
    };
  });
}
