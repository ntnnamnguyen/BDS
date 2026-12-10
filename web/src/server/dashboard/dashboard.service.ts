import "server-only";

import type { AdminDashboardSummary } from "@/features/dashboard/schemas";
import {
  LeadStatus,
  MediaStatus,
  PublicationStatus,
} from "@/generated/prisma/client";
import { getPrisma } from "@/server/db/prisma";

export async function getDashboardSummary(): Promise<AdminDashboardSummary> {
  const prisma = getPrisma();
  const sevenDaysAgo = new Date(Date.now() - 7 * 24 * 60 * 60 * 1000);

  const [
    projectGroups,
    leadGroups,
    recentLeads7Days,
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

  const projectCounts = {
    total: 0,
    draft: 0,
    published: 0,
    archived: 0,
  };
  for (const row of projectGroups) {
    const count =
      (typeof row._count === "object" && row._count ? row._count._all : 0) ?? 0;
    projectCounts.total += count;
    if (row.publicationStatus === PublicationStatus.DRAFT) {
      projectCounts.draft = count;
    } else if (row.publicationStatus === PublicationStatus.PUBLISHED) {
      projectCounts.published = count;
    } else if (row.publicationStatus === PublicationStatus.ARCHIVED) {
      projectCounts.archived = count;
    }
  }

  const leadCounts = {
    total: 0,
    newCount: 0,
    contactedCount: 0,
    followingCount: 0,
    closedCount: 0,
    cancelledCount: 0,
    recent7Days: recentLeads7Days,
  };
  for (const row of leadGroups) {
    const count =
      (typeof row._count === "object" && row._count ? row._count._all : 0) ?? 0;
    leadCounts.total += count;
    if (row.status === LeadStatus.NEW) leadCounts.newCount = count;
    else if (row.status === LeadStatus.CONTACTED) {
      leadCounts.contactedCount = count;
    } else if (row.status === LeadStatus.FOLLOWING) {
      leadCounts.followingCount = count;
    } else if (row.status === LeadStatus.CLOSED) {
      leadCounts.closedCount = count;
    } else if (row.status === LeadStatus.CANCELLED) {
      leadCounts.cancelledCount = count;
    }
  }

  return {
    projects: projectCounts,
    leads: leadCounts,
    media: {
      totalItems:
        (typeof mediaStats._count === "object" && mediaStats._count
          ? mediaStats._count._all
          : 0) ?? 0,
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
