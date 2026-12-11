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
        new CustomEvent('hanoi-estate:select-project-tab', {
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
      className="fixed inset-x-0 bottom-0 z-40 border-t border-luxury-taupe/50 bg-luxury-base/95 px-4 py-3 backdrop-blur-md md:hidden"
    >
      <div className="mx-auto grid max-w-md grid-cols-2 gap-3">
        <button
          type="button"
          onClick={handleOpenCashflow}
          className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 border border-luxury-ink bg-white px-3 font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-luxury-ink transition-colors hover:border-luxury-bronze hover:text-luxury-bronze"
        >
          <Calculator className="h-3.5 w-3.5" aria-hidden="true" />
          <span>{hasFinancialLab ? 'Tính dòng tiền' : 'Xem phân tích'}</span>
        </button>
        <button
          type="button"
          onClick={handleScrollToConsultation}
          className="inline-flex h-11 cursor-pointer items-center justify-center gap-2 bg-luxury-ink px-3 font-sans text-[11px] font-semibold uppercase tracking-[0.14em] text-white transition-colors hover:bg-luxury-bronze"
        >
          <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
          <span>Kết nối riêng tư</span>
        </button>
      </div>
    </div>
  );
}
