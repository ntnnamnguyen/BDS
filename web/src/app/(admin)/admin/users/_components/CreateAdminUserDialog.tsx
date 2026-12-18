"use client";

import React, { useState } from "react";
import { Loader2 } from "lucide-react";

import {
  adminInputClass,
  adminLabelClass,
  adminSecondaryButtonClass,
} from "@/components/admin/form-styles";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ADMIN_ROLE_LABELS, ADMIN_ROLES, type AdminRole } from "@/lib/rbac";

interface CreateAdminUserFormProps {
  isPending: boolean;
  onClose: () => void;
  onCreate: (input: {
    email: string;
    name: string;
    role: AdminRole;
    password: string;
  }) => void;
}

function CreateAdminUserForm({
  isPending,
  onClose,
  onCreate,
}: CreateAdminUserFormProps) {
  const [email, setEmail] = useState("");
  const [name, setName] = useState("");
  const [role, setRole] = useState<AdminRole>("EDITOR");
  const [password, setPassword] = useState("");

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    onCreate({ email, name, role, password });
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <DialogHeader>
        <DialogTitle>Tạo tài khoản quản trị mới</DialogTitle>
        <DialogDescription>
          Phân quyền theo nguyên tắc đặc quyền tối thiểu. Mật khẩu tối thiểu 12 ký tự.
        </DialogDescription>
      </DialogHeader>

      <div>
        <label htmlFor="user-name" className={adminLabelClass}>
          Họ và tên
        </label>
        <input
          id="user-name"
          type="text"
          required
          minLength={2}
          value={name}
          onChange={(event) => setName(event.target.value)}
          className={adminInputClass}
        />
      </div>

      <div>
        <label htmlFor="user-email" className={adminLabelClass}>
          Email
        </label>
        <input
          id="user-email"
          type="email"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          className={adminInputClass}
        />
      </div>

      <div>
        <label htmlFor="user-role" className={adminLabelClass}>
          Vai trò
        </label>
        <select
          id="user-role"
          value={role}
          onChange={(event) => setRole(event.target.value as AdminRole)}
          className={adminInputClass}
        >
          {ADMIN_ROLES.map((roleOption) => (
            <option key={roleOption} value={roleOption}>
              {ADMIN_ROLE_LABELS[roleOption]}
            </option>
          ))}
        </select>
      </div>

      <div>
        <label htmlFor="user-password" className={adminLabelClass}>
          Mật khẩu khởi tạo (≥ 12 ký tự)
        </label>
        <input
          id="user-password"
          type="password"
          required
          minLength={12}
          value={password}
          onChange={(event) => setPassword(event.target.value)}
          className={adminInputClass}
        />
      </div>

      <DialogFooter className="flex justify-end gap-2">
        <button
          type="button"
          disabled={isPending}
          onClick={onClose}
          className={adminSecondaryButtonClass}
        >
          Hủy
        </button>
        <button
          type="submit"
          disabled={isPending}
          className="inline-flex items-center gap-2 rounded-lg bg-[#1F3A32] px-4 py-2 text-sm font-bold text-white hover:bg-[#162B25] disabled:opacity-50"
        >
          {isPending && (
            <Loader2 size={14} className="animate-spin" aria-hidden="true" />
          )}
          Tạo tài khoản
        </button>
      </DialogFooter>
    </form>
  );
}

export function CreateAdminUserDialog({
  open,
  onOpenChange,
  isPending,
  onCreate,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  isPending: boolean;
  onCreate: (input: {
    email: string;
    name: string;
    role: AdminRole;
    password: string;
  }) => void;
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="bg-white p-6 sm:max-w-md">
        {open && (
          <CreateAdminUserForm
            isPending={isPending}
            onClose={() => onOpenChange(false)}
            onCreate={onCreate}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}
