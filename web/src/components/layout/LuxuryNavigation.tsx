'use client';

import { useEffect, useId, useRef, useState } from 'react';
import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';

import {
  NavigationMenu,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
} from '@/components/ui/navigation-menu';
import { cn } from '@/lib/utils';

export interface NavItem {
  id: string | number;
  name: string;
  link: string;
  slug: string;
}

interface LuxuryNavigationProps {
  data: readonly NavItem[];
  className?: string;
  activeSlug?: string;
  includeContact?: boolean;
  mobileOnly?: boolean;
}

export function LuxuryNavigation({
  data,
  className,
  activeSlug,
  includeContact = false,
  mobileOnly = false,
}: LuxuryNavigationProps) {
  const pathname = usePathname();
  const mobileMenuId = useId();
  const [mobileOpen, setMobileOpen] = useState(false);
  const mobileContainerRef = useRef<HTMLDivElement>(null);
  const mobileMenuRef = useRef<HTMLElement>(null);
  const mobileTriggerRef = useRef<HTMLButtonElement>(null);

  const isItemActive = (item: NavItem) => {
    if (activeSlug) return activeSlug === item.slug;
    if (item.link === '/projects') {
      return (
        pathname === '/projects' ||
        (pathname.startsWith('/projects/') &&
          !pathname.startsWith('/projects/compare'))
      );
    }
    return pathname === item.link || pathname.startsWith(`${item.link}/`);
  };

  useEffect(() => {
    if (!mobileOpen) return;

    mobileMenuRef.current?.querySelector<HTMLAnchorElement>('a')?.focus();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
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

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('pointerdown', handlePointerDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('pointerdown', handlePointerDown);
    };
  }, [mobileOpen]);

  return (
    <>
      {!mobileOnly && (
        <NavigationMenu
          aria-label="Điều hướng chính"
          className={cn('site-nav hidden lg:flex', className)}
        >
          <NavigationMenuList className="gap-6 xl:gap-8">
            {data.map((item) => {
              const isActive = isItemActive(item);

              return (
                <NavigationMenuItem key={item.id}>
                  <NavigationMenuLink asChild>
                    <Link
                      href={item.link}
                      scroll={item.link.startsWith('?') ? false : undefined}
                      aria-current={isActive ? 'page' : undefined}
                      className={cn(
                        'relative cursor-pointer whitespace-nowrap bg-transparent py-2 font-sans text-sm transition-colors',
                        'focus:bg-transparent focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tlc-pine active:bg-transparent',
                        isActive
                          ? 'font-semibold text-tlc-pine'
                          : 'font-medium text-tlc-body hover:text-tlc-pine',
                      )}
                    >
                      {item.name}
                      {isActive && (
                        <span
                          aria-hidden="true"
                          className="absolute bottom-0 left-0 h-0.5 w-full rounded-full bg-tlc-pine"
                        />
                      )}
                    </Link>
                  </NavigationMenuLink>
                </NavigationMenuItem>
              );
            })}
          </NavigationMenuList>
        </NavigationMenu>
      )}

      {mobileOnly && (
        <div
          ref={mobileContainerRef}
          className={cn('relative lg:hidden', className)}
        >
          <button
            ref={mobileTriggerRef}
            type="button"
            aria-expanded={mobileOpen}
            aria-controls={mobileMenuId}
            aria-label={
              mobileOpen ? 'Đóng menu điều hướng' : 'Mở menu điều hướng'
            }
            onClick={() => setMobileOpen((open) => !open)}
            className="flex size-10 cursor-pointer items-center justify-center rounded-[6px] border border-tlc-border bg-tlc-surface text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine"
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
              className="site-nav absolute right-0 top-[calc(100%+0.5rem)] w-[min(20rem,calc(100vw-2rem))] rounded-[10px] border border-tlc-border bg-tlc-elevated p-2.5 shadow-xl"
            >
              <ul className="space-y-1">
                {data.map((item) => {
                  const isActive = isItemActive(item);

                  return (
                    <li key={item.id}>
                      <Link
                        href={item.link}
                        scroll={item.link.startsWith('?') ? false : undefined}
                        aria-current={isActive ? 'page' : undefined}
                        onClick={() => setMobileOpen(false)}
                        className={cn(
                          'flex h-11 items-center rounded-[6px] px-3.5 font-sans text-sm transition-colors focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-tlc-pine',
                          isActive
                            ? 'bg-tlc-pine-tint font-semibold text-tlc-pine'
                            : 'font-medium text-tlc-body hover:bg-tlc-surface hover:text-tlc-pine',
                        )}
                      >
                        {item.name}
                      </Link>
                    </li>
                  );
                })}
                <li>
                  <Link
                    href="/methodology"
                    aria-current={pathname === '/methodology' ? 'page' : undefined}
                    onClick={() => setMobileOpen(false)}
                    className="flex h-11 items-center rounded-[6px] px-3.5 font-sans text-sm font-medium text-tlc-body transition-colors hover:bg-tlc-surface hover:text-tlc-pine focus-visible:outline-2 focus-visible:outline-inset focus-visible:outline-tlc-pine"
                  >
                    Phương pháp thẩm định
                  </Link>
                </li>
                {includeContact && (
                  <li className="mt-1.5 border-t border-tlc-border pt-2">
                    <Link
                      href="/contact"
                      aria-current={pathname === '/contact' ? 'page' : undefined}
                      onClick={() => setMobileOpen(false)}
                      className="flex h-11 items-center justify-center rounded-[6px] bg-tlc-pine px-4 font-sans text-sm font-semibold text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine"
                    >
                      Trao đổi 1-1
                    </Link>
                  </li>
                )}
              </ul>
            </nav>
          )}
        </div>
      )}
    </>
  );
}
