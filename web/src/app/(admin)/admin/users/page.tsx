import { ShieldCheck } from "lucide-react";

import { UsersClient } from "@/app/(admin)/admin/users/_components/UsersClient";
import { AdminErrorAlert } from "@/components/admin/AdminErrorAlert";
import { AdminPageHeader } from "@/components/admin/AdminPageHeader";
import { getAdminUsers } from "@/features/users/api.server";
import type { AdminUserItem } from "@/features/users/schemas";
import { requireAdminPermission } from "@/lib/admin-access.server";
import { getApiErrorMessage } from "@/lib/api/errors";

export const dynamic = "force-dynamic";

export default async function AdminUsersPage() {
  const actor = await requireAdminPermission("users:manage");

  let users: AdminUserItem[] = [];
  let usingMock = false;
  let backendError: string | null = null;

  try {
    const result = await getAdminUsers();
    users = result.users;
    usingMock = result.usingMock;
  } catch (error) {
    backendError = getApiErrorMessage(error);
  }

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Quản lý người dùng & Phân quyền (RBAC)"
        description="Mỗi thao tác quản trị được gắn danh tính và kiểm soát quyền trực tiếp trên Cloudflare D1."
        usingMock={usingMock}
        badge={
          <span className="inline-flex items-center gap-1.5 rounded-full bg-[#EDF3F0] px-3 py-1 text-xs font-bold text-[#1F3A32] border border-[#C5D8CF]">
            <ShieldCheck size={14} aria-hidden="true" />
            {users.length} tài khoản
          </span>
        }
      />

      {backendError ? (
        <AdminErrorAlert message={backendError} />
      ) : (
        <UsersClient users={users} currentUserId={actor.id} />
      )}
    </div>
  );
}
