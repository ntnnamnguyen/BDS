"use client";

import { useEffect, useId, useRef, useState } from "react";
import { Menu, X } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from "@/components/ui/navigation-menu";
import { cn } from "@/lib/utils";

export interface NavItem {
  id: string | number;
  name: string;
  link: string;
  slug: string;
}

interface LuxuryNavigationProps {
  data: readonly NavItem[];
  className?: string;
  mobileOnly?: boolean;
}

function isNavItemActive(pathname: string, item: NavItem): boolean {
  if (item.link === "/projects") {
    return (
      pathname === "/projects" ||
      (pathname.startsWith("/projects/") &&
        !pathname.startsWith("/projects/compare"))
    );
  }
  return pathname === item.link || pathname.startsWith(`${item.link}/`);
}

function renderNavLink(
  item: NavItem,
  isActive: boolean,
  variant: "desktop" | "mobile",
  onNavigate?: () => void,
) {
  const isDesktop = variant === "desktop";

  return (
    <Link
      href={item.link}
      scroll={item.link.startsWith("?") ? false : undefined}
      aria-current={isActive ? "page" : undefined}
      onClick={onNavigate}
      className={cn(
        isDesktop
          ? "relative cursor-pointer whitespace-nowrap bg-transparent px-0.5 py-2 font-sans text-[14px] transition-colors focus:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tlc-pine active:bg-transparent xl:px-1 xl:text-sm"
          : "flex h-11 items-center rounded-[4px] px-3.5 font-sans text-sm transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-tlc-pine",
        isActive
          ? isDesktop
            ? "font-semibold text-tlc-ink"
            : "border-l-2 border-tlc-pine bg-tlc-pine-tint font-semibold text-tlc-ink"
          : isDesktop
            ? "font-medium text-tlc-body hover:text-tlc-ink"
            : "border-l-2 border-transparent font-medium text-tlc-body hover:bg-tlc-surface hover:text-tlc-ink",
      )}
    >
      {item.name}
      {isDesktop && isActive && (
        <span
          aria-hidden="true"
          className="absolute bottom-0 left-0 h-0.5 w-full rounded-none bg-tlc-pine"
        />
      )}
    </Link>
  );
}

export function LuxuryNavigation({
  data,
  className,
  mobileOnly = false,
}: LuxuryNavigationProps) {
  const pathname = usePathname();
  const mobileMenuId = useId();
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileContainerRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLElement>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!mobileOpen) return;

    mobileMenuRef.current?.querySelector<HTMLAnchorElement>("a")?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== "Escape") return;
      setMobileOpen(false);
      mobileTriggerRef.current?.focus();
    };

    const handlePointerDown = (event: PointerEvent) => {
      if (
        mobileContainerRef.current &&
        !mobileContainerRef.current.contains(event.target as Node)
      ) {
        setMobileOpen(false);
      }
    };

    document.addEventListener("keydown", handleKeyDown);
    document.addEventListener("pointerdown", handlePointerDown);

    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("pointerdown", handlePointerDown);
    };
  }, [mobileOpen]);

  if (!mobileOnly) {
    return (
      <NavigationMenu
        aria-label="Điều hướng chính"
        className={cn("site-nav hidden lg:flex", className)}
      >
        <NavigationMenuList className="gap-3 xl:gap-7">
          {data.map((item) => (
            <NavigationMenuItem key={item.id}>
              <NavigationMenuLink
                asChild
                className="px-0.5 py-2 text-[14px] xl:px-1 xl:text-sm"
              >
                {renderNavLink(item, isNavItemActive(pathname, item), "desktop")}
              </NavigationMenuLink>
            </NavigationMenuItem>
          ))}
        </NavigationMenuList>
      </NavigationMenu>
    );
  }

  return (
    <div
      ref={mobileContainerRef}
      className={cn("relative lg:hidden", className)}
    >
      <button
        ref={mobileTriggerRef}
        type="button"
        aria-expanded={mobileOpen}
        aria-controls={mobileMenuId}
        aria-label={
          mobileOpen ? "Đóng menu điều hướng" : "Mở menu điều hướng"
        }
        onClick={() => setMobileOpen((open) => !open)}
        className="flex size-10 cursor-pointer items-center justify-center rounded-[4px] border border-tlc-border bg-tlc-surface text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine"
      >
        {mobileOpen ? (
          <X className="h-5 w-5" aria-hidden="true" />
        ) : (
          <Menu className="h-5 w-5" aria-hidden="true" />
        )}
      </button>

      {mobileOpen && (
        <nav
          ref={mobileMenuRef}
          id={mobileMenuId}
          aria-label="Điều hướng chính trên thiết bị di động"
          className="site-nav absolute right-0 top-[calc(100%+0.5rem)] max-h-[calc(100dvh-5.5rem)] w-[min(20rem,calc(100vw-2rem))] overflow-y-auto rounded-[4px] border border-tlc-border bg-tlc-elevated p-2.5 shadow-md"
        >
          <ul className="space-y-1">
            {data.map((item) => (
              <li key={item.id}>
                {renderNavLink(
                  item,
                  isNavItemActive(pathname, item),
                  "mobile",
                  () => setMobileOpen(false),
                )}
              </li>
            ))}
          </ul>
        </nav>
      )}
    </div>
  );
}
