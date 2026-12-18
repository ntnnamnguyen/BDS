import "server-only";

import type { AdminDashboardSummary } from "@/features/dashboard/schemas";
import {
  LeadIntent,
  LeadStatus,
  MediaStatus,
  PublicationStatus,
} from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/prisma";

function readCountAll(countObj: unknown): number {
  if (typeof countObj === "object" && countObj !== null && "_all" in countObj) {
    const val = (countObj as { _all?: unknown })._all;
    return typeof val === "number" ? val : 0;
  }
  return 0;
}

function aggregateProjectCounts(
  projectGroups: Array<{ publicationStatus: PublicationStatus; _count: unknown }>,
) {
  const counts = { total: 0, draft: 0, published: 0, archived: 0 };
  const statusFieldMap: Record<PublicationStatus, keyof typeof counts> = {
    [PublicationStatus.DRAFT]: "draft",
    [PublicationStatus.PUBLISHED]: "published",
    [PublicationStatus.ARCHIVED]: "archived",
  };

  for (const row of projectGroups) {
    const count = readCountAll(row._count);
    counts.total += count;
    const field = statusFieldMap[row.publicationStatus];
    if (field) counts[field] = count;
  }

  return counts;
}

function aggregateLeadCounts(
  leadGroups: Array<{ status: LeadStatus; _count: unknown }>,
  recent7Days: number,
  watchlistCount: number,
) {
  const counts = {
    total: 0,
    newCount: 0,
    contactedCount: 0,
    followingCount: 0,
    closedCount: 0,
    cancelledCount: 0,
    recent7Days,
    watchlistCount,
  };

  const statusFieldMap: Record<
    LeadStatus,
    "newCount" | "contactedCount" | "followingCount" | "closedCount" | "cancelledCount"
  > = {
    [LeadStatus.NEW]: "newCount",
    [LeadStatus.CONTACTED]: "contactedCount",
    [LeadStatus.FOLLOWING]: "followingCount",
    [LeadStatus.CLOSED]: "closedCount",
    [LeadStatus.CANCELLED]: "cancelledCount",
  };

  for (const row of leadGroups) {
    const count = readCountAll(row._count);
    counts.total += count;
    const field = statusFieldMap[row.status];
    if (field) counts[field] = count;
  }

  return counts;
}

async function buildWatchlistDemand(
  prisma: ReturnType<typeof getPrisma>,
  watchlistGroups: Array<{ projectId: string | null; _count: unknown }>,
) {
  const topGroups = watchlistGroups
    .filter((row): row is { projectId: string; _count: unknown } =>
      Boolean(row.projectId),
    )
    .map((row) => ({
      projectId: row.projectId,
      subscriberCount: readCountAll(row._count),
    }))
    .sort((a, b) => b.subscriberCount - a.subscriberCount)
    .slice(0, 5);

  if (topGroups.length === 0) return [];

  const projects = await prisma.project.findMany({
    where: { id: { in: topGroups.map((g) => g.projectId) } },
    select: { id: true, name: true, slug: true },
  });
  const projectMap = new Map(projects.map((p) => [p.id, p]));

  return topGroups
    .map((group) => {
      const project = projectMap.get(group.projectId);
      if (!project) return null;
      return {
        projectId: project.id,
        projectName: project.name,
        projectSlug: project.slug,
        subscriberCount: group.subscriberCount,
      };
    })
    .filter((item): item is NonNullable<typeof item> => item !== null);
}

export async function getDashboardSummary(): Promise<AdminDashboardSummary> {
  const prisma = getPrisma();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [
    projectGroups,
    leadGroups,
    recentLeads7Days,
    watchlistCount,
    watchlistGroups,
    mediaStats,
    deleteFailedCount,
    pendingReconciliations,
    recentProjects,
    recentLeads,
  ] = await Promise.all([
    prisma.project.groupBy({
      by: ["publicationStatus"],
      orderBy: { publicationStatus: "asc" },
      _count: { _all: true },
    }),
    prisma.lead.groupBy({
      by: ["status"],
      orderBy: { status: "asc" },
      _count: { _all: true },
    }),
    prisma.lead.count({
      where: { createdAt: { gte: sevenDaysAgo } },
    }),
    prisma.lead.count({
      where: { intent: LeadIntent.WATCHLIST },
    }),
    prisma.lead.groupBy({
      by: ["projectId"],
      where: { intent: LeadIntent.WATCHLIST, projectId: { not: null } },
      orderBy: { projectId: "asc" },
      _count: { _all: true },
    }),
    prisma.media.aggregate({
      _count: { _all: true },
      _sum: { size: true },
    }),
    prisma.media.count({
      where: { status: MediaStatus.DELETE_FAILED },
    }),
    prisma.mediaReconciliation.count({
      where: { status: { in: ["PENDING", "FAILED"] } },
    }),
    prisma.project.findMany({
      orderBy: { updatedAt: "desc" },
      take: 5,
      select: {
        id: true,
        name: true,
        slug: true,
        publicationStatus: true,
        updatedAt: true,
      },
    }),
    prisma.lead.findMany({
      orderBy: { createdAt: "desc" },
      take: 5,
      select: {
        id: true,
        fullName: true,
        status: true,
        createdAt: true,
        project: { select: { name: true } },
      },
    }),
  ]);

  const watchlistDemand = await buildWatchlistDemand(prisma, watchlistGroups);

  return {
    projects: aggregateProjectCounts(projectGroups),
    leads: aggregateLeadCounts(leadGroups, recentLeads7Days, watchlistCount),
    watchlistDemand,
    media: {
      totalItems: readCountAll(mediaStats._count),
      totalBytes: Number(mediaStats._sum.size ?? 0),
      deleteFailedCount,
      pendingReconciliations,
    },
    recentProjects: recentProjects.map((p) => ({
      ...p,
      updatedAt: p.updatedAt.toISOString(),
    })),
    recentLeads: recentLeads.map((l) => ({
      ...l,
      createdAt: l.createdAt.toISOString(),
    })),
  };
}
