import type { Metadata } from "next";

import { LoginForm } from "@/app/(admin-auth)/admin/login/LoginForm";
import {
  getConfiguredAdminBootstrapSecret,
  isAdminWebBootstrapAllowed,
  sanitizeAdminNextPath,
} from "@/lib/admin-auth-config";
import { isApiMockFallbackEnabled } from "@/lib/env.server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Đăng nhập quản trị | Hồ Sơ Chung Cư",
  robots: {
    index: false,
    follow: false,
    noarchive: true,
    nocache: true,
  },
};

export default async function AdminLoginPage({
  searchParams,
}: {
  searchParams?: Promise<{ next?: string }>;
}) {
  const resolved = (await searchParams) ?? {};
  const nextPath = sanitizeAdminNextPath(resolved.next);

  return (
    <main className="min-h-screen bg-[#F7F6F3] text-slate-900 flex items-center justify-center p-4">
      <LoginForm
        nextPath={nextPath}
        mockEnabled={isApiMockFallbackEnabled()}
        bootstrapAllowed={isAdminWebBootstrapAllowed()}
        requiresBootstrapSecret={Boolean(getConfiguredAdminBootstrapSecret())}
      />
    </main>
  );
}
