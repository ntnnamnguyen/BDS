import { z } from "zod";
import { isoDateTimeSchema } from "@/lib/api/schemas";

export const adminDashboardSummarySchema = z.object({
  projects: z.object({
    total: z.number().int().nonnegative(),
    draft: z.number().int().nonnegative(),
    published: z.number().int().nonnegative(),
    archived: z.number().int().nonnegative(),
  }),
  leads: z.object({
    total: z.number().int().nonnegative(),
    newCount: z.number().int().nonnegative(),
    contactedCount: z.number().int().nonnegative(),
    followingCount: z.number().int().nonnegative(),
    closedCount: z.number().int().nonnegative(),
    cancelledCount: z.number().int().nonnegative(),
    recent7Days: z.number().int().nonnegative(),
    watchlistCount: z.number().int().nonnegative().default(0),
  }),
  watchlistDemand: z
    .array(
      z.object({
        projectId: z.string().uuid(),
        projectName: z.string(),
        projectSlug: z.string(),
        subscriberCount: z.number().int().nonnegative(),
      }),
    )
    .default([]),
  media: z.object({
    totalItems: z.number().int().nonnegative(),
    totalBytes: z.number().int().nonnegative(),
    deleteFailedCount: z.number().int().nonnegative(),
    pendingReconciliations: z.number().int().nonnegative(),
  }),
  recentProjects: z.array(
    z.object({
      id: z.string().uuid(),
      name: z.string(),
      slug: z.string(),
      publicationStatus: z.string(),
      updatedAt: isoDateTimeSchema,
    }),
  ),
  recentLeads: z.array(
    z.object({
      id: z.string().uuid(),
      fullName: z.string(),
      status: z.string(),
      createdAt: isoDateTimeSchema,
      project: z.object({ name: z.string() }).nullable().optional(),
    }),
  ),
});

export type AdminDashboardSummary = z.output<typeof adminDashboardSummarySchema>;
