import { ShieldCheck } from "lucide-react";

import { UsersClient } from "@/app/(admin)/admin/users/_components/UsersClient";
import { MockDataBadge } from "@/components/ui/mock-data-badge";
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
      <div>
        <div className="flex flex-wrap items-center gap-3">
          <h1 className="text-2xl font-bold text-slate-800">
            Quản lý người dùng & Phân quyền (RBAC)
          </h1>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-indigo-50 px-3 py-1 text-xs font-bold text-indigo-700 border border-indigo-100">
            <ShieldCheck size={14} aria-hidden="true" />
            {users.length} tài khoản
          </span>
          {usingMock && (
            <MockDataBadge className="border-amber-300 bg-amber-50 text-amber-800" />
          )}
        </div>
        <p className="text-slate-500 text-sm mt-1">
          Mỗi thao tác quản trị được gắn danh tính và kiểm soát quyền trực tiếp trên Cloudflare D1.
        </p>
      </div>

      {backendError ? (
        <div
          role="alert"
          className="rounded-xl border border-red-200 bg-red-50 px-5 py-4 text-sm text-red-700"
        >
          {backendError}
        </div>
      ) : (
        <UsersClient users={users} currentUserId={actor.id} />
      )}
    </div>
  );
}
