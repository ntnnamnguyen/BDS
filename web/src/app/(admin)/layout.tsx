import React from "react";
import type { Metadata } from "next";
import { redirect } from "next/navigation";

import { AdminShell } from "@/components/admin/AdminShell";
import { Toaster } from "@/components/ui/sonner";
import { getCurrentAdminActor } from "@/lib/admin-access.server";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Thế Nam Advisory - Admin Panel",
  description: "Hệ thống quản trị bất động sản hạng sang",
  robots: {
    index: false,
    follow: false,
    noarchive: true,
    nocache: true,
  },
};

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const actor = await getCurrentAdminActor();
  if (!actor) {
    redirect("/admin/login");
  }

  return (
    <>
      <AdminShell actor={actor}>{children}</AdminShell>
      <Toaster theme="light" position="top-right" />
    </>
  );
}
