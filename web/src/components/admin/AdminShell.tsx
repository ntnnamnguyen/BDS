"use client";

import React, { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  Building2,
  Calculator,
  FileText,
  History,
  Image as ImageIcon,
  KeyRound,
  LayoutDashboard,
  LogOut,
  MapPinned,
  Menu,
  PhoneCall,
  ShieldCheck,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

import { logoutAction } from "@/features/auth/actions";
import {
  hasAdminPermission,
  type AdminActorProfile,
  type AdminPermission,
} from "@/lib/rbac";

interface NavItem {
  href: string;
  label: string;
  icon: LucideIcon;
  permission: AdminPermission;
  exact?: boolean;
}

const NAV_ITEMS: readonly NavItem[] = [
  { href: "/admin", label: "Tổng quan", icon: LayoutDashboard, permission: "dashboard:read", exact: true },
  { href: "/admin/projects", label: "Dự án", icon: Building2, permission: "projects:read" },
  { href: "/admin/quotes", label: "Phiếu tính giá", icon: Calculator, permission: "projects:read" },
  { href: "/admin/pois", label: "Kho địa điểm (POI)", icon: MapPinned, permission: "projects:read" },
  { href: "/admin/leads", label: "Khách hàng (Leads)", icon: Users, permission: "leads:read" },
  { href: "/admin/media", label: "Thư viện Media", icon: ImageIcon, permission: "media:read" },
  { href: "/admin/content", label: "Nội dung (SEO)", icon: FileText, permission: "content:read" },
  { href: "/admin/audit", label: "Nhật ký Audit", icon: History, permission: "audit:read" },
  { href: "/admin/contact-settings", label: "Thông tin liên hệ", icon: PhoneCall, permission: "site_contact:manage" },
  { href: "/admin/users", label: "Người dùng & Quyền", icon: ShieldCheck, permission: "users:manage" },
  { href: "/admin/oauth", label: "Kết nối MCP (OAuth)", icon: KeyRound, permission: "users:manage" },
];

function LogoutButtonForm({ compact = false }: { compact?: boolean }) {
  return (
    <form action={logoutAction}>
      <button
        type="submit"
        className={`flex items-center gap-3 px-3 ${compact ? "py-2" : "py-2.5"} text-sm font-medium text-red-400 hover:bg-red-950/30 w-full rounded-lg transition-colors cursor-pointer`}
      >
        <LogOut size={18} aria-hidden="true" />
        <span>Đăng xuất</span>
      </button>
    </form>
  );
}

function getActorInitials(name: string): string {
  return (
    name
      .split(/\s+/)
      .map((part) => part[0] ?? "")
      .join("")
      .slice(0, 2)
      .toUpperCase() || "AD"
  );
}

export function AdminShell({
  actor,
  children,
}: {
  actor: AdminActorProfile;
  children: React.ReactNode;
}) {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  const visibleItems = NAV_ITEMS.filter((item) =>
    hasAdminPermission(actor.role, item.permission),
  );

  const isActive = (item: NavItem) => {
    if (item.exact) return pathname === item.href;
    return pathname === item.href || pathname.startsWith(`${item.href}/`);
  };

  const renderLinks = (onNavigate?: () => void) => (
    <nav aria-label="Điều hướng quản trị" className="flex-1 p-4 space-y-1.5">
      {visibleItems.map((item) => {
        const active = isActive(item);
        const Icon = item.icon;
        return (
          <Link
            key={item.href}
            href={item.href}
            onClick={onNavigate}
            aria-current={active ? "page" : undefined}
            className={`flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#63A68B] ${
              active
                ? "bg-[#1F3A32] text-white shadow-xs"
                : "text-slate-300 hover:bg-[#1B2421] hover:text-white"
            }`}
          >
            <Icon size={20} aria-hidden="true" />
            <span>{item.label}</span>
          </Link>
        );
      })}
    </nav>
  );

  const initials = getActorInitials(actor.name);

  return (
    <div className="min-h-screen flex bg-[#F7F6F3] text-slate-900 font-sans">
      <aside className="hidden lg:flex w-64 shrink-0 bg-[#111917] text-white flex-col">
        <div className="p-6 border-b border-white/10">
          <Link
            href="/admin"
            className="text-xl font-bold text-[#63A68B] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#63A68B] rounded"
          >
            Hồ Sơ Chung Cư
            <span className="text-xs block text-slate-400 font-normal mt-0.5">
              ADMIN PANEL
            </span>
          </Link>
        </div>
        {renderLinks()}
        <div className="p-4 border-t border-slate-800 space-y-2">
          <Link
            href="/"
            className="block px-3 py-1.5 text-xs text-slate-400 hover:text-white underline"
          >
            Xem trang công khai
          </Link>
          <LogoutButtonForm />
        </div>
      </aside>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Đóng menu điều hướng"
            onClick={() => setMobileOpen(false)}
            className="fixed inset-0 bg-slate-950/60"
          />
          <aside
            id="admin-mobile-nav"
            className="relative z-10 w-64 max-w-[85vw] bg-[#111917] text-white flex flex-col h-full shadow-xl"
          >
            <div className="p-5 border-b border-white/10 flex items-center justify-between">
              <span className="text-lg font-bold text-[#63A68B]">
                Hồ Sơ Chung Cư
              </span>
              <button
                type="button"
                aria-label="Đóng menu"
                onClick={() => setMobileOpen(false)}
                className="p-1.5 rounded-lg text-slate-300 hover:bg-slate-800 hover:text-white"
              >
                <X size={18} aria-hidden="true" />
              </button>
            </div>
            {renderLinks(() => setMobileOpen(false))}
            <div className="p-4 border-t border-slate-800">
              <LogoutButtonForm compact />
            </div>
          </aside>
        </div>
      )}

      <div className="flex-1 min-w-0 flex flex-col">
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-4 sm:px-8 sticky top-0 z-20">
          <div className="flex items-center gap-3">
            <button
              type="button"
              aria-label="Mở menu điều hướng"
              aria-expanded={mobileOpen}
              aria-controls="admin-mobile-nav"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-2 rounded-lg border border-slate-200 text-slate-700 hover:bg-slate-50"
            >
              <Menu size={18} aria-hidden="true" />
            </button>
            <h2 className="font-semibold text-slate-700 text-sm sm:text-base">
              Quản trị vận hành Hồ Sơ Chung Cư
            </h2>
          </div>
          <div className="flex items-center gap-3">
            <div className="hidden sm:block text-right">
              <div className="text-xs font-semibold text-slate-800">
                {actor.name}
              </div>
              <div className="text-[10px] font-mono text-[#1F3A32]">
                {actor.role}
              </div>
            </div>
            <div
              title={`${actor.name} (${actor.role})`}
              className="w-8 h-8 rounded-full bg-[#1F3A32] flex items-center justify-center text-white text-xs font-bold"
            >
              {initials}
            </div>
          </div>
        </header>

        <main className="flex-1 p-4 sm:p-8 min-w-0">{children}</main>
      </div>
    </div>
  );
}
