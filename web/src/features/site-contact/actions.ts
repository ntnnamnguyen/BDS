"use server";

import { revalidatePath } from "next/cache";

import {
  siteContactSettingsInputSchema,
  type AdminSiteContactSettings,
  type SiteContactSettingsInput,
} from "@/features/site-contact/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { runActionResult } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { updateSiteContactSettings } from "@/server/site/contact-settings.service";

export type UpdateSiteContactActionResult =
  | { success: true; settings: AdminSiteContactSettings }
  | { success: false; error: string };

export async function updateSiteContactSettingsAction(
  input: SiteContactSettingsInput,
): Promise<UpdateSiteContactActionResult> {
  return runActionResult<UpdateSiteContactActionResult>(async () => {
    const actor = await requireAdminPermission("site_contact:manage");
    const parsed = siteContactSettingsInputSchema.safeParse(input);
    if (!parsed.success) {
      return {
        success: false,
        error:
          parsed.error.issues[0]?.message ||
          "Thông tin liên hệ chưa hợp lệ, vui lòng kiểm tra lại.",
      };
    }

    if (isApiMockFallbackEnabled()) {
      return {
        success: true,
        settings: {
          phoneDisplay: parsed.data.phoneDisplay,
          email: parsed.data.email,
          zaloUrl: parsed.data.zaloUrl,
          facebookUrl: parsed.data.facebookUrl,
          updatedByName: actor.name,
          updatedAt: new Date().toISOString(),
        },
      };
    }

    const updated = await updateSiteContactSettings(parsed.data, actor);
    revalidatePath("/", "layout");
    revalidatePath("/");
    revalidatePath("/about");
    revalidatePath("/contact");
    revalidatePath("/admin/contact-settings");

    return {
      success: true,
      settings: updated,
    };
  }, "Không thể cập nhật thông tin liên hệ.");
}
