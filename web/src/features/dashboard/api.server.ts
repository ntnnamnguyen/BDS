import "server-only";

import {
  adminDashboardSummarySchema,
  type AdminDashboardSummary,
} from "@/features/dashboard/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { withMockFallback } from "@/lib/mock-fallback.server";
import { MOCK_ADMIN_LEADS } from "@/lib/mocks/leads";
import { MOCK_MEDIA_ITEMS } from "@/lib/mocks/media";
import { MOCK_PROJECTS } from "@/lib/mocks/projects";
import { getDashboardSummary } from "@/server/dashboard/dashboard.service";

function summarizeWatchlistDemand() {
  const watchlistLeads = MOCK_ADMIN_LEADS.filter(
    (lead) => (lead.intent ?? "CONSULTATION") === "WATCHLIST",
  );
  const demandMap = new Map<
    string,
    {
      projectId: string;
      projectName: string;
      projectSlug: string;
      subscriberCount: number;
    }
  >();

  for (const lead of watchlistLeads) {
    if (!lead.project) continue;
    const existing = demandMap.get(lead.project.id);
    if (existing) {
      existing.subscriberCount += 1;
    } else {
      demandMap.set(lead.project.id, {
        projectId: lead.project.id,
        projectName: lead.project.name,
        projectSlug: lead.project.slug,
        subscriberCount: 1,
      });
    }
  }

  return {
    watchlistCount: watchlistLeads.length,
    watchlistDemand: Array.from(demandMap.values()).sort(
      (a, b) => b.subscriberCount - a.subscriberCount,
    ),
  };
}

function getMockDashboardSummary(): AdminDashboardSummary {
  const totalBytes = MOCK_MEDIA_ITEMS.reduce(
    (sum, item) => sum + (item.size ?? 0),
    0,
  );
  const { watchlistCount, watchlistDemand } = summarizeWatchlistDemand();

  return {
    projects: {
      total: MOCK_PROJECTS.length,
      draft: MOCK_PROJECTS.filter((p) => p.publicationStatus === "DRAFT").length,
      published: MOCK_PROJECTS.filter(
        (p) => p.publicationStatus === "PUBLISHED",
      ).length,
      archived: MOCK_PROJECTS.filter((p) => p.publicationStatus === "ARCHIVED")
        .length,
    },
    leads: {
      total: MOCK_ADMIN_LEADS.length,
      newCount: MOCK_ADMIN_LEADS.filter((l) => l.status === "NEW").length,
      contactedCount: MOCK_ADMIN_LEADS.filter((l) => l.status === "CONTACTED")
        .length,
      followingCount: MOCK_ADMIN_LEADS.filter((l) => l.status === "FOLLOWING")
        .length,
      closedCount: MOCK_ADMIN_LEADS.filter((l) => l.status === "CLOSED").length,
      cancelledCount: MOCK_ADMIN_LEADS.filter((l) => l.status === "CANCELLED")
        .length,
      recent7Days: MOCK_ADMIN_LEADS.length,
      watchlistCount,
    },
    watchlistDemand,
    media: {
      totalItems: MOCK_MEDIA_ITEMS.length,
      totalBytes,
      deleteFailedCount: 0,
      pendingReconciliations: 0,
    },
    recentProjects: MOCK_PROJECTS.slice(0, 5).map((p) => ({
      id: p.id,
      name: p.name,
      slug: p.slug,
      publicationStatus: p.publicationStatus,
      updatedAt: p.updatedAt ?? new Date().toISOString(),
    })),
    recentLeads: MOCK_ADMIN_LEADS.slice(0, 5).map((l) => ({
      id: l.id,
      fullName: l.fullName,
      status: l.status,
      createdAt: l.createdAt,
      project: l.project ? { name: l.project.name } : null,
    })),
  };
}

function buildMockDashboardResult() {
  return {
    summary: getMockDashboardSummary(),
    usingMock: true,
  };
}

export async function getAdminDashboardSummary(): Promise<{
  summary: AdminDashboardSummary;
  usingMock: boolean;
}> {
  await requireAdminPermission("dashboard:read");

  return withMockFallback(async () => {
    const summary = await getDashboardSummary();
    if (
      isApiMockFallbackEnabled() &&
      summary.projects.total === 0 &&
      summary.leads.total === 0 &&
      summary.media.totalItems === 0
    ) {
      return buildMockDashboardResult();
    }
    return {
      summary: adminDashboardSummarySchema.parse(summary),
      usingMock: false,
    };
  }, buildMockDashboardResult);
}
