"use client";

import { useState } from "react";
import { Plus } from "lucide-react";

import { adminPrimaryButtonClass } from "@/components/admin/form-styles";
import { useAdminAction } from "@/components/admin/use-admin-action";
import {
  createAdminUserAction,
  revokeAdminUserSessionsAction,
  updateAdminUserAction,
} from "@/features/users/actions";
import type { AdminUserItem } from "@/features/users/schemas";
import type { AdminRole } from "@/lib/rbac";

import { CreateAdminUserDialog } from "./CreateAdminUserDialog";
import { UserTableRow } from "./UserTableRow";

export function UsersClient({
  users,
  currentUserId,
}: {
  users: AdminUserItem[];
  currentUserId: string;
}) {
  const { isPending, runAction } = useAdminAction();
  const [createOpen, setCreateOpen] = useState(false);

  const handleCreate = (input: {
    email: string;
    name: string;
    role: AdminRole;
    password: string;
  }) => {
    runAction(() => createAdminUserAction(input), {
      successMessage: "Đã tạo tài khoản quản trị mới.",
      onSuccess: () => setCreateOpen(false),
    });
  };

  const handleRoleChange = (user: AdminUserItem, nextRole: AdminRole) => {
    if (nextRole === user.role) return;
    runAction(() => updateAdminUserAction(user.id, { role: nextRole }), {
      successMessage: `Đã cập nhật vai trò của ${user.name} thành ${nextRole}.`,
    });
  };

  const handleToggleActive = (user: AdminUserItem) => {
    runAction(
      () => updateAdminUserAction(user.id, { isActive: !user.isActive }),
      {
        successMessage: user.isActive
          ? `Đã vô hiệu hóa tài khoản ${user.name}.`
          : `Đã kích hoạt lại tài khoản ${user.name}.`,
      },
    );
  };

  const handleRevokeSessions = (user: AdminUserItem) => {
    runAction(() => revokeAdminUserSessionsAction(user.id), {
      successMessage: `Đã thu hồi toàn bộ phiên đăng nhập của ${user.name}.`,
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className={adminPrimaryButtonClass}
        >
          <Plus size={16} aria-hidden="true" />
          Thêm tài khoản quản trị
        </button>
      </div>

      <div className="bg-white rounded-xl border border-slate-200 shadow-xs overflow-x-auto">
        <table className="w-full min-w-[760px] text-left border-collapse text-sm">
          <thead className="bg-slate-50 border-b text-slate-500 text-xs uppercase tracking-wider">
            <tr>
              <th className="px-6 py-4 font-semibold">Người dùng</th>
              <th className="px-6 py-4 font-semibold">Vai trò (RBAC)</th>
              <th className="px-6 py-4 font-semibold">Trạng thái</th>
              <th className="px-6 py-4 font-semibold">Đăng nhập gần nhất</th>
              <th className="px-6 py-4 font-semibold text-right">Thao tác</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {users.map((user) => (
              <UserTableRow
                key={user.id}
                user={user}
                isSelf={user.id === currentUserId}
                isPending={isPending}
                onRoleChange={handleRoleChange}
                onToggleActive={handleToggleActive}
                onRevokeSessions={handleRevokeSessions}
              />
            ))}
          </tbody>
        </table>
      </div>

      <CreateAdminUserDialog
        open={createOpen}
        onOpenChange={setCreateOpen}
        isPending={isPending}
        onCreate={handleCreate}
      />
    </div>
  );
}
