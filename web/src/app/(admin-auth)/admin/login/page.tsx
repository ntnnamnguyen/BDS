import type { Metadata } from "next";

import { LoginForm } from "@/app/(admin-auth)/admin/login/LoginForm";
import { isApiMockFallbackEnabled } from "@/lib/env.server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Đăng nhập quản trị | Thế Nam Advisory",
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
  const nextPath =
    resolved.next && resolved.next.startsWith("/admin")
      ? resolved.next
      : "/admin";

  return (
    <main className="min-h-screen bg-[#F7F6F3] text-slate-900 flex items-center justify-center p-4">
      <LoginForm
        nextPath={nextPath}
        mockEnabled={isApiMockFallbackEnabled()}
      />
    </main>
  );
}
