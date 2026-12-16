import Link from "next/link";

import { LuxuryNavigation, type NavItem } from "./LuxuryNavigation";
import { ThemeToggle } from "./ThemeToggle";

export function Header({ data }: { data: readonly NavItem[] }) {
  return (
    <header className="site-header sticky top-0 z-50 w-full border-b border-tlc-border bg-tlc-canvas/95 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:gap-3 lg:px-8 xl:gap-4">
        <Link
          href="/"
          className="flex shrink-0 items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tlc-pine"
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/logo-light.svg"
            alt="Thế Nam Advisory"
            className="h-7 w-auto dark:hidden sm:h-9 lg:h-8 xl:h-9"
          />
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src="/brand/logo-dark.svg"
            alt="Thế Nam Advisory"
            className="hidden h-7 w-auto dark:block sm:h-9 lg:h-8 xl:h-9"
          />
          <span className="sr-only"> - Trang chủ</span>
        </Link>

        <LuxuryNavigation data={data} className="hidden lg:flex" />

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <ThemeToggle />

          <Link
            href="/contact"
            className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-[6px] border border-tlc-pine px-3 text-xs font-semibold text-tlc-pine transition-colors hover:bg-tlc-pine hover:text-tlc-pine-on focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine sm:px-4 lg:px-3.5 lg:text-[13px] xl:px-4"
          >
            Trao đổi 1-1
          </Link>

          <LuxuryNavigation
            data={data}
            mobileOnly
            className="lg:hidden"
          />
        </div>
      </div>
    </header>
  );
}
