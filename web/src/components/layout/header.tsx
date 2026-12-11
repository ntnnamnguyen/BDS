import Link from "next/link";
import { LuxuryNavigation, type NavItem } from "./LuxuryNavigation";

export function Header({ data }: { data: readonly NavItem[] }) {
  return (
    <header className="site-header fixed top-0 w-full z-50 border-b border-luxury-taupe/20 bg-luxury-base/80 backdrop-blur-md">
      <div className="container mx-auto grid h-20 grid-cols-[1fr_auto] items-center gap-4 px-6 lg:grid-cols-[auto_1fr_auto]">
        <Link
          href="/"
          className="justify-self-start whitespace-nowrap font-serif text-2xl tracking-tighter text-luxury-ink focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze"
        >
          HANOI<span className="font-light italic text-luxury-bronze">ESTATE</span>
          <span className="sr-only"> - Trang chủ</span>
        </Link>

        <LuxuryNavigation data={data} includeContact className="justify-self-center" />

        <div className="hidden items-center justify-self-end lg:flex">
          <Link
            href="/contact"
            className="whitespace-nowrap border-b border-luxury-ink pb-1 font-sans text-[10px] uppercase tracking-luxury transition-colors hover:border-luxury-bronze hover:text-luxury-bronze focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-luxury-bronze"
          >
            Kết nối riêng tư
          </Link>
        </div>
      </div>
    </header>
  );
}
