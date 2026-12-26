import "server-only";

import { buildResolvedSiteContact } from "@/config/site";
import type { AdminSiteContactSettings } from "@/features/site-contact/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { withMockFallback } from "@/lib/mock-fallback.server";
import { readAdminSiteContact } from "@/server/site/contact-settings.service";

function getMockAdminContactSettings(): AdminSiteContactSettings {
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

export async function getAdminSiteContactSettings(): Promise<{
  settings: AdminSiteContactSettings;
  usingMock: boolean;
}> {
  await requireAdminPermission("site_contact:manage");

  return withMockFallback<{
    settings: AdminSiteContactSettings;
    usingMock: boolean;
  }>(
    async () => ({
      settings: await readAdminSiteContact(),
      usingMock: false,
    }),
    () => ({
      settings: getMockAdminContactSettings(),
      usingMock: true,
    }),
  );
}
