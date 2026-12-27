"use client";

import React, { useState } from "react";
import { Loader2, Lock, ShieldCheck } from "lucide-react";

import { AdminErrorAlert } from "@/components/admin/AdminErrorAlert";
import {
  adminInputClass,
  adminLabelClass,
} from "@/components/admin/form-styles";
import { useAdminAction } from "@/components/admin/use-admin-action";
import {
  bootstrapAdminAction,
  loginAction,
  loginMockRoleAction,
} from "@/features/auth/actions";
import {
  ADMIN_ROLE_LABELS,
  ADMIN_ROLES,
  type AdminRole,
} from "@/lib/rbac";

interface LoginFormProps {
  nextPath: string;
  mockEnabled: boolean;
  bootstrapAllowed?: boolean;
  requiresBootstrapSecret?: boolean;
}

export function LoginForm({
  nextPath,
  mockEnabled,
  bootstrapAllowed = false,
  requiresBootstrapSecret = false,
}: LoginFormProps) {
  const { isPending, runAction, router } = useAdminAction();
  const [mode, setMode] = useState<"login" | "bootstrap">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [bootstrapSecret, setBootstrapSecret] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    setError(null);

    const formData = new FormData();
    formData.append("email", email);
    formData.append("password", password);
    formData.append("next", nextPath);
    if (mode === "bootstrap") {
      formData.append("name", name);
      if (bootstrapSecret) {
        formData.append("bootstrapSecret", bootstrapSecret);
      }
    }

    runAction(
      () =>
        mode === "bootstrap"
          ? bootstrapAdminAction(formData)
          : loginAction(formData),
      {
        showErrorToast: false,
        refresh: false,
        onSuccess: (result) => {
          router.push(result.redirectTo);
          router.refresh();
        },
        onError: (result) => setError(result.error),
      },
    );
  };

  const handleMockLogin = (role: AdminRole) => {
    setError(null);
    runAction(() => loginMockRoleAction(role, nextPath), {
      showErrorToast: false,
      refresh: false,
      onSuccess: (result) => {
        router.push(result.redirectTo);
        router.refresh();
      },
      onError: (result) => setError(result.error),
    });
  };

  return (
    <div className="w-full max-w-md space-y-6 rounded-2xl border border-slate-200 bg-white p-8 shadow-sm">
      <div className="space-y-1 text-center">
        <div className="mx-auto mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-slate-900 text-white">
          <Lock size={20} aria-hidden="true" />
        </div>
        <h1 className="text-xl font-bold text-slate-900">
          {mode === "bootstrap"
            ? "Khởi tạo tài khoản ADMIN đầu tiên"
            : "Đăng nhập Quản trị Hồ Sơ Chung Cư"}
        </h1>
        <p className="text-xs text-slate-500">
          Phiên làm việc được bảo vệ bằng cookie HttpOnly và phân quyền RBAC.
        </p>
      </div>

      {error && <AdminErrorAlert message={error} />}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "bootstrap" && (
          <div>
            <label htmlFor="login-name" className={adminLabelClass}>
              Họ và tên
            </label>
            <input
              id="login-name"
              type="text"
              required
              minLength={2}
              value={name}
              disabled={isPending}
              onChange={(event) => setName(event.target.value)}
              placeholder="Quản trị viên Hồ Sơ Chung Cư"
              className={adminInputClass}
            />
          </div>
        )}

        <div>
          <label htmlFor="login-email" className={adminLabelClass}>
            Email
          </label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            disabled={isPending}
            onChange={(event) => setEmail(event.target.value)}
            placeholder="admin@hosochungcu.com"
            className={adminInputClass}
          />
        </div>

        <div>
          <label htmlFor="login-password" className={adminLabelClass}>
            Mật khẩu
          </label>
          <input
            id="login-password"
            type="password"
            required
            minLength={mode === "bootstrap" ? 12 : 8}
            autoComplete={mode === "bootstrap" ? "new-password" : "current-password"}
            value={password}
            disabled={isPending}
            onChange={(event) => setPassword(event.target.value)}
            className={adminInputClass}
          />
          {mode === "bootstrap" && (
            <p className="mt-1 text-[11px] text-slate-500">
              Tối thiểu 12 ký tự cho tài khoản quản trị đầu tiên.
            </p>
          )}
        </div>

        {mode === "bootstrap" && requiresBootstrapSecret && (
          <div>
            <label htmlFor="login-bootstrap-secret" className={adminLabelClass}>
              Mã bí mật khởi tạo (ADMIN_BOOTSTRAP_SECRET)
            </label>
            <input
              id="login-bootstrap-secret"
              type="password"
              required
              autoComplete="off"
              value={bootstrapSecret}
              disabled={isPending}
              onChange={(event) => setBootstrapSecret(event.target.value)}
              className={adminInputClass}
            />
          </div>
        )}

        <button
          type="submit"
          disabled={isPending}
          className="w-full inline-flex items-center justify-center gap-2 rounded-lg bg-slate-900 px-4 py-2.5 text-sm font-bold text-white hover:bg-slate-800 disabled:opacity-50"
        >
          {isPending && (
            <Loader2 size={15} className="animate-spin" aria-hidden="true" />
          )}
          {mode === "bootstrap" ? "Khởi tạo & Đăng nhập" : "Đăng nhập"}
        </button>
      </form>

      {bootstrapAllowed && (
        <div className="text-center">
          <button
            type="button"
            onClick={() => {
              setError(null);
              setMode((prev) => (prev === "login" ? "bootstrap" : "login"));
            }}
            className="text-xs font-medium text-[#1F3A32] hover:underline"
          >
            {mode === "login"
              ? "Hệ thống mới chưa có tài khoản? Khởi tạo ADMIN đầu tiên"
              : "Đã có tài khoản? Quay lại đăng nhập"}
          </button>
        </div>
      )}

      {mockEnabled && (
        <div className="border-t border-slate-200 pt-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
            <ShieldCheck size={14} aria-hidden="true" />
            Dev Mock Mode — Đăng nhập nhanh theo vai trò
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {ADMIN_ROLES.map((roleOption) => (
              <button
                key={roleOption}
                type="button"
                disabled={isPending}
                onClick={() => handleMockLogin(roleOption)}
                className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-left text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
              >
                {ADMIN_ROLE_LABELS[roleOption]}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
