import "server-only";

import { cache } from "react";

import {
  buildResolvedSiteContact,
  type ResolvedSiteContact,
} from "@/config/site";
import {
  siteContactSettingsInputSchema,
  type AdminSiteContactSettings,
  type SiteContactSettingsInput,
} from "@/features/site-contact/schemas";
import type { AdminActorProfile } from "@/lib/rbac";
import { recordAudit } from "@/server/audit/audit.service";
import { getPrisma } from "@/server/db/prisma";
import { toDiagnosticDatabaseError } from "@/server/db/prisma-errors";

const SITE_CONTACT_SINGLETON_ID = "default";

function serializeAdminSettings(
  row: {
    phoneDisplay: string;
    email: string | null;
    zaloUrl: string | null;
    facebookUrl: string | null;
    updatedByName: string | null;
    updatedAt: Date;
  } | null,
): AdminSiteContactSettings {
  if (!row) {
    const fallback = buildResolvedSiteContact();
    return {
      phoneDisplay: fallback.phoneDisplay,
      email: fallback.email,
      zaloUrl: fallback.zaloUrl,
      facebookUrl: fallback.facebookUrl,
      updatedByName: null,
      updatedAt: null,
    };
  }

  return {
    phoneDisplay: row.phoneDisplay,
    email: row.email,
    zaloUrl: row.zaloUrl,
    facebookUrl: row.facebookUrl,
    updatedByName: row.updatedByName,
    updatedAt: row.updatedAt.toISOString(),
  };
}

/**
 * Reads public contact channels from Cloudflare D1, falling back cleanly
 * to `siteConfig` defaults during static builds or before migration `0012`.
 * Memoized per SSR request via React `cache()`.
 */
export const getPublicSiteContact = cache(
  async (): Promise<ResolvedSiteContact> => {
    try {
      const prisma = getPrisma();
      const row = await prisma.siteContactSetting.findUnique({
        where: { id: SITE_CONTACT_SINGLETON_ID },
        select: {
          phoneDisplay: true,
          email: true,
          zaloUrl: true,
          facebookUrl: true,
        },
      });
      if (!row) {
        return buildResolvedSiteContact();
      }
      return buildResolvedSiteContact({
        phoneDisplay: row.phoneDisplay,
        email: row.email,
        zaloUrl: row.zaloUrl,
        facebookUrl: row.facebookUrl,
      });
    } catch {
      return buildResolvedSiteContact();
    }
  },
);

export async function readAdminSiteContact(): Promise<AdminSiteContactSettings> {
  try {
    const prisma = getPrisma();
    const row = await prisma.siteContactSetting.findUnique({
      where: { id: SITE_CONTACT_SINGLETON_ID },
    });
    return serializeAdminSettings(row);
  } catch (error: unknown) {
    const dbError = toDiagnosticDatabaseError(error);
    if (dbError) throw dbError;
    throw error;
  }
}

export async function updateSiteContactSettings(
  input: SiteContactSettingsInput,
  actor: AdminActorProfile,
): Promise<AdminSiteContactSettings> {
  const parsed = siteContactSettingsInputSchema.parse(input);
  const prisma = getPrisma();

  let beforeState: AdminSiteContactSettings | null = null;
  try {
    const existing = await prisma.siteContactSetting.findUnique({
      where: { id: SITE_CONTACT_SINGLETON_ID },
    });
    beforeState = serializeAdminSettings(existing);
  } catch {
    beforeState = null;
  }

  try {
    const saved = await prisma.siteContactSetting.upsert({
      where: { id: SITE_CONTACT_SINGLETON_ID },
      create: {
        id: SITE_CONTACT_SINGLETON_ID,
        phoneDisplay: parsed.phoneDisplay,
        email: parsed.email,
        zaloUrl: parsed.zaloUrl,
        facebookUrl: parsed.facebookUrl,
        updatedById: actor.id,
        updatedByName: actor.name,
      },
      update: {
        phoneDisplay: parsed.phoneDisplay,
        email: parsed.email,
        zaloUrl: parsed.zaloUrl,
        facebookUrl: parsed.facebookUrl,
        updatedById: actor.id,
        updatedByName: actor.name,
      },
    });

    const serialized = serializeAdminSettings(saved);
    await recordAudit({
      actor,
      action: "site_contact.update",
      entityType: "SiteContactSettings",
      entityId: SITE_CONTACT_SINGLETON_ID,
      beforeState,
      afterState: serialized,
    });
    return serialized;
  } catch (error: unknown) {
    const dbError = toDiagnosticDatabaseError(error);
    if (dbError) throw dbError;
    throw error;
  }
}
