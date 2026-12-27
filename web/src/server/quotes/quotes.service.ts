import "server-only";

import type {
  Prisma,
  ProjectQuoteSnapshot as PrismaQuoteSnapshot,
} from "@/generated/prisma/client";
import {
  buildLegacySalesPolicyFromFinancialLab,
  evaluatePaymentScheme,
} from "@/features/investment/policy-engine";
import {
  paymentSchemeSchema,
  type PaymentScheme,
  type ProjectSalesPolicyVersion,
} from "@/features/investment/policy-schema";
import {
  financialLabBlockDataSchema,
  projectBlocksSchema,
} from "@/features/projects/schemas";
import {
  adminQuoteSnapshotSchema,
  createQuoteSnapshotInputSchema,
  evaluatedPaymentSchemeSchema,
  generateQuoteShortCode as generateShortCodeFromBytes,
  listAdminQuoteSnapshotsQuerySchema,
  quoteShortCodeSchema,
  toPublicQuoteSnapshot,
  type AdminQuoteSnapshot,
  type CreateQuoteSnapshotInput,
  type ListAdminQuoteSnapshotsQuery,
  type PublicQuoteSnapshot,
  type QuoteLoanEvaluationMode,
} from "@/features/quotes/schemas";
import { ApiError, parseOptionalApiDate } from "@/lib/api/errors";
import { buildPaginationMeta } from "@/lib/api/pagination";
import type { AdminActorProfile } from "@/lib/rbac";
import { recordAudit } from "@/server/audit/audit.service";
import { getPrisma } from "@/server/db/prisma";
import {
  isPrismaUniqueConstraintError,
  toDiagnosticDatabaseError,
} from "@/server/db/prisma-errors";
import { getActiveProjectSalesPolicy } from "@/server/projects/sales-policy.service";

const ENTITY_TYPE = "ProjectQuoteSnapshot";

export type QuoteSnapshotWithProject = PrismaQuoteSnapshot & {
  project: { name: string; slug: string };
};

export interface QuoteSnapshotMutationResult {
  quote: AdminQuoteSnapshot;
  projectSlug: string;
}

export type PublicQuoteLookupResult =
  | { state: "NOT_FOUND" }
  | { state: "REVOKED" }
  | { state: "EXPIRED" }
  | {
      state: "ACTIVE";
      quote: PublicQuoteSnapshot;
      latestActivePolicy: ProjectSalesPolicyVersion | null;
      hasNewerActivePolicy: boolean;
    };

/**
 * Generates an unambiguous 12-character short code using Cloudflare Workers Web Crypto.
 */
export function generateQuoteShortCode(): string {
  return generateShortCodeFromBytes((size) =>
    crypto.getRandomValues(new Uint8Array(size)),
  );
}

function serializeAdminQuote(
  row: QuoteSnapshotWithProject,
): AdminQuoteSnapshot {
  const frozenScheme = paymentSchemeSchema.parse(row.frozenSchemeJson);
  const computedSnapshot = evaluatedPaymentSchemeSchema.parse(
    row.computedSnapshotJson,
  );
  const loanEvaluationMode: QuoteLoanEvaluationMode =
    row.loanEvaluationMode === "FULL_TERM" ? "FULL_TERM" : "EARLY_PAYOFF";

  return adminQuoteSnapshotSchema.parse({
    id: row.id,
    shortCode: row.shortCode,
    projectId: row.projectId,
    projectName: row.project.name,
    projectSlug: row.project.slug,
    policyVersionId: row.policyVersionId,
    policyVersionCode: row.policyVersionCode,
    policyTitle: row.policyTitle,
    status: row.status,
    customerName: row.customerName,
    unitCode: row.unitCode,
    unitType: row.unitType,
    areaNetSqm: row.areaNetSqm,
    listedPriceWithVat: row.listedPriceWithVat,
    priceBeforeVatOverride: row.priceBeforeVatOverride,
    selectedSchemeCode: row.selectedSchemeCode,
    selectedLtvPercent: row.selectedLtvPercent,
    opportunityRatePercent: row.opportunityRatePercent,
    floatingInterestRateOverride: row.floatingInterestRateOverride,
    loanTermYearsOverride: row.loanTermYearsOverride,
    loanEvaluationMode,
    referenceDate: row.referenceDate,
    advisorNote: row.advisorNote,
    internalNote: row.internalNote,
    frozenScheme,
    computedSnapshot,
    expiresAt: row.expiresAt ? row.expiresAt.toISOString() : null,
    revokedAt: row.revokedAt ? row.revokedAt.toISOString() : null,
    createdById: row.createdById,
    createdByName: row.createdByName,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  });
}

function summarizeQuoteForAudit(quote: AdminQuoteSnapshot) {
  return {
    id: quote.id,
    shortCode: quote.shortCode,
    projectId: quote.projectId,
    policyVersionCode: quote.policyVersionCode,
    status: quote.status,
    unitCode: quote.unitCode,
    selectedSchemeCode: quote.selectedSchemeCode,
    customerName: quote.customerName,
    internalNote: quote.internalNote,
    listedPriceWithVat: quote.listedPriceWithVat,
    effectivePriceWithVat: quote.computedSnapshot.pricing.effectivePriceWithVat,
    expiresAt: quote.expiresAt,
    revokedAt: quote.revokedAt,
  };
}

function resolveLegacyPolicyFromBlocks(
  rawBlocks: Prisma.JsonValue | null | undefined,
): ProjectSalesPolicyVersion {
  const parsedBlocks = projectBlocksSchema.safeParse(rawBlocks ?? []);
  const financialBlock = parsedBlocks.success
    ? parsedBlocks.data.find((block) => block.type === "FINANCIAL_LAB")
    : undefined;
  const legacyData = financialBlock
    ? financialBlock.data
    : financialLabBlockDataSchema.parse({});
  return buildLegacySalesPolicyFromFinancialLab(legacyData);
}

/**
 * Recomputes the pricing, schedule, loan stress test, and PV_cost server-side
 * and stores an immutable frozen quote snapshot in D1.
 */
const DATE_ONLY_EXPIRY_RE = /^\d{4}-\d{2}-\d{2}$/;

function normalizeQuoteExpiresAtInput(raw: string | null | undefined): string | null | undefined {
  if (raw === undefined || raw === null) return raw;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  if (DATE_ONLY_EXPIRY_RE.test(trimmed)) {
    return `${trimmed}T23:59:59.999+07:00`;
  }
  return trimmed;
}

export async function createProjectQuoteSnapshot(
  rawInput: CreateQuoteSnapshotInput,
  actor: AdminActorProfile,
): Promise<QuoteSnapshotMutationResult> {
  const input = createQuoteSnapshotInputSchema.parse(rawInput);
  const prisma = getPrisma();

  const project = await prisma.project.findUnique({
    where: { id: input.projectId },
    select: {
      id: true,
      name: true,
      slug: true,
      page: { select: { blocks: true } },
    },
  });
  if (!project) {
    throw new ApiError("Không tìm thấy dự án để tạo phiếu tính giá.", {
      status: 404,
      code: "PROJECT_NOT_FOUND",
    });
  }

  let policyVersionId: string | null = null;
  let policyVersionCode: string;
  let policyTitle: string;
  let schemes: PaymentScheme[];

  if (input.policyVersionId) {
    const requestedPolicy = await prisma.projectSalesPolicy.findFirst({
      where: { id: input.policyVersionId, projectId: project.id },
    });
    if (!requestedPolicy) {
      throw new ApiError("Không tìm thấy phiên bản CSBH đã chọn.", {
        status: 404,
        code: "SALES_POLICY_NOT_FOUND",
      });
    }
    policyVersionId = requestedPolicy.id;
    policyVersionCode = requestedPolicy.versionCode;
    policyTitle = requestedPolicy.title;
    schemes = paymentSchemeSchema.array().parse(requestedPolicy.schemes);
  } else {
    const activePolicy = await getActiveProjectSalesPolicy(project.id);
    if (activePolicy) {
      policyVersionId = activePolicy.id;
      policyVersionCode = activePolicy.versionCode;
      policyTitle = activePolicy.title;
      schemes = activePolicy.schemes;
    } else {
      const legacy = resolveLegacyPolicyFromBlocks(project.page?.blocks);
      policyVersionId = null;
      policyVersionCode = legacy.versionCode;
      policyTitle = legacy.title;
      schemes = legacy.schemes;
    }
  }

  const baseScheme = schemes.find(
    (scheme) => scheme.code === input.selectedSchemeCode,
  );
  if (!baseScheme) {
    throw new ApiError(
      `Phương án thanh toán '${input.selectedSchemeCode}' không tồn tại trong CSBH '${policyVersionCode}'.`,
      { status: 400, code: "QUOTE_SCHEME_NOT_FOUND" },
    );
  }

  const frozenScheme: PaymentScheme = baseScheme.loanConfig
    ? {
        ...baseScheme,
        loanConfig: {
          ...baseScheme.loanConfig,
          floatingInterestRate:
            input.floatingInterestRateOverride ??
            baseScheme.loanConfig.floatingInterestRate,
          loanTermYears:
            input.loanTermYearsOverride ?? baseScheme.loanConfig.loanTermYears,
        },
      }
    : { ...baseScheme };

  const computedSnapshot = evaluatePaymentScheme({
    scheme: frozenScheme,
    listedPriceWithVat: input.listedPriceWithVat,
    priceBeforeVatOverride: input.priceBeforeVatOverride,
    unitType: input.unitType || null,
    selectedLtvPercent: input.selectedLtvPercent,
    opportunityRatePercent: input.opportunityRatePercent,
    loanEvaluationMode: input.loanEvaluationMode,
    referenceDate: input.referenceDate,
  });

  const expiresAt = parseOptionalApiDate(
    normalizeQuoteExpiresAtInput(input.expiresAt),
    {
      code: "QUOTE_EXPIRES_AT_INVALID",
      messagePrefix: "Định dạng ngày hết hạn không hợp lệ",
    },
  );
  let created: QuoteSnapshotWithProject | null = null;
  let lastError: unknown;

  for (let attempt = 0; attempt < 3; attempt++) {
    const shortCode = generateQuoteShortCode();
    try {
      created = await prisma.projectQuoteSnapshot.create({
        data: {
          shortCode,
          projectId: project.id,
          policyVersionId,
          policyVersionCode,
          policyTitle,
          status: "ACTIVE",
          customerName: input.customerName || null,
          unitCode: input.unitCode,
          unitType: input.unitType || null,
          areaNetSqm: input.areaNetSqm ?? null,
          listedPriceWithVat: input.listedPriceWithVat,
          priceBeforeVatOverride: input.priceBeforeVatOverride ?? null,
          selectedSchemeCode: frozenScheme.code,
          selectedLtvPercent: input.selectedLtvPercent ?? null,
          opportunityRatePercent: input.opportunityRatePercent,
          floatingInterestRateOverride:
            input.floatingInterestRateOverride ?? null,
          loanTermYearsOverride: input.loanTermYearsOverride ?? null,
          loanEvaluationMode: input.loanEvaluationMode,
          referenceDate: input.referenceDate ?? null,
          advisorNote: input.advisorNote || null,
          internalNote: input.internalNote || null,
          frozenSchemeJson: frozenScheme as unknown as Prisma.InputJsonValue,
          computedSnapshotJson:
            computedSnapshot as unknown as Prisma.InputJsonValue,
          expiresAt,
          createdById: actor.id,
          createdByName: actor.name,
        },
        include: { project: { select: { name: true, slug: true } } },
      });
      break;
    } catch (error: unknown) {
      const dbError = toDiagnosticDatabaseError(error);
      if (dbError) throw dbError;
      lastError = error;
      if (!isPrismaUniqueConstraintError(error)) {
        throw error;
      }
    }
  }

  if (!created) {
    throw (
      lastError ??
      new ApiError("Không thể sinh mã phiếu tính giá duy nhất. Vui lòng thử lại.", {
        status: 500,
        code: "QUOTE_SHORT_CODE_COLLISION",
      })
    );
  }

  const serialized = serializeAdminQuote(created);
  await recordAudit({
    actor,
    action: "quote_snapshot.create",
    entityType: ENTITY_TYPE,
    entityId: serialized.id,
    afterState: summarizeQuoteForAudit(serialized),
  });

  return { quote: serialized, projectSlug: project.slug };
}

/**
 * Looks up a public quote snapshot by shortCode.
 * Never returns pricing or customer data when the quote is REVOKED or EXPIRED.
 */
export async function getPublicQuoteSnapshotByShortCode(
  rawShortCode: string,
): Promise<PublicQuoteLookupResult> {
  const parsed = quoteShortCodeSchema.safeParse(rawShortCode);
  if (!parsed.success) {
    return { state: "NOT_FOUND" };
  }

  const prisma = getPrisma();
  const row = await prisma.projectQuoteSnapshot.findUnique({
    where: { shortCode: parsed.data },
    include: { project: { select: { name: true, slug: true } } },
  });
  if (!row) {
    return { state: "NOT_FOUND" };
  }

  if (row.status === "REVOKED") {
    return { state: "REVOKED" };
  }

  if (row.expiresAt && row.expiresAt.getTime() < Date.now()) {
    return { state: "EXPIRED" };
  }

  const latestActivePolicy = await getActiveProjectSalesPolicy(row.projectId);
  const hasNewerActivePolicy = Boolean(
    latestActivePolicy &&
      ((row.policyVersionId && latestActivePolicy.id !== row.policyVersionId) ||
        latestActivePolicy.versionCode !== row.policyVersionCode),
  );

  return {
    state: "ACTIVE",
    quote: toPublicQuoteSnapshot(serializeAdminQuote(row)),
    latestActivePolicy,
    hasNewerActivePolicy,
  };
}

export async function listAdminQuoteSnapshots(
  rawQuery: ListAdminQuoteSnapshotsQuery = {},
) {
  const query = listAdminQuoteSnapshotsQuerySchema.parse(rawQuery);
  const prisma = getPrisma();
  const search = query.search?.trim();
  const where: Prisma.ProjectQuoteSnapshotWhereInput = {
    ...(query.projectId ? { projectId: query.projectId } : {}),
    ...(query.status ? { status: query.status } : {}),
    ...(search
      ? {
          OR: [
            { shortCode: { contains: search } },
            { unitCode: { contains: search } },
            { customerName: { contains: search } },
            { policyTitle: { contains: search } },
          ],
        }
      : {}),
  };

  const skip = (query.page - 1) * query.limit;
  const [rows, total] = await Promise.all([
    prisma.projectQuoteSnapshot.findMany({
      where,
      include: { project: { select: { name: true, slug: true } } },
      orderBy: [{ createdAt: "desc" }],
      skip,
      take: query.limit,
    }),
    prisma.projectQuoteSnapshot.count({ where }),
  ]);

  return {
    data: rows.map(serializeAdminQuote),
    meta: buildPaginationMeta(query.page, query.limit, total),
  };
}

export async function getAdminQuoteSnapshotById(
  id: string,
): Promise<AdminQuoteSnapshot | null> {
  const prisma = getPrisma();
  const row = await prisma.projectQuoteSnapshot.findUnique({
    where: { id },
    include: { project: { select: { name: true, slug: true } } },
  });
  return row ? serializeAdminQuote(row) : null;
}

export async function revokeProjectQuoteSnapshot(
  id: string,
  actor: AdminActorProfile,
): Promise<QuoteSnapshotMutationResult> {
  const prisma = getPrisma();
  const existing = await prisma.projectQuoteSnapshot.findUnique({
    where: { id },
    include: { project: { select: { name: true, slug: true } } },
  });
  if (!existing) {
    throw new ApiError("Không tìm thấy phiếu tính giá.", {
      status: 404,
      code: "QUOTE_NOT_FOUND",
    });
  }

  const beforeState = summarizeQuoteForAudit(serializeAdminQuote(existing));
  const updated = await prisma.projectQuoteSnapshot.update({
    where: { id },
    data: {
      status: "REVOKED",
      revokedAt: new Date(),
    },
    include: { project: { select: { name: true, slug: true } } },
  });

  const serialized = serializeAdminQuote(updated);
  await recordAudit({
    actor,
    action: "quote_snapshot.revoke",
    entityType: ENTITY_TYPE,
    entityId: serialized.id,
    beforeState,
    afterState: summarizeQuoteForAudit(serialized),
  });

  return { quote: serialized, projectSlug: updated.project.slug };
}

export async function restoreProjectQuoteSnapshot(
  id: string,
  actor: AdminActorProfile,
): Promise<QuoteSnapshotMutationResult> {
  const prisma = getPrisma();
  const existing = await prisma.projectQuoteSnapshot.findUnique({
    where: { id },
    include: { project: { select: { name: true, slug: true } } },
  });
  if (!existing) {
    throw new ApiError("Không tìm thấy phiếu tính giá.", {
      status: 404,
      code: "QUOTE_NOT_FOUND",
    });
  }

  const beforeState = summarizeQuoteForAudit(serializeAdminQuote(existing));
  const shouldClearPastExpiry = Boolean(
    existing.expiresAt && existing.expiresAt.getTime() < Date.now(),
  );
  const updated = await prisma.projectQuoteSnapshot.update({
    where: { id },
    data: {
      status: "ACTIVE",
      revokedAt: null,
      ...(shouldClearPastExpiry ? { expiresAt: null } : {}),
    },
    include: { project: { select: { name: true, slug: true } } },
  });

  const serialized = serializeAdminQuote(updated);
  await recordAudit({
    actor,
    action: "quote_snapshot.restore",
    entityType: ENTITY_TYPE,
    entityId: serialized.id,
    beforeState,
    afterState: summarizeQuoteForAudit(serialized),
  });

  return { quote: serialized, projectSlug: updated.project.slug };
}

export async function deleteRevokedQuoteSnapshot(
  id: string,
  actor: AdminActorProfile,
): Promise<{ id: string; shortCode: string; projectSlug: string }> {
  const prisma = getPrisma();
  const existing = await prisma.projectQuoteSnapshot.findUnique({
    where: { id },
    include: { project: { select: { name: true, slug: true } } },
  });
  if (!existing) {
    throw new ApiError("Không tìm thấy phiếu tính giá.", {
      status: 404,
      code: "QUOTE_NOT_FOUND",
    });
  }
  if (existing.status !== "REVOKED") {
    throw new ApiError(
      "Chỉ được xóa vĩnh viễn phiếu tính giá đã thu hồi (REVOKED).",
      { status: 409, code: "QUOTE_DELETE_FORBIDDEN" },
    );
  }

  const beforeState = summarizeQuoteForAudit(serializeAdminQuote(existing));
  await prisma.projectQuoteSnapshot.delete({ where: { id } });

  await recordAudit({
    actor,
    action: "quote_snapshot.delete_revoked",
    entityType: ENTITY_TYPE,
    entityId: existing.id,
    beforeState,
  });

  return {
    id: existing.id,
    shortCode: existing.shortCode,
    projectSlug: existing.project.slug,
  };
}
