import { MapPinned } from "lucide-react";

import { PoisManagerClient } from "@/app/(admin)/admin/pois/_components/PoisManagerClient";
import { AdminErrorAlert } from "@/components/admin/AdminErrorAlert";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import type { PoiLandmark } from "@/features/pois/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { getApiErrorMessage } from "@/lib/api/errors";
import { isApiMockFallbackEnabled } from "@/lib/env.server";
import { hasAdminPermission } from "@/lib/rbac";
import { listPoiLandmarks } from "@/server/pois/pois.service";

export const dynamic = "force-dynamic";

export default async function AdminPoisPage() {
  const actor = await requireAdminPermission("projects:read");
  const canWrite = hasAdminPermission(actor.role, "projects:write");
  const canBulkImport = hasAdminPermission(actor.role, "pois:import");

  let pois: PoiLandmark[] = [];
  let backendError: string | null = null;
  const usingMock = isApiMockFallbackEnabled();

  try {
    pois = await listPoiLandmarks();
  } catch (error) {
    backendError = getApiErrorMessage(
      error,
      "Không thể tải danh mục địa điểm POI.",
    );
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Kho địa điểm dùng chung (POI)"
        description="Quản lý danh mục tiện ích, trường học, bệnh viện và hạ tầng kết nối để tái sử dụng trên toàn bộ dự án."
        usingMock={usingMock}
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDF3F0] px-3 py-1 text-xs font-bold text-[#1F3A32] border border-[#C5D8CF]">
            <MapPinned size={14} aria-hidden="true" />
            {pois.length} địa điểm
          </span>
        }
      />

      {backendError ? (
        <AdminErrorAlert
          title="Không tải được kho địa điểm."
          message={backendError}
        />
      ) : (
        <PoisManagerClient
          pois={pois}
          canWrite={canWrite}
          canBulkImport={canBulkImport}
        />
      )}
    </div>
  );
}
