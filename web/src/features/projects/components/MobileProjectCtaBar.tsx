'use client';

import { Calculator, MessageSquare } from 'lucide-react';
import { usePathname, useRouter } from 'next/navigation';

interface MobileProjectCtaBarProps {
  hasFinancialLab: boolean;
}

export function MobileProjectCtaBar({
  hasFinancialLab,
}: MobileProjectCtaBarProps) {
  const pathname = usePathname();
  const router = useRouter();

  const handleOpenCashflow = () => {
    if (hasFinancialLab) {
      const nextParams = new URLSearchParams(window.location.search);
      nextParams.set('tab', 'financial-lab');
      router.replace(`${pathname}?${nextParams.toString()}`, { scroll: false });
      window.dispatchEvent(
        new CustomEvent('ho-so-chung-cu:select-project-tab', {
          detail: 'financial-lab',
        }),
      );
    }
    document
      .getElementById('project-detail-tabs')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleScrollToConsultation = () => {
    document
      .getElementById('project-private-consultation')
      ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  return (
    <div
      role="region"
      aria-label="Thao tác nhanh cho dự án"
      className="fixed inset-x-0 bottom-0 z-40 border-t border-tlc-border bg-tlc-canvas/95 px-4 pt-3 pb-[calc(0.75rem+env(safe-area-inset-bottom))] backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handleOpenCashflow}
          className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[4px] border border-tlc-border-strong bg-tlc-elevated px-3 font-sans text-xs font-medium text-tlc-ink transition-colors hover:border-tlc-pine hover:text-tlc-pine dark:bg-tlc-surface"
        >
          <Calculator className="h-4 w-4" aria-hidden="true" />
          <span>{hasFinancialLab ? 'Tính dòng tiền' : 'Xem phân tích'}</span>
        </button>
        <button
          type="button"
          onClick={handleScrollToConsultation}
          className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 rounded-[4px] bg-tlc-pine px-3 font-sans text-xs font-medium text-tlc-pine-on transition-colors hover:bg-tlc-pine-hover"
        >
          <MessageSquare className="h-4 w-4" aria-hidden="true" />
          <span>Trao đổi 1-1</span>
        </button>
      </div>
    </div>
  );
}
