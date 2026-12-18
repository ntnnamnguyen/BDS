"use client";

import { KeyRound, UserCheck, UserX } from "lucide-react";

import type { AdminUserItem } from "@/features/users/schemas";
import { formatDateTimeVi } from "@/lib/format";
import { ADMIN_ROLE_LABELS, ADMIN_ROLES, type AdminRole } from "@/lib/rbac";

interface UserTableRowProps {
  user: AdminUserItem;
  isSelf: boolean;
  isPending: boolean;
  onRoleChange: (user: AdminUserItem, nextRole: AdminRole) => void;
  onToggleActive: (user: AdminUserItem) => void;
  onRevokeSessions: (user: AdminUserItem) => void;
}

export function UserTableRow({
  user,
  isSelf,
  isPending,
  onRoleChange,
  onToggleActive,
  onRevokeSessions,
}: UserTableRowProps) {
  return (
    <tr className="hover:bg-slate-50/50">
      <td className="px-6 py-4">
        <div className="font-semibold text-slate-800">
          {user.name}
          {isSelf && (
            <span className="ml-2 rounded bg-[#EDF3F0] px-1.5 py-0.5 text-[10px] font-bold text-[#1F3A32] border border-[#C5D8CF]">
              Bạn
            </span>
          )}
        </div>
        <div className="text-xs text-slate-500 font-mono">{user.email}</div>
      </td>
      <td className="px-6 py-4">
        <select
          aria-label={`Vai trò của ${user.name}`}
          value={user.role}
          disabled={isPending || isSelf}
          onChange={(event) => onRoleChange(user, event.target.value as AdminRole)}
          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-semibold text-slate-700 disabled:opacity-60"
        >
          {ADMIN_ROLES.map((roleOption) => (
            <option key={roleOption} value={roleOption}>
              {ADMIN_ROLE_LABELS[roleOption]}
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
        {formatDateTimeVi(user.lastLoginAt, "Chưa đăng nhập")}
      </td>
      <td className="px-6 py-4 text-right whitespace-nowrap">
        <div className="inline-flex items-center gap-2">
          <button
            type="button"
            disabled={isPending}
            onClick={() => onRevokeSessions(user)}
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
              onClick={() => onToggleActive(user)}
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
}
