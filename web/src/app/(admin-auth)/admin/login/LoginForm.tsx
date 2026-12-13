"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, Lock, ShieldCheck } from "lucide-react";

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
}

export function LoginForm({ nextPath, mockEnabled }: LoginFormProps) {
  const router = useRouter();
  const [mode, setMode] = useState<"login" | "bootstrap">("login");
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleSubmit = (event: React.FormEvent) => {
    event.preventDefault();
    if (isPending) return;
    setError(null);

    const formData = new FormData();
    formData.append("email", email);
    formData.append("password", password);
    formData.append("next", nextPath);
    if (mode === "bootstrap") formData.append("name", name);

    startTransition(async () => {
      const result =
        mode === "bootstrap"
          ? await bootstrapAdminAction(formData)
          : await loginAction(formData);

      if (result.success) {
        router.push(result.redirectTo);
        router.refresh();
        return;
      }

      setError(result.error);
    });
  };

  const handleMockLogin = (role: AdminRole) => {
    if (isPending) return;
    setError(null);
    startTransition(async () => {
      const result = await loginMockRoleAction(role, nextPath);
      if (result.success) {
        router.push(result.redirectTo);
        router.refresh();
        return;
      }
      setError(result.error);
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
            : "Đăng nhập Quản trị Thế Nam Advisory"}
        </h1>
        <p className="text-xs text-slate-500">
          Phiên làm việc được bảo vệ bằng cookie HttpOnly và phân quyền RBAC.
        </p>
      </div>

      {error && (
        <div
          role="alert"
          className="rounded-lg border border-red-200 bg-red-50 px-3.5 py-2.5 text-xs font-medium text-red-700"
        >
          {error}
        </div>
      )}

      <form onSubmit={handleSubmit} className="space-y-4">
        {mode === "bootstrap" && (
          <div>
            <label
              htmlFor="login-name"
              className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1"
            >
              Họ và tên
            </label>
            <input
              id="login-name"
              type="text"
              required
              minLength={2}
              value={name}
              disabled={isPending}
              onChange={(e) => setName(e.target.value)}
              placeholder="Quản trị viên Thế Nam Advisory"
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1F3A32] focus:outline-none focus:ring-2 focus:ring-[#1F3A32]/20"
            />
          </div>
        )}

        <div>
          <label
            htmlFor="login-email"
            className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1"
          >
            Email
          </label>
          <input
            id="login-email"
            type="email"
            required
            autoComplete="email"
            value={email}
            disabled={isPending}
            onChange={(e) => setEmail(e.target.value)}
            placeholder="admin@hanoiestate.vn"
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1F3A32] focus:outline-none focus:ring-2 focus:ring-[#1F3A32]/20"
          />
        </div>

        <div>
          <label
            htmlFor="login-password"
            className="block text-xs font-bold uppercase tracking-wider text-slate-600 mb-1"
          >
            Mật khẩu
          </label>
          <input
            id="login-password"
            type="password"
            required
            minLength={8}
            autoComplete={mode === "bootstrap" ? "new-password" : "current-password"}
            value={password}
            disabled={isPending}
            onChange={(e) => setPassword(e.target.value)}
            className="w-full rounded-lg border border-slate-300 px-3 py-2 text-sm text-slate-900 focus:border-[#1F3A32] focus:outline-none focus:ring-2 focus:ring-[#1F3A32]/20"
          />
        </div>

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

      {mockEnabled && (
        <div className="border-t border-slate-200 pt-4 space-y-2.5">
          <div className="flex items-center gap-1.5 text-xs font-bold text-amber-800">
            <ShieldCheck size={14} aria-hidden="true" />
            Dev Mock Mode — Đăng nhập nhanh theo vai trò
          </div>
          <div className="grid grid-cols-1 gap-1.5">
            {ADMIN_ROLES.map((role) => (
              <button
                key={role}
                type="button"
                disabled={isPending}
                onClick={() => handleMockLogin(role)}
                className="rounded-lg border border-amber-200 bg-amber-50 px-3 py-1.5 text-left text-xs font-semibold text-amber-900 hover:bg-amber-100 disabled:opacity-50"
              >
                {ADMIN_ROLE_LABELS[role]}
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
