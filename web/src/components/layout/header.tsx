import Link from "next/link";

import { BrandLogo } from "@/components/brand/BrandLogo";
import { siteConfig } from "@/config/site";

import { LuxuryNavigation, type NavItem } from "./LuxuryNavigation";
import { ThemeToggle } from "./ThemeToggle";

export function Header({ data }: { data: readonly NavItem[] }) {
  return (
    <header className="site-header sticky top-0 z-50 w-full border-b border-tlc-border bg-tlc-canvas/95 backdrop-blur-md">
      <div className="mx-auto flex h-[68px] max-w-7xl items-center justify-between gap-2 px-4 sm:gap-4 sm:px-6 lg:gap-2 lg:px-5 xl:gap-4 xl:px-8">
        <Link
          href="/"
          aria-label={`${siteConfig.name} - Trang chủ`}
          className="flex shrink-0 items-center focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-tlc-pine"
        >
          <BrandLogo />
        </Link>

        <LuxuryNavigation data={data} className="hidden lg:flex" />

        <div className="flex shrink-0 items-center gap-2 sm:gap-2.5">
          <ThemeToggle />

          <Link
            href="/contact"
            className="inline-flex h-10 items-center justify-center whitespace-nowrap rounded-[4px] bg-tlc-pine px-3 text-xs font-medium text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-tlc-pine sm:px-4 lg:px-3 lg:text-[14px] xl:px-4"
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
