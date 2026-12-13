"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { format } from "date-fns";
import { KeyRound, Loader2, Plus, UserCheck, UserX } from "lucide-react";
import { toast } from "sonner";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  createAdminUserAction,
  revokeAdminUserSessionsAction,
  updateAdminUserAction,
} from "@/features/users/actions";
import type { AdminUserItem } from "@/features/users/schemas";
import { ADMIN_ROLE_LABELS, ADMIN_ROLES, type AdminRole } from "@/lib/rbac";

export function UsersClient({
  users,
  currentUserId,
}: {
  users: AdminUserItem[];
  currentUserId: string;
}) {
  const router = useRouter();
  const [createOpen, setCreateOpen] = useState(false);
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<AdminRole>("EDITOR");
  const [password, setPassword] = useState("");
  const [isPending, startTransition] = useTransition();

  const handleCreate = (event: React.FormEvent) => {
    event.preventDefault();
    if (isPending) return;

    startTransition(async () => {
      const result = await createAdminUserAction({
        email,
        name,
        role,
        password,
      });
      if (result.success) {
        setCreateOpen(false);
        setEmail("");
        setName("");
        setPassword("");
        setRole("EDITOR");
        toast.success("Đã tạo tài khoản quản trị mới.");
        router.refresh();
        return;
      }
      toast.error(result.error);
    });
  };

  const handleRoleChange = (user: AdminUserItem, nextRole: AdminRole) => {
    if (nextRole === user.role || isPending) return;
    startTransition(async () => {
      const result = await updateAdminUserAction(user.id, { role: nextRole });
      if (result.success) {
        toast.success(`Đã cập nhật vai trò của ${user.name} thành ${nextRole}.`);
        router.refresh();
        return;
      }
      toast.error(result.error);
    });
  };

  const handleToggleActive = (user: AdminUserItem) => {
    if (isPending) return;
    startTransition(async () => {
      const result = await updateAdminUserAction(user.id, {
        isActive: !user.isActive,
      });
      if (result.success) {
        toast.success(
          user.isActive
            ? `Đã vô hiệu hóa tài khoản ${user.name}.`
            : `Đã kích hoạt lại tài khoản ${user.name}.`,
        );
        router.refresh();
        return;
      }
      toast.error(result.error);
    });
  };

  const handleRevokeSessions = (user: AdminUserItem) => {
    if (isPending) return;
    startTransition(async () => {
      const result = await revokeAdminUserSessionsAction(user.id);
      if (result.success) {
        toast.success(`Đã thu hồi toàn bộ phiên đăng nhập của ${user.name}.`);
        router.refresh();
        return;
      }
      toast.error(result.error);
    });
  };

  return (
    <div className="space-y-6">
      <div className="flex justify-end">
        <button
          type="button"
          onClick={() => setCreateOpen(true)}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1F3A32] px-4 py-2 text-sm font-semibold text-white hover:bg-[#162B25]"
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
            {users.map((user) => {
              const isSelf = user.id === currentUserId;
              return (
                <tr key={user.id} className="hover:bg-slate-50/50">
                  <td className="px-6 py-4">
                    <div className="font-semibold text-slate-800">
                      {user.name}
                      {isSelf && (
                        <span className="ml-2 rounded bg-[#EDF3F0] px-1.5 py-0.5 text-[10px] font-bold text-[#1F3A32] border border-[#C5D8CF]">
                          Bạn
                        </span>
                      )}
                    </div>
                    <div className="text-xs text-slate-500 font-mono">
                      {user.email}
                    </div>
                  </td>
                  <td className="px-6 py-4">
                    <select
                      aria-label={`Vai trò của ${user.name}`}
                      value={user.role}
                      disabled={isPending || isSelf}
                      onChange={(e) =>
                        handleRoleChange(user, e.target.value as AdminRole)
                      }
                      className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-60"
                    >
                      {ADMIN_ROLES.map((r) => (
                        <option key={r} value={r}>
                          {ADMIN_ROLE_LABELS[r]}
                        </option>
                      ))}
                    </select>
                  </td>
                  <td className="px-6 py-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold ${
                        user.isActive
                          ? "bg-emerald-50 text-emerald-700"
                          : "bg-slate-100 text-slate-500"
                      }`}
                    >
                      {user.isActive ? "Đang hoạt động" : "Đã khóa"}
                    </span>
                  </td>
                  <td className="px-6 py-4 text-xs font-mono text-slate-500">
                    {user.lastLoginAt
                      ? format(new Date(user.lastLoginAt), "dd/MM/yyyy HH:mm")
                      : "Chưa đăng nhập"}
                  </td>
                  <td className="px-6 py-4 text-right whitespace-nowrap">
                    <div className="inline-flex items-center gap-2">
                      <button
                        type="button"
                        disabled={isPending}
                        onClick={() => handleRevokeSessions(user)}
                        className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
                        title="Thu hồi mọi phiên đang đăng nhập"
                      >
                        <KeyRound size={13} aria-hidden="true" />
                        Thu hồi session
                      </button>
                      {!isSelf && (
                        <button
                          type="button"
                          disabled={isPending}
                          onClick={() => handleToggleActive(user)}
                          className={`inline-flex items-center gap-1 rounded-md px-2.5 py-1.5 text-xs font-semibold ${
                            user.isActive
                              ? "border border-rose-200 text-rose-700 hover:bg-rose-50"
                              : "border border-emerald-200 text-emerald-700 hover:bg-emerald-50"
                          }`}
                        >
                          {user.isActive ? (
                            <>
                              <UserX size={13} aria-hidden="true" />
                              Khóa
                            </>
                          ) : (
                            <>
                              <UserCheck size={13} aria-hidden="true" />
                              Mở khóa
                            </>
                          )}
                        </button>
                      )}
                    </div>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent className="bg-white p-6 sm:max-w-md">
          <form onSubmit={handleCreate} className="space-y-4">
            <DialogHeader>
              <DialogTitle>Tạo tài khoản quản trị mới</DialogTitle>
              <DialogDescription>
                Phân quyền theo nguyên tắc đặc quyền tối thiểu. Mật khẩu tối thiểu 12 ký tự.
              </DialogDescription>
            </DialogHeader>

            <div>
              <label
                htmlFor="user-name"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1"
              >
                Họ và tên
              </label>
              <input
                id="user-name"
                type="text"
                required
                minLength={2}
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="user-email"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1"
              >
                Email
              </label>
              <input
                id="user-email"
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label
                htmlFor="user-role"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1"
              >
                Vai trò
              </label>
              <select
                id="user-role"
                value={role}
                onChange={(e) => setRole(e.target.value as AdminRole)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              >
                {ADMIN_ROLES.map((r) => (
                  <option key={r} value={r}>
                    {ADMIN_ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="user-password"
                className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1"
              >
                Mật khẩu khởi tạo (≥ 12 ký tự)
              </label>
              <input
                id="user-password"
                type="password"
                required
                minLength={12}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm"
              />
            </div>

            <DialogFooter className="flex justify-end gap-2">
              <button
                type="button"
                disabled={isPending}
                onClick={() => setCreateOpen(false)}
                className="rounded-lg border border-slate-300 px-4 py-2 text-sm font-medium text-slate-700"
              >
                Hủy
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="inline-flex items-center gap-2 rounded-lg bg-[#1F3A32] px-4 py-2 text-sm font-bold text-white hover:bg-[#162B25]"
              >
                {isPending && (
                  <Loader2 size={14} className="animate-spin" aria-hidden="true" />
                )}
                Tạo tài khoản
              </button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>
    </div>
  );
}
