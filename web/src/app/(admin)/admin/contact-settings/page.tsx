import { ShieldCheck } from "lucide-react";

import { ContactSettingsClient } from "@/app/(admin)/admin/contact-settings/_components/ContactSettingsClient";
import { AdminErrorAlert } from "@/components/admin/AdminErrorAlert";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { getAdminSiteContactSettings } from "@/features/site-contact/api.server";
import type { AdminSiteContactSettings } from "@/features/site-contact/schemas";
import { getApiErrorMessage } from "@/lib/api/errors";
import { requireAdminPermission } from "@/lib/admin-access.server";

export const dynamic = "force-dynamic";

export default async function AdminContactSettingsPage() {
  await requireAdminPermission("site_contact:manage");

  let settings: AdminSiteContactSettings | null = null;
  let usingMock = false;
  let backendError: string | null = null;

  try {
    const result = await getAdminSiteContactSettings();
    settings = result.settings;
    usingMock = result.usingMock;
  } catch (error) {
    backendError = getApiErrorMessage(error);
  }

  return (
    <div className="max-w-3xl space-y-6">
      <AdminPageHeader
        title="Thông tin liên hệ công khai"
        description="Đồng bộ Hotline, Email, Zalo và Facebook lên Footer, /about và /contact trên toàn hệ thống."
        usingMock={usingMock}
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full border border-[#C5D8CF] bg-[#EDF3F0] px-3 py-1 text-xs font-bold text-[#1F3A32]">
            <ShieldCheck size={14} aria-hidden="true" />
            Chỉ ADMIN
          </span>
        }
      />

      {backendError || !settings ? (
        <AdminErrorAlert
          message={backendError ?? "Không thể tải cấu hình liên hệ."}
        />
      ) : (
        <ContactSettingsClient initialSettings={settings} />
      )}
    </div>
  );
}
